# 声达聆四角色 AgentChat：交接与下一步（2026-11-08）

## 一句话

四个 AgentChat 角色（写作家、演讲家、语法家、文化家）已在本地用真实 DeepSeek 联调通过；品牌已统一为「声达聆」；新增了工具页顶部返回键和按角色的本地历史会话侧栏。当前所有改动仍在工作树里，**没有提交、推送或部署**。

上一份交接文档 `2026-11-08-deepseek-harness-agent-handoff.md` 记录的是本轮开始前的状态；本文件是它的后续，二者冲突时以本文件为准。

## 1. 工作入口与当前状态

- 工作树：`/Users/vinsenz/.codex/worktrees/unified-development/Chinese-Learning`
- 分支：`codex/unified-development`
- 相对 `origin/codex/unified-development` 领先 2 个提交：`2ec1518`、`9ba96b9`。
- 工作区有大量未提交修改和未跟踪文件，**不要清理、重置、切分支或覆盖**。
- `/Users/vinsenz/Projects/Chinese-Learning` 的 `main` 不是这次开发入口，两边状态不要混用。

### 未提交/未跟踪的关键内容

已修改：

- 四个角色与公共层：`webdemo1-1/js/modules/tools/AgentChat.js`（未跟踪新增）、`Writing.js`、`SpeechWriter.js`、`Grammar.js`、`Culture.js`、`ToolKit.js`、`ToolHub.js`、`WordBook.js`、`Writing.test.js`。
- 页面与样式：`webdemo1-1/index.html`、`styles/tools.css`、`styles/workspace-refresh.css`、`login.html`、`register.html`、`pricing.html`、`personal-learn.html`。
- 后端：`FastGptProxyController.java`、`ProviderProxyTest.java`（新增超条数/超长度可读提示及测试）。
- 品牌与文档：`README.md`、`docs/PROJECT_STATUS.md`、`nginx.conf`。
- 比赛资料：项目计划书 docx 内部旧品牌名已替换；PPT 内部旧品牌名已替换并改名；PPT 在 Git 里会表现为旧文件删除 + 新文件未跟踪，提交前注意确认改名。
- 新增未跟踪：`docs/handoff/`（本文件等）、`docs/qa/`、`AgentChat.js`、`AgentChat.test.js`、`docs/interaction/login-preview.png`、改名后的 PPT。

构建产物 `backend/target/` 被忽略；本地测试会重写 surefire 报告，不影响源码。

### 本地运行与测试账号

- 本地服务端口：前端 `4195`、后端 `8091`、MySQL `23306`、Redis `26379`、测试 SMTP `21025`。
- 测试账号：`qa_agent_1108` / `qa-agent-1108@example.test`，密码只保存在 `.local/qa-account.json`（Git 忽略、600 权限），**不要写进代码、文档或提交**。
- 历史账号文件：`.local/preview-account.json`、`.local/stage-test-account.json`。
- 测试邮箱只写入 `.local/mail/*.eml`，不向外部投递；验证码邮件主题实测为「声达聆 验证码」。
- 启动方式（在 worktree 根目录）：

```sh
docker compose --env-file .local/runtime.env -f compose.local.yml up -d
mvn -f backend/pom.xml package -DskipTests

/usr/bin/python3 scripts/mail_sink.py
python3 scripts/run_backend.py
python3 scripts/preview.py --port 4195 --backend http://127.0.0.1:8091
```

## 2. 当前实现

### 四个 AgentChat 角色

