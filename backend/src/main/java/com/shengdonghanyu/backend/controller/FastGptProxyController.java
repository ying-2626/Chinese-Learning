package com.shengdonghanyu.backend.controller;

import com.fasterxml.jackson.core.json.JsonWriteFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.json.JsonMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.shengdonghanyu.backend.common.Result;
import com.shengdonghanyu.backend.exception.MyException;
import com.shengdonghanyu.backend.interaction.AiRequests;
import com.shengdonghanyu.backend.util.SessionUtils;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.SynchronousQueue;
import java.util.concurrent.Semaphore;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

/**
 * 前端各处 AI 功能（AI 对话、测评建议、学习报告、工具）的统一代理。路径沿用 FastGPT 时期的
 * /api/fastgpt；现在转发到 OpenAI 兼容接口（默认 DeepSeek），只转发角色和内容，模型由服务端决定。
 * /chat/completions 整段返回；/chat/stream 逐段返回（SSE），供四个对话角色使用。
 */
@RestController
@RequestMapping("/api/fastgpt")
public class FastGptProxyController {
    static final int MAX_MESSAGES = 40;
    static final int MAX_TOTAL_CHARS = 40000;
    /** 单次流式回答最长时间。 */
    static final long STREAM_TIMEOUT_MS = 90_000;
    /** 同时进行（含排队）的流式回答上限（服务器内存小）。 */
    static final int MAX_STREAMS = 8;
    /** 每个用户同一时间只生成一条，最多再排队两条（例如另一个标签页、刚点了停止又马上发）。 */
    static final int MAX_PENDING_PER_USER = 3;
    /** 排队最多等这么久，等不到就提示稍后再试。 */
    static final long QUEUE_WAIT_MS = 60_000;
    static final String FORMAT_ERROR = "请求格式错误，请使用现有的非流式消息格式";
    private static final Set<String> ROLES = Set.of("system", "user", "assistant");

    @Value("${ai.api.key:}") private String apiKey;
    @Value("${ai.api.url:https://api.deepseek.com/chat/completions}") private String apiUrl;
    @Value("${ai.api.model:}") private String model;
    @Autowired private SessionUtils sessionUtils;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();
    /** 发给浏览器的 SSE 数据只用 ASCII（中文转成 \\uXXXX），不受响应字符集影响。 */
    private final ObjectMapper asciiMapper = JsonMapper.builder().enable(JsonWriteFeature.ESCAPE_NON_ASCII).build();
    private final HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final ExecutorService streams = new ThreadPoolExecutor(0, MAX_STREAMS, 60, TimeUnit.SECONDS, new SynchronousQueue<>(), task -> {
        Thread thread = new Thread(task, "ai-stream");
        thread.setDaemon(true);
        return thread;
    });
    private final ConcurrentHashMap<String, Semaphore> userSlots = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, AtomicInteger> userPending = new ConcurrentHashMap<>();

