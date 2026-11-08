# 四角色 AgentChat 上线前 QA 记录

日期：2026-11-08
范围：写作家、演讲家、语法家、文化家（共用 `AgentChat`）以及登录、品牌、失败路径、代理上限。
环境：`/Users/vinsenz/.codex/worktrees/unified-development/Chinese-Learning`，分支 `codex/unified-development`，本地 `127.0.0.1:4195` / `8091` / `23306` / `26379` / `21025`。未连接生产服务器，未使用真实学生数据。

## 测试账号与测试邮箱

- 本轮新建的本地 QA 账号保存在 `.local/qa-account.json`（Git 忽略，600 权限），只用于本地库。
- 历史可用账号：`.local/preview-account.json`、`.local/stage-test-account.json`；密码仅保存在 `.local/`。
- 本地测试邮箱：`127.0.0.1:21025` → `.local/mail/*.eml`，不向外部投递。验证码邮件主题实测为「声达聆 验证码」，验证码校验返回 `true`。
- 未把任何账号、密码或 AI 密钥写入源码、测试或文档。

## 本轮结果

| 项目 | 结果 |
| --- | --- |
| 登录与页面品牌 | 通过；登录页标题、侧栏、工作台标题均为「声达聆」；页面文本无旧品牌名 |
| 写作家 | 通过；真实 DeepSeek 返回 `【范文】`，渲染标题/正文/要点卡片，字数标注 HSK 3 |
| 演讲家 | 通过；返回 `【演讲稿】`，渲染标题/正文卡片，字数与约 1 分钟估算正确 |
| 语法家 | 通过；语法点卡片可渲染，AI 按点出题，回答进入多轮上下文 |
| 文化家 | 通过；图谱节点卡片可渲染，AI 回答正确，回答后「让数字人讲」按钮可见、位于对话区内 |
| 刷新恢复 | 通过；文化家 4 条消息 / 2 张卡片按账号恢复 |
| 返回键与会话历史 | 通过；工具内标题改为「返回箭头 + 工具名」，不再有重复的“全部工具”行；每个角色有本地历史会话侧栏，可切换、删除、刷新恢复 |
| 失败路径 | 通过网络中断、伪造 2003 登录失效验证：提示为中文；登录失效有「前往登录」；失败消息不写入历史；快捷提问失败后恢复完整 prompt |
| 代理上限 | 41 条消息返回「单次请求最多 40 条消息」；40,001 字符返回「对话内容过长」；流式请求仍被拒绝 |
| 交接动作 | 「练朗读」切到语音测评并填入范文；「新对话」清空当前消息到开场消息，并把上一段保留在历史会话 |
| 控制台/请求 | 无失败请求、无控制台报错（补 favicon 后） |
| 工程测试 | 前端 60 项、交互 26 项、后端 56 项全部通过 |

真实模型单轮请求日志时间约 2–4 秒；本轮未做正式延迟统计，也未记录 token 用量。

## 本轮优化

- `AgentChat.js`：失败时恢复完整 prompt；只有卡片才滚到开头，纯文字/操作按钮滚到底，避免「让数字人讲」被输入框遮住；新增按角色、按账号的本地历史会话（最多 20 段、每段 40 条），支持切换、删除、刷新恢复；兼容旧版单数组存储。
- `ToolHub.js` / `index.html` / `workspace-refresh.css`：返回键移到工作台标题行，只保留箭头和工具名，移除重复的“全部工具”行，给对话区腾出高度。
- `ToolKit.js`：AI 请求加 65 秒超时；网络错误/超时统一为中文提示。
- `FastGptProxyController.java`：消息过多、内容过长、格式错误分别给出可读原因；仍在上游调用前拦截。
- `login/register/personal-learn/pricing.html`：补 favicon，消除本地 404。
- 品牌：源码、README、Nginx 注释、`PROJECT_STATUS` 链接文字、比赛资料 docx/pptx 内的旧品牌名改为「声达聆」；PPT 文件名同步修改。
- 新增测试：网络/超时错误文案；代理超条数/超长度原因；会话标题生成与旧存储迁移。

## 上线前需要决定或处理

1. **注册验证码未在服务端强制**：`verifyCode` 正确时返回 `true`，但 `signup` 本身不检查验证码；直接调 API 可跳过邮箱验证。UI 流程会先验证，但公开上线前建议在服务端加“已验证”状态或让 `signup` 接收验证码。本轮未改，避免影响现有注册契约。
2. **密码明文存储**：登录逻辑仍是 `user.getPassword().equals(password)`，属历史实现。公开上线前应改为哈希并做迁移。
3. **AI 代理无按用户限流**：登录用户可反复调用代理，只有 40 条/40,000 字符上限。公开测试前建议加每用户配额或频率限制。
4. **本机会话仍是 localStorage**：已有按角色的会话列表，但只在本浏览器、明文保存，不跨设备；本工作树前端未发现退出登录时清理这些键的代码。线上测试请使用专用账号，不要用真实学生账号。
5. **语法卡片按下标恢复**：旧记录存 `level|index`，调整 `grammar-points.js` 顺序会导致恢复到错误语法点；建议后续改用稳定 id。
6. **没有正式 HSK 试题库**：词表、语法点、文化图谱、朗读素材不等于真题/模拟题；`exam.html` 的“真题模考/历年真题”目前没有对应数据。
7. **文档基线仍有冲突**：`PROJECT_STATUS.md` 的 2026-11-04 四项工具记录与当前七项工具不一致，需要产品确认后再改文档。

## 线上/预发测试步骤

1. 部署到预发环境，配置 `AI_API_KEY`、`AI_API_URL`、`AI_MODEL`（默认 `deepseek-flash`）和 SMTP；不要把密钥写进前端。
2. 在预发库创建独立测试账号（不要复用生产账号），确认登录、注册验证码邮件主题为「声达聆 验证码」。
3. 打开工作台，检查侧栏、标题、登录/注册页、页脚均无旧品牌名。
4. 依次进入写作家、演讲家、语法家、文化家，各发一条真实请求，确认：有回复、对应卡片出现、无控制台报错。
5. 测试失败路径：断网/超时、让登录失效、超长输入；确认提示为中文且输入可恢复。
6. 刷新页面，确认本账号历史与卡片恢复；点“历史”切换旧会话、点“新对话”确认当前清空而旧会话保留。
7. 记录模型、时间、输入/输出长度与实际回答；不要用“UI 通过”代替模型质量结论。

## 本地复现命令

```sh
# 前端单测（58 项）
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

# 交互单测（26 项）
node --test tests/interaction/*.mjs

# 后端单测（56 项；需本地 MySQL/Redis 跑 contextLoads）
mvn -f backend/pom.xml test
```