| 角色 | 提示词/输出约定 | 卡片 | 等级控制 |
| --- | --- | --- | --- |
| 写作家 | 先回一两句，再按 `【范文】` 标题/正文/要点 或 `【批改】` 得分/错误/修改稿输出 | 范文卡、批改卡；复制、练朗读 | 工具栏 HSK 下拉，默认 3 |
| 演讲家 | 按约 180 字/分钟写稿，`【演讲稿】` 标题/正文（含开场与致谢） | 演讲稿卡；复制、练朗读 | 工具栏 HSK 下拉，默认 4 |
| 语法家 | 简单中文，必要英文；规则 + 2–3 例句 + 常见错误；练习一次一题 | 语法点卡（77 条本地数据）；发音、练朗读 | 目录按 HSK 1–7–9 切换 |
| 文化家 | 简单中文，一次三到五句；传说要说明；回答后反问 | 知识节点卡（59 节点图谱）；发音、收藏、让数字人讲 | 无等级控制 |

- 共用组件：`webdemo1-1/js/modules/tools/AgentChat.js`。
- 公共请求与卡片：`ToolKit.js` 的 `chat()` / `card()`。
- 调用链：`AgentChat.send()` → `ToolKit.chat([system, ...最近 12 条])` → `POST /api/fastgpt/chat/completions` → `FastGptProxyController` → DeepSeek（`ai.api.model=deepseek-flash`）。
- 后端只转发 `role/content`，上限 40 条消息 / 40,000 字符，不保存工具对话。
- 角色是提示词角色，不是四个独立 Agent；没有工具调用、规划、角色间委派。

### 上下文与保存

- `AgentChat.HISTORY = 12`：system + 最近 12 条消息，约 6 轮；没有 token 预算或摘要。
- `AgentChat.KEEP = 40`：每段会话最多 40 条消息。
- `AgentChat.SESSIONS = 20`：每个角色最多保留 20 段历史会话。
- 存储键：`sdl.agent.<角色>.<账号标识>`，按浏览器/账号隔离。
- 数据结构：`{ version: 2, activeId, sessions: [{ id, title, updatedAt, messages }] }`；兼容旧版单数组存储。
- 「新对话」现在会保留上一段到历史，再开一段空白会话；历史侧栏支持切换、删除、刷新恢复。
- 仍是本地存储：不跨设备、不跨浏览器，也不在服务端留存；退出登录没有清理这些键的代码。

### 工具页 UI

- 顶部返回键已移到工作台标题行，只显示「箭头 + 当前工具名」，不再有第二行「全部工具」。
- 没有打开工具时，标题仍为「工具」，返回键隐藏。
- 对话区因此上移，`AgentChat.resize()` 会按窗口剩余高度重新计算。
- 历史会话是对话区左侧滑出的侧栏，不是常驻栏，避免压缩对话宽度。

### 与数字人 AgentReply 的区别

- 四角色：浏览器端、`/api/fastgpt/chat/completions`、12 条上下文、本地会话列表、卡片渲染。
- 数字人：服务端 `AgentReply`，由 `/api/interaction/event` 的 `agent.ask` 触发，固定规则 + 场景 context，最近 6 轮成功对话，回复最长 300 字，走 TTS。
- 文化家的「让数字人讲」通过 `voice:ask` 事件切到数字人场景，再把问题交给 `agent.ask`；两条链路共用模型配置，但提示词和会话不共享。

## 3. 品牌统一

- 源码、README、`PROJECT_STATUS.md`、Nginx 注释、登录/注册/价格/个性化页面、比赛资料 docx/pptx 内的旧品牌名已替换为「声达聆」。
- PPT 文件名已同步改名；docx 685 段、pptx 30 页均已用 `python-docx` / `python-pptx` 验证可打开。
- 全仓库文本检索旧品牌名为 0。
- 原文件备份在 `/tmp/sdl-brand-backup/`（临时目录，不随仓库提交）。
- **有意未改**：`shengdonghanyu.com` 域名、Java 包名 `com.shengdonghanyu`、`soundarin.avatar.v1` 协议标识、`soundarin-tts-` 临时文件前缀。这些是内部标识/域名，改动会影响部署、历史数据和数字人握手；需要用户明确同意后再单独迁移。

## 4. 数据盘点

