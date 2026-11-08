# DeepSeek Harness 后续开发交接：四个中文学习智能体

更新日期：2026-11-08

## 一句话结论

当前正在开发的“四个智能体”是写作、演讲、语法、文化四种提示词角色，共用一套前端聊天组件和同一个后端模型代理；没有多智能体调度、工具调用或长对话摘要。对现阶段的短轮次教学对话，这个架构足够继续验证产品，不建议先引入 Pi Agent。词表已经较完整，但它不是 HSK 模拟试题库。

## DeepSeek Harness 的工作入口

- 当前应核对的开发工作树：`/Users/vinsenz/.codex/worktrees/unified-development/Chinese-Learning`
- 分支：`codex/unified-development`，检查时领先 `origin/codex/unified-development` 2 个提交。
- Claude 最近开发的 AgentChat 改动尚未提交。涉及 `webdemo1-1/index.html`、`webdemo1-1/js/modules/tools/` 下的 Culture、Grammar、SpeechWriter、ToolHub、ToolKit、WordBook、Writing，以及 `webdemo1-1/styles/tools.css`；新增 `AgentChat.js`、`AgentChat.test.js`，并修改/新增 Writing 测试。
- 保留以上已有改动。不要清理工作区、切分支、重置、覆盖构建产物或把这些改动直接部署。
- 另一个目录 `/Users/vinsenz/Projects/Chinese-Learning` 的 `main` 不是这次 Claude AgentChat 的开发入口，而且本身有多处现存修改和未跟踪文件。不要把两个目录的状态混为一谈。

## 当前功能与架构（代码核对）

### 四个对话角色

- 共用聊天组件：`webdemo1-1/js/modules/tools/AgentChat.js`
- 角色模块：`Writing.js`、`SpeechWriter.js`、`Grammar.js`、`Culture.js`
- 公共工具及模型请求：`webdemo1-1/js/modules/tools/ToolKit.js`
- AI 请求走已登录后端代理 `/api/fastgpt/chat/completions`；服务端配置 OpenAI 兼容的模型地址和密钥，默认地址是 DeepSeek。各角色由 system prompt、快捷问题和回复卡片区分，共享一个模型服务。
- 这些是受提示词约束的专用聊天角色，不是四个独立 Agent 实例。当前实现没有自主规划、工具调用、角色间委派或 Agent-to-Agent 流程。

### 上下文与会话

- `AgentChat.HISTORY = 12`：请求携带最近 12 条对话消息（大约 6 轮），另外包含 system prompt。语法点和文化知识点可以作为 assistant 消息写入当前上下文。
- `AgentChat.KEEP = 40`：最多在浏览器 `localStorage` 保留 40 条消息，按账号区分。刷新后可恢复本机浏览器中的对话和卡片；目前不是服务端持久化会话，也不提供跨设备同步。
- 没有 token 预算、按 token 裁剪、历史摘要或自动压缩。当前是固定条数截断。
- `ToolKit.chat()` 使用非流式请求。后端代理将请求限制为最多 40 条消息、总计 40,000 字符；不保存这些工具对话的历史。
- 这套设计适合目前短轮次的辅导体验。要支持长期学习记忆或跨设备恢复，应先设计用户级服务端会话、留存边界和摘要触发策略，再决定是否采用 Agent 框架。

### 与数字人互动的区别

数字人互动另有 `backend/src/main/java/com/shengdonghanyu/backend/interaction/AgentReply.java` 和 `InteractionSession.java`：临时会话最多保留最近 6 轮成功对话，场景规则放在 system prompt；无摘要压缩，也不等同于上面四个工具。该链路的 AI 密钥和外部供应商端到端行为，应以当前实际环境再验证。

## 数据盘点

- `webdemo1-1/data/hsk/` 包含 HSK 3.0 的 7 份词表，共 **11,092 词**：HSK 1 为 500 词，HSK 2 为 772 词，HSK 3 为 973 词，HSK 4 为 1,000 词，HSK 5 为 1,071 词，HSK 6 为 1,140 词，HSK 7–9 为 5,636 词。
- 来源、许可和署名要求写在 `webdemo1-1/data/hsk/README.md`。词表可用于单词学习与分级参考，不能当作历年真题、模拟试题或考试覆盖证明。
- `webdemo1-1/js/modules/tools/grammar-points.js` 有 77 条语法点；文件说明其等级参考 HSK 3.0 语法大纲，供组员核对。它不是已审核的完整语法规范库。
- `webdemo1-1/js/modules/tools/culture-graph.js` 有 59 个知识节点、6 个分类；文件说明为项目自建内容，待组员审核。
- 本次可见文件中没有发现系统化 HSK 听力、阅读、写作试题库。若目标包含应试训练，需要另建有等级、题型、难度、题干、标准答案、解析和来源信息的数据集，并核对内容使用许可；不要把词表或 AI 临时生成题目称作正式题库。