    public FastGptProxyController() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10000);
        factory.setReadTimeout(55000);
        restTemplate = new RestTemplate(factory);
    }

    @PostMapping("/chat/completions")
    public Result chatCompletions(@RequestBody String requestBody) {
        try {
            sessionUtils.getUserId();
        } catch (MyException e) {
            return Result.result(e.getEnumExceptionType());
        }
        String key = apiKey.trim();
        if (key.isEmpty()) return Result.fail("AI 服务尚未配置，请联系管理员");
        JsonNode request;
        try {
            request = objectMapper.readTree(requestBody);
        } catch (Exception e) {
            return Result.fail(FORMAT_ERROR);
        }
        String invalid = validateRequest(request);
        if (invalid != null) return Result.fail(invalid);
        ObjectNode upstream = upstreamRequest(request);
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("Authorization", bearer(key));
            ResponseEntity<String> response = restTemplate.exchange(apiUrl, HttpMethod.POST,
                    new HttpEntity<>(upstream.toString(), headers), String.class);
            JsonNode result = objectMapper.readTree(response.getBody());
            JsonNode content = result == null ? null : result.at("/choices/0/message/content");
            if (content == null || !content.isTextual() || content.asText().isBlank()) {
                return Result.fail("AI 服务未返回有效回复，请稍后重试");
            }
            return Result.success(result);
        } catch (Exception e) {
            // Do not log upstream bodies or authorization values.
            return Result.fail("AI 回复失败，请稍后重试");
        }
    }

    /**
     * 流式回答：校验全部在请求线程里先做，不通过就直接返回现有格式的 JSON（不开流）；
     * 通过后转发上游的 stream:true，只把 choices[0].delta.content 以 {"t":"..."} 逐段发给浏览器，
     * 结束发 done，出错发 error（中文原因）。浏览器断开或停止时关闭上游连接。
     */
    @PostMapping("/chat/stream")
    public SseEmitter chatStream(@RequestBody String requestBody, HttpServletResponse response) throws IOException {
        String userId;
        try {
            userId = sessionUtils.getUserId();
        } catch (MyException e) {
            writeJson(response, Result.result(e.getEnumExceptionType()));
            return null;
        }
        String key = apiKey.trim();
        if (key.isEmpty()) { writeJson(response, Result.fail("AI 服务尚未配置，请联系管理员")); return null; }
        JsonNode request;
        try {
            request = objectMapper.readTree(requestBody);
        } catch (Exception e) {
            writeJson(response, Result.fail(FORMAT_ERROR));
            return null;
        }
        String invalid = validateMessages(request);
        if (invalid != null) { writeJson(response, Result.fail(invalid)); return null; }
        AtomicInteger pending = userPending.computeIfAbsent(userId, id -> new AtomicInteger());
        if (pending.incrementAndGet() > MAX_PENDING_PER_USER) {
            pending.decrementAndGet();
            writeJson(response, Result.fail("排队的问题太多了，请等前面的回答完成后再发"));
            return null;
        }
        Semaphore slot = userSlots.computeIfAbsent(userId, id -> new Semaphore(1));
        ObjectNode upstream = upstreamRequest(request);
        upstream.put("stream", true);
        SseEmitter emitter = new SseEmitter(STREAM_TIMEOUT_MS + QUEUE_WAIT_MS);
        AtomicBoolean closed = new AtomicBoolean();
        AtomicReference<InputStream> body = new AtomicReference<>();
        Runnable close = () -> {
            closed.set(true);
            InputStream stream = body.get();
            if (stream != null) {
                try { stream.close(); } catch (IOException ignored) { /* 已经断开 */ }
            }
        };
        emitter.onCompletion(close);
        emitter.onTimeout(() -> { close.run(); emitter.complete(); });
        emitter.onError(error -> close.run());
        response.setHeader("Cache-Control", "no-cache");
        response.setHeader("X-Accel-Buffering", "no");
        try {
            streams.execute(() -> {
                StreamSink sink = new EmitterSink(emitter);
                boolean acquired = false;
                try {
                    acquired = waitForSlot(slot, sink, closed);
                    if (acquired) relay(upstream.toString(), key, sink, closed, body);
                } finally {
                    if (acquired) slot.release();
                    pending.decrementAndGet();
                }
            });
        } catch (RejectedExecutionException e) {
            pending.decrementAndGet();
            writeJson(response, Result.fail("AI 服务繁忙，请稍后再试"));
            return null;
        }
        return emitter;
    }

    /** 流式输出的去处；单元测试里换成内存实现。 */
    interface StreamSink {
        /** 前面还有这个用户的回答在生成，开始排队。 */
        default void queued() throws IOException { }
        /** 排队结束，开始生成。 */
        default void started() throws IOException { }
        void delta(String text) throws IOException;
        void done() throws IOException;
        void error(String message);
    }

    private final class EmitterSink implements StreamSink {
        private final SseEmitter emitter;

        EmitterSink(SseEmitter emitter) { this.emitter = emitter; }

        @Override public void queued() throws IOException {
            emitter.send(SseEmitter.event().name("queued").data("{}", MediaType.TEXT_PLAIN));
        }

        @Override public void started() throws IOException {
            emitter.send(SseEmitter.event().name("started").data("{}", MediaType.TEXT_PLAIN));
        }

        @Override public void delta(String text) throws IOException {
            emitter.send(SseEmitter.event().data(asciiMapper.createObjectNode().put("t", text).toString(), MediaType.TEXT_PLAIN));
        }

        @Override public void done() throws IOException {
            emitter.send(SseEmitter.event().name("done").data("{}", MediaType.TEXT_PLAIN));
            emitter.complete();
        }

        @Override public void error(String message) {
            try {
                emitter.send(SseEmitter.event().name("error").data(asciiMapper.createObjectNode().put("message", message).toString(), MediaType.TEXT_PLAIN));
                emitter.complete();
            } catch (Exception ignored) {
                // 浏览器已经断开。
            }
        }
    }

    /**
     * 等这个用户的上一条回答结束：能马上开始就直接返回；否则先告诉浏览器在排队，
     * 每 300 毫秒看一次，浏览器断开（closed）就放弃，超过 QUEUE_WAIT_MS 提示稍后再试。
     */
    boolean waitForSlot(Semaphore slot, StreamSink sink, AtomicBoolean closed) {
        if (slot.tryAcquire()) return true;
        try {
            sink.queued();
        } catch (IOException e) {
            return false;
        }
        long deadline = System.currentTimeMillis() + QUEUE_WAIT_MS;
        while (!closed.get() && System.currentTimeMillis() < deadline) {
            try {
                if (slot.tryAcquire(300, TimeUnit.MILLISECONDS)) {
                    if (closed.get()) { slot.release(); return false; }
                    try {
                        sink.started();
                    } catch (IOException e) {
                        slot.release();
                        return false;
                    }
                    return true;
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return false;
            }
        }
        if (!closed.get()) sink.error("前面的回答还没结束，请稍后再试");
        return false;
    }

    /** 读上游 SSE，逐段转给 sink。closed 为 true（浏览器断开/停止）时立刻停下，不再发任何内容。 */
    void relay(String upstreamBody, String key, StreamSink sink, AtomicBoolean closed, AtomicReference<InputStream> bodyRef) {
        try {
            HttpRequest request = HttpRequest.newBuilder(URI.create(apiUrl))
                    .timeout(Duration.ofMillis(STREAM_TIMEOUT_MS))
                    .header("Content-Type", "application/json")
                    .header("Accept", "text/event-stream")
                    .header("Authorization", bearer(key))
                    .POST(HttpRequest.BodyPublishers.ofString(upstreamBody, StandardCharsets.UTF_8))
                    .build();
            HttpResponse<InputStream> response = httpClient.send(request, HttpResponse.BodyHandlers.ofInputStream());
            bodyRef.set(response.body());
            if (closed.get()) { response.body().close(); return; }
            if (response.statusCode() / 100 != 2) {
                response.body().close();
                sink.error("AI 回复失败，请稍后重试");
                return;
            }
            boolean any = false;
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(response.body(), StandardCharsets.UTF_8))) {
                String line;
                while (!closed.get() && (line = reader.readLine()) != null) {
                    if (!line.startsWith("data:")) continue;
                    String data = line.substring(5).trim();
                    if (data.isEmpty()) continue;
                    if ("[DONE]".equals(data)) break;
                    JsonNode chunk;
                    try {
                        chunk = objectMapper.readTree(data);
                    } catch (Exception e) {
                        continue;
                    }
                    JsonNode delta = chunk.at("/choices/0/delta/content");
                    if (delta.isTextual() && !delta.asText().isEmpty()) {
                        any = true;
                        sink.delta(delta.asText());
                    }
                }
            }
            if (closed.get()) return;
            if (!any) { sink.error("AI 服务未返回有效回复，请稍后重试"); return; }
            sink.done();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (Exception e) {
            // Do not log upstream bodies or authorization values.
            if (!closed.get()) sink.error("AI 回复失败，请稍后重试");
        }
    }

    /** 先给出可读的失败原因，再构造上游请求；所有上限都在调用模型前检查。 */
    private String validateRequest(JsonNode request) {
        if (request == null || !request.isObject() || request.path("stream").asBoolean(false)) {
            return FORMAT_ERROR;
        }
        return validateMessages(request);
    }

    /** 消息格式、条数与总字数；流式和非流式共用。 */
    private String validateMessages(JsonNode request) {
        if (request == null || !request.isObject()) return FORMAT_ERROR;
        JsonNode messages = request.path("messages");
        if (!messages.isArray() || messages.isEmpty()) {
            return FORMAT_ERROR;
        }
        if (messages.size() > MAX_MESSAGES) {
            return "单次请求最多 " + MAX_MESSAGES + " 条消息，请新建对话或减少历史后再试";
        }
        int total = 0;
        for (JsonNode message : messages) {
            String role = message.path("role").asText("");
            JsonNode content = message.path("content");
            if (!ROLES.contains(role) || !content.isTextual() || content.asText().isBlank()) {
                return FORMAT_ERROR;
            }
            total += content.asText().length();
            if (total > MAX_TOTAL_CHARS) {
                return "对话内容过长（超过 " + MAX_TOTAL_CHARS + " 字符），请新建对话或缩短内容后再试";
            }
        }
        return null;
    }

    /** 只保留 role/content；FastGPT 专用的 chatId、detail 等字段丢弃。调用前已校验数量和长度。 */
    private ObjectNode upstreamRequest(JsonNode request) {
        ObjectNode upstream = objectMapper.createObjectNode();
        AiRequests.applyModel(upstream, model.trim());
        upstream.put("stream", false);
        ArrayNode out = upstream.putArray("messages");
        for (JsonNode message : request.path("messages")) {
            out.addObject()
                    .put("role", message.path("role").asText())
                    .put("content", message.path("content").asText());
        }
        return upstream;
    }

    private static String bearer(String key) {
        return key.regionMatches(true, 0, "Bearer ", 0, 7) ? key : "Bearer " + key;
    }

    private void writeJson(HttpServletResponse response, Result result) throws IOException {
        response.setContentType("application/json;charset=UTF-8");
        response.getOutputStream().write(objectMapper.writeValueAsBytes(result));
        response.flushBuffer();
    }
}