| 数据 | 数量 | 位置 | 来源/许可 | 缺口 |
| --- | ---: | --- | --- | --- |
| HSK 3.0 词表 | 11,092 词（500/772/973/1,000/1,071/1,140/5,636） | `webdemo1-1/data/hsk/` | GF0025-2021，经 `ivankra/hsk30`（MIT）；释义来自 CC-CEDICT（CC BY-SA 4.0）；17 词手工补写 | 无例句/音频/真题；展示处需保留 CC-CEDICT 署名 |
| 语法点 | 77 条 | `grammar-points.js` | 参考 HSK 3.0 语法大纲，项目自建，待组员审核 | 无逐条来源、审核状态 |
| 文化图谱 | 59 节点、6 分类、88 连线 | `culture-graph.js` | 项目自建，待审核 | 无引用来源、无独立许可证 |
| 阅读短文 | 20 篇（每级 3，7–9 为 2） | `reading-library.js` | 项目自写，来源/许可未标注 | `PROJECT_STATUS` 仍写“为空” |
| 语音测评预设 | 81 条（45/24/12） | `speech-presets.js` | 项目自建 | 是发音练习素材，不是 HSK 试题 |
| HSK 正式试题 | 0 | — | — | 无题干、答案、解析、难度、来源；`exam.html` 的“真题模考”没有数据支撑 |

结论：词表、语法、文化、阅读、朗读素材都不能称作正式题库；模型临时生成的题目也不是正式试题。

## 5. 测试与验证

### 自动化

```sh
# 前端 60 项
node --test webdemo1-1/js/modules/FeedbackSpeech.test.js \
  webdemo1-1/js/modules/LegacyFeatures.test.js \
  webdemo1-1/js/modules/RecordingLifecycle.test.js \
  webdemo1-1/js/modules/SpeechPresets.test.js \
  webdemo1-1/js/modules/tools/AgentChat.test.js \
  webdemo1-1/js/modules/tools/Culture.test.js \
  webdemo1-1/js/modules/tools/Materials.test.js \
  webdemo1-1/js/modules/tools/WordBook.test.js \
  webdemo1-1/js/modules/tools/WordPicker.test.js \
  webdemo1-1/js/modules/tools/Writing.test.js

# 交互 26 项
node --test tests/interaction/*.mjs

# 后端 56 项（含 Spring 上下文；需本地 MySQL/Redis）
mvn -f backend/pom.xml test
```

### 本轮浏览器验证

- 真实 DeepSeek 跑通四个角色：写作范文卡、演讲稿卡、语法点卡/出题、文化回答/节点卡。
- 刷新后按账号恢复消息和卡片。
- 「练朗读」切到语音测评并填入文本；「新对话」保留上一段，历史侧栏可切换/删除。
- 断网、登录失效、快捷提问失败：中文提示、登录链接、失败消息不写入、prompt 可恢复。
- 代理 41 条消息 / 40,001 字符 / 流式请求均被拒绝并给出可读原因。
- 页面标题、侧栏、登录/注册/价格/个性化页均无旧品牌名；无控制台报错、无失败请求。
- 顶部返回键、四个角色的历史侧栏均通过；旧版单数组历史迁移通过。

详细记录见 [QA 记录](../qa/2026-11-08-agentchat-qa.md)。

## 6. 已知问题与风险