## 工作区记录与版本边界

- Claude 会话在 2026-11-06 左右报告：四个角色的对话工作台已改版；用真实 DeepSeek 做过每个角色的少量手动验证；报告前端 57 项测试通过。以上是会话中的记录，本交接未重跑，也未独立复核真实模型测试日志。
- 该会话明确说 AgentChat 改动未提交、未部署。
- `docs/PROJECT_STATUS.md` 的线上基线记录在 2026-11-04，描述的是此前精简后的四项工具（中外互译、演讲家、阅读家、单词本），并记载旧服务器 `121.43.81.138`。它没有同步记录后来这批未提交 AgentChat 改动，继续开发前要明确这是实验方案还是新的正式产品方向。
- Claude 后续会话提到新服务器 `8.133.189.42`。本次只读核对确认 Alibaba Cloud Linux 3 上有 Nginx、Spring 服务、MySQL 和 Redis 正在运行。该服务器 `shengdonghanyu` 数据库有 1 个会话和 3 条消息，内容为简单问候及一句中秋节介绍；未发现 Agent 架构讨论。没有核实该服务器当前部署版本、DNS/HTTPS 切换状态或运行时 AI 配置。不要以旧服务器部署记录推断新服务器发布状态。

## 对 Pi Agent 的判断

现阶段不引入 Pi Agent。四个角色当前只需发送受控的文本消息并渲染教学卡片，自主工具循环和复杂会话编排还没有明确需求；更直接的下一步是把现有上下文窗口、账号隔离和持久化边界定义清楚。若未来明确需要多步工具调用、可恢复长会话、分支或自动摘要，再以一个小型技术验证比较 Pi SDK 与自有会话服务。接入框架本身不会自动解决课程内容质量或 HSK 题库缺失。

## 建议的后续顺序

1. 在上述工作树里只读复核 `git status`、AgentChat 实现、各角色提示词/卡片逻辑、HSK 数据和现有测试；保留所有工作区改动。
2. 对齐产品方向：决定四个 AgentChat 角色是继续实验，还是取代 `docs/PROJECT_STATUS.md` 中的四项工具基线。未明确前不要删除或覆盖任何一边。
3. 做一份数据覆盖与来源表：词汇、语法、文化、朗读材料、正式试题分别列数量、等级范围、来源、许可和审核状态。
4. 建立按角色分组的代表性评测问题，至少覆盖正常请求、超出等级的请求、事实不确定时的处理、练习题答案反馈、长对话上下文，以及服务错误。把模型回答质量与 UI 单元测试分开报告；测量延迟时记录模型、时间、输入长度和输出长度。
5. 若产品需要跨设备恢复，再设计服务端会话与数据留存；达到明确 token 阈值后才考虑摘要旧消息，并保留近期原始轮次。先做这个最小需求评估，再决定是否采用 Pi。
6. 实现和验证后更新本交接及 `docs/PROJECT_STATUS.md`。提交、推送、部署均不包含在本交接授权内。

## 给 DeepSeek Harness 的可复制启动提示词

```text
你将接手“声达聆”中文学习项目的四个 AgentChat 角色后续开发。先阅读本交接文档：
docs/handoff/2026-11-08-deepseek-harness-agent-handoff.md

开发入口是 /Users/vinsenz/.codex/worktrees/unified-development/Chinese-Learning，分支 codex/unified-development。先核对当前状态和代码，不要清理、重置、切换或覆盖现有工作区改动；不要把 /Users/vinsenz/Projects/Chinese-Learning 的 main 当作同一份代码。

先只读检查并向我汇报：
1. 四个角色当前的真实调用链、提示词、卡片渲染、上下文窗口、会话保存方式和失败处理；区分四个工具 AgentChat 与数字人互动 AgentReply。
2. 对照 docs/PROJECT_STATUS.md，说明 2026-11-04 已记录的产品基线与这批未提交 AgentChat 改动有哪些冲突。
3. 盘点 HSK 词表、语法点、文化图谱和试题数据，报告实际数量、文件位置、来源/许可记录及未覆盖部分。不能把词表或模型临时生成题目说成正式试题库。
4. 检查现有测试文件和可运行命令；不要为了验证而清空测试数据或读取无关用户聊天正文。
5. 给出最小后续开发建议，分别评估是否需要服务端持久会话/摘要压缩，以及是否有充分理由引入 Pi Agent。

这一轮先做只读审计和建议，不编辑代码、不生成或下载题库、不连接或修改生产服务器、不提交/推送/部署。遇到会改变产品范围的分歧，列出具体选项及影响后再等我决定。后续获准实现时，复用现有结构，先写清楚改动范围和针对性验证，再按最小改动完成。
```
