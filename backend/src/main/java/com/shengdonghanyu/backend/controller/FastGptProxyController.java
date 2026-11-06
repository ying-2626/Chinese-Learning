package com.shengdonghanyu.backend.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.shengdonghanyu.backend.common.Result;
import com.shengdonghanyu.backend.exception.MyException;
import com.shengdonghanyu.backend.interaction.AiRequests;
import com.shengdonghanyu.backend.util.SessionUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.util.Set;

/**
 * 前端各处 AI 功能（AI 对话、测评建议、学习报告、工具）的统一代理。路径沿用 FastGPT 时期的
 * /api/fastgpt；现在转发到 OpenAI 兼容接口（默认 DeepSeek），只转发角色和内容，模型由服务端决定。
 */
@RestController
@RequestMapping("/api/fastgpt")
public class FastGptProxyController {
    static final int MAX_MESSAGES = 40;
    static final int MAX_TOTAL_CHARS = 40000;
    private static final Set<String> ROLES = Set.of("system", "user", "assistant");

    @Value("${ai.api.key:}") private String apiKey;
    @Value("${ai.api.url:https://api.deepseek.com/chat/completions}") private String apiUrl;
    @Value("${ai.api.model:}") private String model;
    @Autowired private SessionUtils sessionUtils;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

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
        ObjectNode upstream;
        try {
            upstream = upstreamRequest(objectMapper.readTree(requestBody));
        } catch (Exception e) {
            upstream = null;
        }
        if (upstream == null) return Result.fail("请求格式错误，请使用现有的非流式消息格式");
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("Authorization", key.regionMatches(true, 0, "Bearer ", 0, 7) ? key : "Bearer " + key);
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

    /** 只保留 role/content；FastGPT 专用的 chatId、detail 等字段丢弃。数量和总长度设上限，防止单次请求费用失控。 */
    private ObjectNode upstreamRequest(JsonNode request) {
        if (request == null || !request.isObject() || request.path("stream").asBoolean(false)) return null;
        JsonNode messages = request.path("messages");
        if (!messages.isArray() || messages.isEmpty() || messages.size() > MAX_MESSAGES) return null;
        ObjectNode upstream = objectMapper.createObjectNode();
        AiRequests.applyModel(upstream, model.trim());
        upstream.put("stream", false);
        ArrayNode out = upstream.putArray("messages");
        int total = 0;
        for (JsonNode message : messages) {
            String role = message.path("role").asText("");
            JsonNode content = message.path("content");
            if (!ROLES.contains(role) || !content.isTextual() || content.asText().isBlank()) return null;
            total += content.asText().length();
            if (total > MAX_TOTAL_CHARS) return null;
            out.addObject().put("role", role).put("content", content.asText());
        }
        return upstream;
    }
}
