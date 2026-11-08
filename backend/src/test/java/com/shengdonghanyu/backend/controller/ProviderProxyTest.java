package com.shengdonghanyu.backend.controller;

import com.shengdonghanyu.backend.common.Result;
import com.shengdonghanyu.backend.exception.EnumExceptionType;
import com.shengdonghanyu.backend.exception.MyException;
import com.shengdonghanyu.backend.util.SessionUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;

import com.sun.net.httpserver.HttpServer;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class ProviderProxyTest {
    SessionUtils sessions;
    FastGptProxyController fast;
    TencentSoeProxyController speech;
    MockRestServiceServer upstream;
    final String request="{\"stream\":false,\"messages\":[{\"role\":\"user\",\"content\":\"你好\"}]}";

    @BeforeEach void setup() {
        sessions=mock(SessionUtils.class); when(sessions.getUserId()).thenReturn("user-1");
        fast=new FastGptProxyController();
        ReflectionTestUtils.setField(fast,"sessionUtils",sessions);
        ReflectionTestUtils.setField(fast,"apiKey","");
        ReflectionTestUtils.setField(fast,"apiUrl","https://provider.invalid/chat");
        ReflectionTestUtils.setField(fast,"model","deepseek-flash");
        upstream=MockRestServiceServer.bindTo((RestTemplate)ReflectionTestUtils.getField(fast,"restTemplate")).build();
        speech=new TencentSoeProxyController();
        ReflectionTestUtils.setField(speech,"sessionUtils",sessions);
        for (String field:new String[]{"appId","secretId","secretKey"}) ReflectionTestUtils.setField(speech,field,"");
    }

    @Test void bothProvidersRejectMissingAuthenticationBeforeConfigurationOrNetwork() {
        when(sessions.getUserId()).thenThrow(new MyException(EnumExceptionType.NEED_SESSION_ID));
        assertEquals(2003,fast.chatCompletions(request).getCode());
        assertEquals(2003,speech.getWebSocketUrl(new TencentSoeProxyController.SoeWebSocketRequest()).getCode());
        upstream.verify();
    }

    @Test void missingProviderConfigurationIsReadableFailure() {
        Result fastResult=fast.chatCompletions(request);
        assertNotEquals(0,fastResult.getCode()); assertTrue(fastResult.getMessage().contains("尚未配置"));
        Result speechResult=speech.getWebSocketUrl(new TencentSoeProxyController.SoeWebSocketRequest());
        assertNotEquals(0,speechResult.getCode()); assertTrue(speechResult.getMessage().contains("尚未配置"));
        upstream.verify();
    }

    @Test
    void speechUrlSignsRawTextAndEncodesOnlyTheUrl() throws Exception {
        String url=TencentSoeProxyController.signedUrl("1300000000","AKIDtest","secretKey123",1,1.0,"{::cmd{F_TDET=true}}你好 世界",1700000000L,42,"voice-1");
        String raw="soe.cloud.tencent.com/soe/api/1300000000?eval_mode=1&expired=1700086400&nonce=42&ref_text={::cmd{F_TDET=true}}你好 世界&score_coeff=1.0&secretid=AKIDtest&server_engine_type=16k_zh&text_mode=0&timestamp=1700000000&voice_format=1&voice_id=voice-1";
        javax.crypto.Mac mac=javax.crypto.Mac.getInstance("HmacSHA1");
        mac.init(new javax.crypto.spec.SecretKeySpec("secretKey123".getBytes(java.nio.charset.StandardCharsets.UTF_8),"HmacSHA1"));
        String expected=java.util.Base64.getEncoder().encodeToString(mac.doFinal(raw.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
        assertTrue(url.startsWith("wss://soe.cloud.tencent.com/soe/api/1300000000?eval_mode=1&"));
        assertTrue(url.contains("&ref_text=%7B%3A%3Acmd%7BF_TDET%3Dtrue%7D%7D%E4%BD%A0%E5%A5%BD+%E4%B8%96%E7%95%8C&"));
        assertTrue(url.endsWith("&signature="+java.net.URLEncoder.encode(expected,java.nio.charset.StandardCharsets.UTF_8)));
    }

    @Test void speechEvaluationRejectsTextOverTheModeLimitBeforeSigning() {
        for (String field:new String[]{"appId","secretId","secretKey"}) ReflectionTestUtils.setField(speech,field,"unit-test");
        TencentSoeProxyController.SoeWebSocketRequest sentence=new TencentSoeProxyController.SoeWebSocketRequest();
        sentence.setEvalMode(1); sentence.setRefText("你".repeat(30)+"，hello。");
        Result tooLong=speech.getWebSocketUrl(sentence);
        assertNotEquals(0,tooLong.getCode()); assertTrue(tooLong.getMessage().contains("最多 30"));
        sentence.setEvalMode(2);
        assertEquals(0,speech.getWebSocketUrl(sentence).getCode());
        sentence.setRefText("好".repeat(121));
        assertTrue(speech.getWebSocketUrl(sentence).getMessage().contains("最多 120"));
    }

    @Test void validCompletionUsesBearerHeaderAndPreservesExistingEnvelope() {
        ReflectionTestUtils.setField(fast,"apiKey","unit-test-key");
        upstream.expect(requestTo("https://provider.invalid/chat")).andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization","Bearer unit-test-key"))
                .andRespond(withSuccess("{\"choices\":[{\"message\":{\"content\":\"你好\"}}]}",MediaType.APPLICATION_JSON));
        Result result=fast.chatCompletions(request);
        assertEquals(0,result.getCode()); assertNotNull(result.getResult()); upstream.verify();
    }

    @Test void forwardsOnlyRolesAndContentWithServerChosenModelAndThinkingOff() {
        ReflectionTestUtils.setField(fast,"apiKey","unit-test-key");
        upstream.expect(requestTo("https://provider.invalid/chat"))
                .andExpect(content().json("{\"model\":\"deepseek-flash\",\"thinking\":{\"type\":\"disabled\"},\"stream\":false,"
                        + "\"messages\":[{\"role\":\"system\",\"content\":\"人设\"},{\"role\":\"user\",\"content\":\"你好\"}]}",true))
                .andRespond(withSuccess("{\"choices\":[{\"message\":{\"content\":\"你好\"}}]}",MediaType.APPLICATION_JSON));
        String fastGptShaped="{\"chatId\":\"c-1\",\"detail\":false,\"stream\":false,\"model\":\"client-choice\","
                + "\"messages\":[{\"role\":\"system\",\"content\":\"人设\"},{\"role\":\"user\",\"content\":\"你好\",\"name\":\"x\"}]}";
        assertEquals(0,fast.chatCompletions(fastGptShaped).getCode());
        upstream.verify();
    }

    @Test void rejectsUnknownRolesAndOversizedRequestsWithoutCallingTheProvider() {
        ReflectionTestUtils.setField(fast,"apiKey","unit-test-key");
        assertNotEquals(0,fast.chatCompletions(request.replace("\"user\"","\"tool\"")).getCode());
        String huge="x".repeat(FastGptProxyController.MAX_TOTAL_CHARS+1);
        assertNotEquals(0,fast.chatCompletions("{\"messages\":[{\"role\":\"user\",\"content\":\""+huge+"\"}]}").getCode());
        upstream.verify();
    }

    @Test void overlongConversationExplainsTheLimitInsteadOfBlameRequestFormat() {
        ReflectionTestUtils.setField(fast,"apiKey","unit-test-key");
        String huge="x".repeat(FastGptProxyController.MAX_TOTAL_CHARS+1);
        Result tooLong=fast.chatCompletions("{\"messages\":[{\"role\":\"user\",\"content\":\""+huge+"\"}]}");
        assertNotEquals(0,tooLong.getCode());
        assertTrue(tooLong.getMessage().contains("内容过长"),tooLong.getMessage());
        assertTrue(tooLong.getMessage().contains(String.valueOf(FastGptProxyController.MAX_TOTAL_CHARS)),tooLong.getMessage());
        upstream.verify();
    }

    @Test void tooManyMessagesExplainsTheLimitInsteadOfBlameRequestFormat() {
        ReflectionTestUtils.setField(fast,"apiKey","unit-test-key");
        String many="{\"messages\":["+ "{\"role\":\"user\",\"content\":\"x\"},".repeat(FastGptProxyController.MAX_MESSAGES)
                + "{\"role\":\"user\",\"content\":\"x\"}]}";
        Result tooMany=fast.chatCompletions(many);
        assertNotEquals(0,tooMany.getCode());
        assertTrue(tooMany.getMessage().contains("最多 "+FastGptProxyController.MAX_MESSAGES),tooMany.getMessage());
        upstream.verify();
    }

    @Test void upstreamErrorAndEmptySuccessfulBodyNeverBecomeSuccessfulAssistantAnswers() {
        ReflectionTestUtils.setField(fast,"apiKey","Bearer unit-test-key");
        upstream.expect(requestTo("https://provider.invalid/chat")).andExpect(header("Authorization","Bearer unit-test-key"))
                .andRespond(withStatus(HttpStatus.BAD_GATEWAY).body("private upstream diagnostic"));
        upstream.expect(requestTo("https://provider.invalid/chat")).andRespond(withSuccess("{}",MediaType.APPLICATION_JSON));
        Result failed=fast.chatCompletions(request);
        assertNotEquals(0,failed.getCode()); assertFalse(failed.getMessage().contains("private"));
        assertNotEquals(0,fast.chatCompletions(request).getCode()); upstream.verify();
    }

    @Test void existingProxyDoesNotPretendToSupportStreaming() {
        ReflectionTestUtils.setField(fast,"apiKey","unit-test-key");
        assertNotEquals(0,fast.chatCompletions(request.replace("false","true")).getCode());
        upstream.verify();
    }

    // ---------- 流式接口 ----------

    /** 记录 relay 发出的内容。 */
    static class ListSink implements FastGptProxyController.StreamSink {
        final List<String> deltas=new ArrayList<>(); boolean done, queued, started; String error;
        public void queued(){ queued=true; }
        public void started(){ started=true; }
        public void delta(String text){ deltas.add(text); }
        public void done(){ done=true; }
        public void error(String message){ error=message; }
    }

    /** 本地假上游：按给定状态码和正文回应，并记下收到的请求。 */
    static HttpServer fakeProvider(int status,String body,AtomicReference<String> seenBody,AtomicReference<String> seenAuth) throws Exception {
        HttpServer server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        server.createContext("/chat",exchange->{
            try (InputStream in=exchange.getRequestBody()) { if (seenBody!=null) seenBody.set(new String(in.readAllBytes(),StandardCharsets.UTF_8)); }
            if (seenAuth!=null) seenAuth.set(exchange.getRequestHeaders().getFirst("Authorization"));
            byte[] bytes=body.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type","text/event-stream");
            exchange.sendResponseHeaders(status,bytes.length);
            try (OutputStream out=exchange.getResponseBody()) { out.write(bytes); }
        });
        server.start();
        return server;
    }

    String url(HttpServer server){ return "http://127.0.0.1:"+server.getAddress().getPort()+"/chat"; }

    @Test void streamRejectsMissingAuthenticationAsJsonWithoutOpeningAStream() throws Exception {
        when(sessions.getUserId()).thenThrow(new MyException(EnumExceptionType.NEED_SESSION_ID));
        MockHttpServletResponse response=new MockHttpServletResponse();
        assertNull(fast.chatStream(request,response));
        assertTrue(response.getContentType().startsWith("application/json"));
        assertTrue(response.getContentAsString(StandardCharsets.UTF_8).contains("\"code\":2003"));
    }

    @Test void streamChecksLimitsBeforeCallingTheProvider() throws Exception {
        ReflectionTestUtils.setField(fast,"apiKey","unit-test-key");
        String many="{\"stream\":true,\"messages\":["+ "{\"role\":\"user\",\"content\":\"x\"},".repeat(FastGptProxyController.MAX_MESSAGES)
                + "{\"role\":\"user\",\"content\":\"x\"}]}";
        MockHttpServletResponse response=new MockHttpServletResponse();
        assertNull(fast.chatStream(many,response));
        assertTrue(response.getContentAsString(StandardCharsets.UTF_8).contains("最多 "+FastGptProxyController.MAX_MESSAGES));
        MockHttpServletResponse unconfigured=new MockHttpServletResponse();
        ReflectionTestUtils.setField(fast,"apiKey","");
        assertNull(fast.chatStream(request,unconfigured));
        assertTrue(unconfigured.getContentAsString(StandardCharsets.UTF_8).contains("尚未配置"));
    }

    @Test @SuppressWarnings("unchecked") void aUserCanQueueAtMostThreeStreamsBeforeBeingAskedToWait() throws Exception {
        ReflectionTestUtils.setField(fast,"apiKey","unit-test-key");
        ((java.util.Map<String,java.util.concurrent.atomic.AtomicInteger>)ReflectionTestUtils.getField(fast,"userPending"))
                .put("user-1",new java.util.concurrent.atomic.AtomicInteger(FastGptProxyController.MAX_PENDING_PER_USER));
        MockHttpServletResponse response=new MockHttpServletResponse();
        assertNull(fast.chatStream(request,response));
        assertTrue(response.getContentAsString(StandardCharsets.UTF_8).contains("排队的问题太多"));
    }

    @Test void aQueuedStreamStartsWhenThePreviousOneFinishesAndGivesUpWhenTheBrowserLeaves() throws Exception {
        java.util.concurrent.Semaphore slot=new java.util.concurrent.Semaphore(1);
        ListSink free=new ListSink();
        assertTrue(fast.waitForSlot(slot,free,new AtomicBoolean()));
        assertFalse(free.queued);
        ListSink waiting=new ListSink();
        Thread releaser=new Thread(()->{ try { Thread.sleep(400); } catch (InterruptedException ignored) { } slot.release(); });
        releaser.start();
        assertTrue(fast.waitForSlot(slot,waiting,new AtomicBoolean()));
        assertTrue(waiting.queued); assertTrue(waiting.started); assertNull(waiting.error);
        AtomicBoolean closed=new AtomicBoolean();
        ListSink leaving=new ListSink();
        Thread closer=new Thread(()->{ try { Thread.sleep(400); } catch (InterruptedException ignored) { } closed.set(true); });
        closer.start();
        assertFalse(fast.waitForSlot(slot,leaving,closed));
        assertTrue(leaving.queued); assertFalse(leaving.started); assertNull(leaving.error);
        assertEquals(0,slot.availablePermits());
        releaser.join(); closer.join();
    }

    @Test void relayForwardsOnlyDeltaTextWithStreamOnAndFinishesWithDone() throws Exception {
        AtomicReference<String> seenBody=new AtomicReference<>(), seenAuth=new AtomicReference<>();
        String sse="data: {\"choices\":[{\"delta\":{\"role\":\"assistant\"}}]}\n\n"
                + ": keep-alive\n\n"
                + "data: {\"choices\":[{\"delta\":{\"content\":\"你\"}}]}\n\n"
                + "data: {\"choices\":[{\"delta\":{\"content\":\"好！\"}}]}\n\n"
                + "data: [DONE]\n\n";
        HttpServer server=fakeProvider(200,sse,seenBody,seenAuth);
        try {
            ReflectionTestUtils.setField(fast,"apiUrl",url(server));
            ListSink sink=new ListSink();
            fast.relay("{\"stream\":true,\"messages\":[]}","unit-test-key",sink,new AtomicBoolean(),new AtomicReference<>());
            assertEquals(List.of("你","好！"),sink.deltas);
            assertTrue(sink.done); assertNull(sink.error);
            assertEquals("Bearer unit-test-key",seenAuth.get());
            assertTrue(seenBody.get().contains("\"stream\":true"));
        } finally { server.stop(0); }
    }

    @Test void relayReportsUpstreamFailureAndEmptyStreamsWithoutLeakingDetails() throws Exception {
        HttpServer failing=fakeProvider(502,"private upstream diagnostic",null,null);
        try {
            ReflectionTestUtils.setField(fast,"apiUrl",url(failing));
            ListSink sink=new ListSink();
            fast.relay("{}","k",sink,new AtomicBoolean(),new AtomicReference<>());
            assertFalse(sink.done); assertNotNull(sink.error); assertFalse(sink.error.contains("private"));
        } finally { failing.stop(0); }
        HttpServer empty=fakeProvider(200,"data: [DONE]\n\n",null,null);
        try {
            ReflectionTestUtils.setField(fast,"apiUrl",url(empty));
            ListSink sink=new ListSink();
            fast.relay("{}","k",sink,new AtomicBoolean(),new AtomicReference<>());
            assertFalse(sink.done); assertTrue(sink.error.contains("未返回有效回复"));
        } finally { empty.stop(0); }
    }

    @Test void relaySendsNothingAfterTheBrowserStopped() throws Exception {
        HttpServer server=fakeProvider(200,"data: {\"choices\":[{\"delta\":{\"content\":\"你\"}}]}\n\ndata: [DONE]\n\n",null,null);
        try {
            ReflectionTestUtils.setField(fast,"apiUrl",url(server));
            ListSink sink=new ListSink();
            fast.relay("{}","k",sink,new AtomicBoolean(true),new AtomicReference<>());
            assertTrue(sink.deltas.isEmpty()); assertFalse(sink.done); assertNull(sink.error);
        } finally { server.stop(0); }
    }
}
