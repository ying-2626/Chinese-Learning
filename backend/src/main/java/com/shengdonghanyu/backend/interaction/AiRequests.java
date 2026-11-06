package com.shengdonghanyu.backend.interaction;

import com.fasterxml.jackson.databind.node.ObjectNode;

/** 大模型请求的公共设置：数字人与各工具共用同一个 OpenAI 兼容接口。 */
public final class AiRequests {
    private AiRequests() {
    }

    /** 写入模型名；DeepSeek 默认开启思考模式会明显变慢，这里的短回复与生成任务都不需要，统一关闭。 */
    public static void applyModel(ObjectNode request, String model) {
        if (model.isEmpty()) {
            return;
        }
        request.put("model", model);
        if (model.startsWith("deepseek")) {
            request.putObject("thinking").put("type", "disabled");
        }
    }
}