1. **注册验证码未在服务端强制**：`verifyCode` 正确时返回 `true`，但 `signup` 不检查验证码；直接调 API 可跳过邮箱验证。UI 流程会先验证。公开上线前建议在服务端加“已验证”状态，或让 `signup` 接收验证码。
2. **密码明文存储**：登录仍是 `user.getPassword().equals(password)`，属历史实现；公开上线前应改哈希并做迁移。
3. **AI 代理无按用户限流**：只有 40 条 / 40,000 字符上限；公开测试前建议加每用户配额或频率限制。
4. **会话仍是 localStorage**：按角色/账号隔离，但明文保存、不跨设备；本工作树前端未发现退出登录清理这些键的代码。
5. **语法卡片按下标恢复**：旧记录存 `level|index`，调整 `grammar-points.js` 顺序会恢复错位；建议改用稳定 id。
6. **没有正式 HSK 试题库**：`exam.html` 的“真题模考/历年真题”只是锁定入口，没有数据；不要对外宣称已有题库。
7. **文档基线仍冲突**：`PROJECT_STATUS.md` 的 2026-11-04“四项工具”记录与当前七项工具不一致；已加 2026-11-08 指针，但旧段落未改写。
8. **比赛资料是二进制大文件**：本轮只做文本替换和改名；提交前确认是否要把这些大文件一起纳入，避免仓库体积和审阅成本失控。

## 7. 接下来的事情

### P0：先定范围，再动代码

1. 用户确认：四个 AgentChat 角色是否正式取代 2026-11-04 的四项工具基线；确认后同步改写 `PROJECT_STATUS.md`，不要让文档和代码继续矛盾。
2. 用户确认：是否把当前工作树提交。建议拆成可审阅的提交：
   - 品牌替换（含比赛资料）
   - 四角色 AgentChat 与历史会话 UI
   - 后端代理上限与错误提示
   - 文档/QA
3. 用户确认：公开/预发前是否先修安全三件事（注册验证码、密码哈希、AI 限流）。若只做封闭体验，可先记录风险再上线。

### P1：上线前最小验证

4. 在预发环境创建独立测试账号，配置 `AI_API_KEY` / `AI_API_URL` / `AI_MODEL`、SMTP、MySQL/Redis；不要复用生产学生账号。
5. 按 QA 清单跑四个角色、刷新恢复、失败路径、历史切换、代理上限、品牌页面。
6. 为四个角色准备代表性评测问题（正常、超等级、事实不确定、练习反馈、长对话、服务错误），记录模型、时间、输入/输出长度；不要把 UI 通过当成模型质量结论。
7. 给语法/文化/阅读补来源、作者、许可证、审核状态；不要用模型临时生成内容填正式题库。

### P2：以后再做

8. 服务端持久会话：仅在明确需要跨设备/教师查看/学习报告时做；可复用现有 `chat_session` / `chat_message`，加 `tool_key` 或新表，先定义保留期、删除和隐私边界。
9. 摘要压缩：当前 12 条上下文没必要；等评测显示长对话或长文触发上限，再做“最近 N 条原文 + 更早滚动摘要”。
10. Pi Agent：现阶段不需要；只有出现多步工具调用、长期记忆、分支教学剧本时再做小型技术验证。

## 8. 预发/线上测试清单

1. 部署到预发，确认 HTTPS、Nginx、后端、MySQL/Redis、SMTP。
2. 配置 AI 密钥/模型和 SMTP；不要把密钥写进前端。
3. 在预发库创建独立测试账号；确认验证码邮件主题为「声达聆 验证码」。
4. 检查首页、登录、注册、价格、个性化、工作台标题和侧栏均无旧品牌名。
5. 四个角色各发一条真实请求：有回复、卡片正确、无控制台报错。
6. 测历史：发两段话、切换旧会话、删除、刷新恢复。
7. 测失败：断网/超时、登录失效、超长输入；确认中文提示和输入恢复。
8. 测交接：练朗读、让数字人讲（如数字人环境可用）。
9. 记录模型、延迟、输入/输出长度；不要使用真实学生数据做公开测试。

## 9. 给下一位 Agent 的可复制提示词

同样的内容也放在 [2026-11-08-next-agent-prompt.txt](2026-11-08-next-agent-prompt.txt)，方便直接复制。

```text
你将接手「声达聆」中文学习项目的四个 AgentChat 角色后续开发。

先阅读：
1. docs/handoff/2026-11-08-agentchat-launch-handoff.md（本文件，当前状态以此为准）
2. docs/qa/2026-11-08-agentchat-qa.md（本轮联调与上线前检查）
3. docs/PROJECT_STATUS.md（注意其中 2026-11-04 的四项工具记录与当前七项工具不一致）

开发入口：
/Users/vinsenz/.codex/worktrees/unified-development/Chinese-Learning
分支：codex/unified-development，当前相对 origin 领先 2 个提交，工作区有大量未提交改动和未跟踪文件。

硬性约束：
- 先核对 git status，保留所有现有改动；不要清理、重置、切分支、覆盖工作树。
- 不要把 /Users/vinsenz/Projects/Chinese-Learning 的 main 当作同一份代码。
- 不要连接或修改生产服务器；不要提交、推送、部署，除非用户明确授权。
- 不要读取无关用户聊天正文或数据库业务内容；测试账号密码只在 .local/ 下，不要写进代码、文档或提交。
- 品牌名是「声达聆」。旧品牌名已全部替换；域名 shengdonghanyu.com、Java 包名 com.shengdonghanyu、soundarin.avatar.v1 协议标识是有意保留的内部标识。
- 四个角色是共用 AgentChat 的提示词角色，不是四个独立 Agent；没有工具调用/规划/角色委派。

当前实现：
- 四个角色：写作家、演讲家、语法家、文化家；共用 webdemo1-1/js/modules/tools/AgentChat.js。
- 调用链：AgentChat.send → ToolKit.chat → POST /api/fastgpt/chat/completions → FastGptProxyController → DeepSeek。
- 上下文：system + 最近 12 条消息；每个角色本地最多 20 段历史会话、每段 40 条；localStorage 按账号隔离，不跨设备。
- 工具页顶部返回键已移到工作台标题行；历史会话是左侧滑出侧栏。
- 其他工具：单词本、阅读家、中外互译仍是各自页面；工具总数 7。

本地运行：
- 前端 4195、后端 8091、MySQL 23306、Redis 26379、测试 SMTP 21025。
- 启动：docker compose --env-file .local/runtime.env -f compose.local.yml up -d
  mvn -f backend/pom.xml package -DskipTests
  /usr/bin/python3 scripts/mail_sink.py
  python3 scripts/run_backend.py
  python3 scripts/preview.py --port 4195 --backend http://127.0.0.1:8091
- 测试账号：qa_agent_1108；密码见 .local/qa-account.json，不要外泄。

先做只读核对，然后向用户报告：
- 当前工作树/服务/账号状态；
- 四个角色的真实调用链、上下文、保存方式、失败处理；
- 与 PROJECT_STATUS 的差异；
- 测试现状与缺口；
- 下一步最小改动建议。

用户已倾向继续做四个 Agent 方向，但尚未最终确认是否提交/部署。涉及产品范围、提交、部署、账号或生产配置时，先列出选项和影响，等用户决定。
```

## 10. 关键文件索引

| 文件 | 用途 |
| --- | --- |
| `webdemo1-1/js/modules/tools/AgentChat.js` | 四角色共用聊天、历史会话、失败处理 |
| `webdemo1-1/js/modules/tools/ToolKit.js` | 模型请求、卡片、等级、错误文案 |
| `webdemo1-1/js/modules/tools/ToolHub.js` | 工具页、返回键/标题联动 |
| `webdemo1-1/js/modules/tools/{Writing,SpeechWriter,Grammar,Culture}.js` | 四个角色提示词与卡片 |
| `webdemo1-1/styles/tools.css` | 工具页、对话、历史侧栏样式 |
| `backend/.../FastGptProxyController.java` | 模型代理与上限 |
| `backend/.../interaction/AgentReply.java` | 数字人回复链路（与四角色分开） |
| `docs/qa/2026-11-08-agentchat-qa.md` | 本轮 QA 记录 |
| `.local/qa-account.json` | 本地测试账号（不提交） |
