# 声达聆：统一开发记录

更新：2026-09-28。本文承接前后端界面与数字人互动两个聊天，区分当前实现和建议的下一步。

> 2026-11-08：品牌统一为「声达聆」，四个 AgentChat 角色的本地联调与上线前 QA 见[记录](qa/2026-11-08-agentchat-qa.md)，当前状态与下一步见[交接文档](handoff/2026-11-08-agentchat-launch-handoff.md)。
>
> 2026-11-08 晚：工具页第二轮。AgentChat 支持真流式输出（新接口 `POST /api/fastgpt/chat/stream`，SSE；nginx 需 `proxy_buffering off`，见仓库 `nginx.conf`）、同会话/跨角色排队（前端全局 2 路、后端每用户 1 路 + 最多 3 条排队）、左上角会话下拉与撤销删除；AI 对话改用同一组件并接服务端会话；阅读家改为对话形式；文化家图谱重做为右侧面板（Obsidian 风格）；单词本按多邻国思路重做（目标环、连续天数、单元路径、混合题型、错题回炉）；中外互译重做（点词查词、重点词语一键加入单词本）；朗读家已移除。测试：前端 69、互动 26、后端 63 全部通过。部署目标为新服务器 `8.133.189.42`。

## 统一入口

- 主聊天：[声达聆 · 前后端与数字人统一开发](codex://threads/01a0e33d-9532-7503-a765-d4dd2948e470)。后续项目开发在这里继续。
- 历史聊天：[前后端工作交接记录](codex://threads/01a0bf41-3844-7603-bc53-12e4606b1dc6)。已完成交接并停止修改。旧聊天归档后触发工作树清理，现已解除归档，保留历史；后续不通过归档此聊天清理代码。
- 当前代码：`/Users/vinsenz/.codex/worktrees/unified-development/Chinese-Learning`，分支 `codex/unified-development`。旧工作树被应用清理后，已从 `archive-cleanup` 源码快照恢复两边最新代码，并将工作树绑定到主聊天。原有未提交源码已包含在恢复快照中。
- `/Users/vinsenz/Projects/Chinese-Learning` 的 `main` 以及 8092 独立实验页不是当前开发入口。本地启动方式见[根 README](../README.md)，互动协议见[接入说明](interaction/README.md)。

应用没有提供拼接两份聊天历史的工具；本次完成的是上下文、代码入口和后续工作的统一。

本日交接后已重新启动本地前端、后端和测试 SMTP；4195 页面返回 200，并加载录音胶囊、评分动画和互动模块。同源交互接口对未登录请求返回预期的 401；8091、21025、23306、26379 均可连接。这是启动与鉴权冒烟检查，不是外部供应商端到端验证。预览：[当前工作台](http://127.0.0.1:4195/index.html#voice-interaction)。

恢复说明：本地运行配置已从仍运行的后端进程恢复并保持私密；前后端和测试 SMTP 已切到新工作树，MySQL / Redis 原数据卷保留。构建通过。忽略文件不在源码快照中，旧临时截图、日志及音频文件不能视为已恢复。

本次登录检查：已用本地测试 SMTP 完成测试账号注册，并在应用内浏览器通过登录表单正常登录。个人资料和零条测评记录正常读取；数字人画面可加载；互动会话与台词提交成功，页面显示“台词已准备，尚未送达数字人”；收起、展开、停靠下方及放回画面均通过。账号信息仅存于忽略目录 `.local/preview-account.json`。未申请麦克风权限，未调用腾讯评分或外部 AI，也未验证人物受控播报。

## 当前已实现与未完成范围

| 模块 | 当前实现 | 仍需完成或验证 |
| --- | --- | --- |
| 现有工作台 | 原 HTML/CSS/JS 界面、玻璃效果、导航与窄屏布局；保留正文、价格和入口 | 不在本轮新增原有占位业务 |
| 业务后端 | Spring Boot、Redis 登录态、MySQL；登录注册、资料、聊天、评分保存、录音上传与历史已接回 | 真实邮件与供应商链路仍需端到端验证 |
| 朗读练习 | 复用 PCM 的录音波形、计时、停止控件；真实分数的数字过渡；录音失败与迟到回调收尾 | 实际麦克风、腾讯 SOE、FastGPT 联合成功链路尚未完整实测 |
| 数字人入口 | 同源 `avatar-stage.html`：沿用原托管形象 Shizuku 与「可爱城市」背景，接受互动卡的播报与打断，音量驱动口型（2026-11-03 替换原 Light4AI 托管页） | 动作、头发物理未接；素材许可待确认 |
| 交互底座 | 当前账号鉴权，临时交互会话、轮次、取消、旧结果隔离；`AvatarBridge` / `AvatarHost` 协议；`agent.ask` 把场景上下文与最近 6 轮对话交给 OpenAI 兼容接口 | 本地未配置 AI 密钥，仅用模拟接口验证；游戏规则、判分、语音输入未接 |
| 数字人语音 | 服务器默认腾讯云语音合成（TextToVoice）；本机可设 `INTERACTION_TTS_PROVIDER=local` 用 macOS `say` | 尚未用真实密钥实测签名通过 |

录音模块的 `pendingRecorderStart` 保护要保留：现有录音 SDK 共享 Worker，浏览器权限请求未决时不能并发启动第二个录音器。原“听反馈”使用浏览器语音能力，也不等于数字人控制。

既有验证记录来自两个聊天的交接，本次文档整理未重跑：前后端界面侧最近 37 项前端检查通过，较早业务后端 19 项检查通过；交互侧最近 7 项控制器检查通过，较早交互后端 19 项及会话工具 4 项检查通过。它们覆盖不同范围，不能作为整站或供应商全部通过的结论。

## 上线准备（2026-11-03）

已在本机用 Linux 容器模拟服务器验证（nginx 1.20 加载仓库 `nginx.conf`、Java 17 运行新 jar、全新 MySQL 建表）：用局域网 IP 访问可注册、登录、进入工作台，数字人画面与互动卡正常；页面不再依赖 jsdelivr；2.5 MB 上传不再被 nginx 拦截；未配置腾讯语音合成时提示明确，配置错误密钥时腾讯云返回 `AuthFailure.SecretIdNotFound`，说明服务器到腾讯云的请求链路可用。

上线前仍需在服务器上完成：

1. 备案完成前用 IP 访问：部署新版 `nginx.conf`（新增 `listen 80 default_server` 段）并 `nginx -t && nginx -s reload`；安全组放行 80。HTTP 下浏览器禁用麦克风，语音测评无法录音，数字人不受影响。
2. 静态文件：`webdemo1-1/` 全部内容复制到 `/usr/share/nginx/html/`（含 `live2d/`、`js/vendor/`）。
3. 后端：上传新 jar，按 `backend/.env.example` 写 `/home/ubuntu/shengdonghanyu.env`，安装新版 `shengdonghanyu.service` 后 `systemctl daemon-reload && systemctl restart shengdonghanyu`。
4. 数据库：确认已执行 `add_user_profile_fields.sql`、`add_chat_tables.sql`。
5. 腾讯云账号开通「语音合成」并配置密钥；用真实密钥让数字人说一句话，确认签名通过。
6. 注册验证码需要真实 SMTP；或提前为组员建好账号。
7. 建议安全组关闭公网 8088，只经 nginx 访问后端。

## 语音测评自动拼音（2026-12-15）

已部署 `1ffacaf` 到 8.133.189.42，只覆盖 4 个前端文件：`index.html`、`js/modules/SpeechPractice.js`、`js/vendor/pinyin-pro-3.29.5.min.js`（含 LICENSE）。自己输入、粘贴或其他页面写入的朗读内容由 pinyin-pro 在浏览器本地生成拼音；题库题目仍用手写拼音。已对「得 / 地 / 长得 / 倒茶」和儿化做规则修正。同日再部署 `95ebc33`（只覆盖 `index.html`、`SpeechPractice.js`）补标轻声：常用轻声词约 70 个、动词重叠（看看）、经历义「过」（去过）；与 80 条题库手写拼音对照仅余 6 处差异（古诗、绕口令个别字）。

- 线上三个文件与提交逐字节一致，`https://shengdonghanyu.com/index.html` 实测生成正确。
- 备份 `/root/backup-web-20261215-132752.tgz`（拼音上线前）、`/root/backup-web-20261215-144554.tgz`（轻声上线前）；回滚：解压对应包覆盖 `/usr/share/nginx/html`。部署脚本 `.local/deploy-20261215/pinyin-deploy.command`、`neutral-deploy.command`。

## 备案通过与域名切换（2026-12-02）

ICP 备案通过：`京ICP备2026079113号-1`（主体董佳棋）。域名 A 记录此时仍指向旧服务器 121.43.81.138（11-04 版）。

- 域名证书：阿里云 DigiCert 免费证书，覆盖主域与 www，有效期至 **2027-03-01**，到期需在阿里云重新申请并手动替换。
- 旧服务器 121.43.81.138：过期证书已替换（`/etc/nginx/ssl/`，旧文件 `*.bak-20260911`），域名切走前保持可用，切换后先保留作回退。
- 新服务器 8.133.189.42：证书放 `/etc/nginx/ssl/`；`conf.d/shengdaling-https.conf` 由 `.pending` 改证书路径后启用（www 301 到主域）；`shengdaling-ssl.conf` 的 443 加 `default_server`，否则无 SNI 的 IP 访问会拿到域名证书。`/root/shengdaling-go-live.sh` 不必再运行。备份 `/root/backup-domain-https-20261202/`。
- 页脚备案号：`entry.html` 版权行、工作台侧边栏底部，在 `db32287` 基础上只覆盖了 5 个文件。
- 数据库：两台各用本机 MySQL。新库已包含旧库的评分与会话；旧库独有 1 个账号且无练习记录，未迁移。
- 2026-12-02 23:20 阿里云 DNS 已把 `@`、`www` 的 A 记录改为 8.133.189.42，公共 DNS 均已生效，域名访问为 `db32287` + 备案号。旧服务器保留数日作回退（DNS 改回 121.43.81.138 即可）。
- 待办：公安联网备案（30 日内）。

## 线上部署记录（2026-11-08，新服务器）

已部署 `d690d56` 到新服务器 8.133.189.42（Alibaba Cloud Linux 3，root）。用 `http://8.133.189.42/` 访问。

- 前端：`git archive` 的 `webdemo1-1` 覆盖到 `/usr/share/nginx/html`（未删除旧文件）。
- nginx：站点配置在 `/etc/nginx/conf.d/shengdaling.conf` + `/etc/nginx/shengdaling-site.inc`（不是仓库 `nginx.conf`）；在 inc 中新增 `location = /api/fastgpt/chat/stream`（关闭缓冲，读超时 300s）。
- 后端：`/home/ubuntu/backend-0.0.1-SNAPSHOT.jar`，systemd `shengdonghanyu`，端口 8088，配置 `/home/ubuntu/shengdonghanyu.env`。本次未执行 SQL。
- 检查：静态资源 200；未登录访问流式接口返回 JSON 错误（需登录）；四个服务 active。
- 备份与回滚：`/root/backup-20261108-214201/`（html.tgz、旧 jar、旧 inc）。本机 `.local/rollback-prod.command` 一键回滚；部署脚本 `.local/deploy-prod.command`，只读检查 `.local/server-check.command`。

### HTTPS（2026-11-08 晚，备案前临时方案）

备案未下来、不能用域名，为了让浏览器允许麦克风（语音测评、练朗读），给 IP 配了 Let's Encrypt **IP 地址证书**：`https://8.133.189.42/`，http 照常可用。

- certbot 5.9 装在独立环境 `/opt/certbot`（Python 3.11），webroot 验证走 `/var/www/certbot`；账号未留邮箱。
- 证书 `/etc/letsencrypt/live/8.133.189.42/`，shortlived 配置，**6 天有效**；`renew_before_expiry = 2 days`，`/etc/cron.d/certbot-ip` 每天 03:17、15:17 检查并 reload nginx，日志 `/var/log/certbot-renew.log`。续期演练已通过（certbot 非交互续期自带最长约 8 分钟的随机等待，属正常）。
- nginx 新增 `/etc/nginx/conf.d/shengdaling-ssl.conf`（443，复用 `shengdaling-site.inc`）。安全组 443 已放行。备份 `/root/backup-https-20261108-220325/`。
- 备案下来、切到域名后：给域名申请正常证书，并评估是否保留 IP 证书。

### 口语评测（2026-11-08 晚）

- 新腾讯云账号（AppID 1527873263）购买「口语评测（新版）」1 万次资源包（有效期至 2027-11-07，套餐包含 50 路免费并发），已开通服务；密钥写入服务器 `/home/ubuntu/shengdonghanyu.env`（备份 `.bak-20261108223202`）。
- 修复签名：签名原文必须用参数原始值，只在 URL 中编码 `ref_text`；原写法对中文文本返回 4002。读字/句子/段落三种模式握手均返回 success。旧 jar 备份 `/root/backup-soe-20261108-223916.jar`。
- 语音合成（示范读音、数字人）共用这组密钥，需在该账号开通语音合成。

## 线上部署记录（2026-11-04）

已部署 `0a8c6ac` 到阿里云服务器 121.43.81.138（Alibaba Cloud Linux 3，2 核 / 1.9 GB）。备案完成前用 `http://121.43.81.138/` 访问。

- 前端：`/usr/share/nginx/html`（保留 `.well-known`）。nginx 站点配置：`/etc/nginx/conf.d/shengdonghanyu.com.conf`，与仓库 `nginx.conf` 一致（证书 `/etc/nginx/ssl/`，录音 `alias /www/wwwroot/web/audios/`）。
- 后端：`/home/ubuntu/backend-0.0.1-SNAPSHOT.jar`，systemd `shengdonghanyu`（与仓库 `shengdonghanyu.service` 一致，堆上限 512 MB、SerialGC）。配置在 `/home/ubuntu/shengdonghanyu.env`（600，仅 root；由旧版内置配置迁移，未入库）。数据库 `shengdonghanyu`，旧版已有所需表结构，本次未执行 SQL。
- 部署后：后端常驻内存约 243 MB，整机可用约 700 MB；数据库、Redis 连接正常；未登录访问新接口返回 401。
- 回滚：`/root/backup-20261104/` 存有旧 jar（`old-backend.jar`）、旧 systemd 单元、旧 nginx 配置、旧网站 `html.tgz` 与录音 `audios.tgz`。还原对应文件后执行 `systemctl daemon-reload && systemctl restart shengdonghanyu && nginx -t && systemctl reload nginx`。
- 待办：安全组关闭公网 3306、8088；腾讯云开通语音合成；作废并重发泄露的密钥后修改 env 文件并重启后端；登录后实测数字人发声与 AI 回答。

## 品牌、工具板块与下一阶段整理（2026-11-04）

品牌名定为 **声达聆**（组长旧文档中的“声达聆境 Soundarin”不再使用）。网页标题、侧栏、登录注册、首页页脚（`img/logo-mark.png` + 文字）、验证码邮件主题和数字人自我介绍已改名；联系邮箱、Java 包名、`soundarin.avatar.v1` 等内部标识未改。

工具板块精简为四项，代码在 `webdemo1-1/js/modules/tools/`、样式 `styles/tools.css`。删去与 AI 对话重叠的文化家、语法家，与演讲家重叠的写作生成，与语音测评重叠的朗读家。

| 工具 | 实现 | 说明 |
| --- | --- | --- |
| 中外互译 | 双栏翻译界面，自动检测 + 14 种语言，互换方向，译成中文可附拼音，可转去练朗读 | |
| 演讲家 | 主题、场合、时长、HSK 难度、风格 → AI 演讲稿，可复制或转去练朗读 | 按约 180 字/分钟估算长度 |
| 阅读家 | HSK 1–6、7–9 选级，按主题 AI 生成短文（生词表 + 思考题），生词可收藏 | 精选文章库结构在 `reading-library.js`，目前为空 |
| 单词本 | 学新词（AI 按等级与主题出 10 词）、我的生词、闪卡复习 | 生词存浏览器 localStorage，按账号区分；跨设备需后端加表 |

AI 调用复用 `/api/fastgpt/chat/completions`，不传 chatId，不进入 AI 对话历史。本地无 FastGPT 密钥，只用模拟回复验证了界面与解析；真实模型是否稳定遵守输出格式需上线后实测。

### 组长方向对照（依据 `比赛资料/声达聆境_项目实施部分_修改版.docx`，正式需求文档待组长提供）

| 模块 | 文档要求 | 现状 | 待做 |
| --- | --- | --- | --- |
| 部署前提 | HTTPS、密钥安全 | IP + HTTP，浏览器禁用麦克风；有密钥泄露待作废 | 备案后上 HTTPS；作废并重发密钥 |
| 语音测评 | 声韵调细分、错因解释、示范音、复练任务、错因标签入库 | 评分、着色、AI 文字建议、历史记录已有 | 示范音（腾讯语音合成已接）、结构化错因标签、复练入口 |
| 数字人 + 小游戏 | 声调挑战、点餐、问路、文化问答等，语音作答、数字人追问纠错 | 数字人显示、播报、对话可用；无游戏 | 年度主要增量，先做 1～2 个完整关卡 |
| 知识图谱推荐 | 错误 → 知识点 → 推荐任务 | 未开始 | 需确认图谱来源；可先做规则映射 |
| UI 与学习路径 | 今日任务、关卡地图、学习报告曲线、中英双语、移动端 | 新版桌面 UI 完成 | 学习报告页、中英双语、今日任务、手机端 |

### 手机端现状（375 宽，本地预览检查）

后续要做手机端，等组长文档后排期。现状：

- 基本可用：首页、语音测评、语音交互（数字人）、AI 对话、考试冲刺、个性化学习；工作台在窄屏改为顶部横向导航。
- 需要改：
  - 新工具页没有窄屏样式：首页卡片被挤成竖条，阅读家左侧等级栏占掉一半宽度，主题标签竖排，翻译双栏过窄。
  - 顶部导航 9 项只能横向滑动，“工具”“评测记录”等不可见，建议改为底部标签栏或菜单。
  - “购买冲刺包/购买升级”浮动按钮压住正文。
- 手机录音同样依赖 HTTPS。

### 待组长确认

1. 正式需求文档：优先做哪些模块、比赛或验收时间点。
2. 知识图谱使用哪份数据或哪家接口。
3. 手机端范围：全部页面，还是只做学习者常用页面（测评、数字人、工具）。

## 界面方向：人物、场景、轻量输入共同组成练习

弹窗只是当前容器的选择。建议保持人物为主视角，把题目与操作放进同一个场景，整轮结束时再显示较完整的总结。

| 形式 | 学生直接做什么 | 人物如何回应 | 优先级 |
| --- | --- | --- | --- |
| 底部字幕与短选项 | 看两行字幕，点短回复或开口回答 | 说话、表情、视线与已有动作 | 先做，适合通用底座 |
| 场景物件与热点 | 点书、杯子、商品等物件 | 看向物件，说明或提示 | 下一步添加，适合选词与找物 |
| 桌面拖拽 | 排词卡、将物件放入指定区域 | 对操作给出即时反馈 | 规则明确后添加 |
| 人物触碰 | 点已配置的头部或身体区域 | 表情、动作、重听等 | 作为辅助入口；关键操作仍有可访问按钮 |

场景物件和字幕可以使用现有 DOM/CSS，与 Live2D canvas 叠在同一容器内，不要求把按钮都画进 WebGL。游戏的拖放和判分由业务实现；Live2D 提供模型输入和表现。

## 可以学习的项目与真实能力

以下为 2026-09-28 对官方文档及仓库源码的核验，没有在本机运行这些开源项目。

1. **[Live2D Cubism Web 官方样例](https://github.com/Live2D/CubismWebSamples/blob/develop/Samples/TypeScript/Demo/src/lapplive2dmanager.ts)**：`onTap` 中点击头部切换表情、点击身体播放动作，`onDrag` 将指针位置交给模型。适合学习人物反馈；该拖动不是独立物件的拖放游戏。
2. **[Sentio 的人物与背景层](https://github.com/wan-h/awesome-digital-human-live2d/blob/main/web/app/%28products%29/sentio/components/live2d.tsx)**及[输入模式](https://github.com/wan-h/awesome-digital-human-live2d/blob/main/web/app/%28products%29/sentio/components/chatbot/index.tsx)：背景、Live2D 与聊天控件分别组织。可借鉴沉浸式布局；开源代码的能力不等于当前托管 iframe 已向我们开放接口。
3. **[Open-LLM-VTuber 的布局](https://github.com/Open-LLM-VTuber/Open-LLM-VTuber-Web/blob/main/src/renderer/src/App.tsx)**及[底部字幕](https://github.com/Open-LLM-VTuber/Open-LLM-VTuber-Web/blob/main/src/renderer/src/components/canvas/subtitle.tsx)：人物舞台、可折叠面板和字幕分开，可学习如何减少遮挡。教学选项与游戏判定需要自己实现。

官方能力依据：[HitAreas 命中检测](https://docs.live2d.com/en/cubism-sdk-manual/hitarea/)、[参数操作](https://docs.live2d.com/en/cubism-sdk-manual/parameters/)、[动作事件](https://docs.live2d.com/en/cubism-sdk-manual/motion/)、[WAV 音量口型](https://docs.live2d.com/en/cubism-sdk-tutorials/native-lipsync-from-wav-web/)。

动作、表情、可点区域依赖模型已有资源及配置，SDK 不会自动生成“举手接苹果”等新动作。官方音量口型示例驱动嘴部开合，示例本身不播放声音，也不能据此声称有中文音素级口型。

## 下一步建议：先完成一轮可控的人物互动

沿用现有前后端，将数字人显示端改为可修改的同源宿主，接入现有桥接协议。优先用 Cubism Web 构建小范围 driver，借鉴 Sentio 的场景组织；本阶段无需迁移整个 Next.js / Python 项目或引入游戏引擎。实施前需要确定可使用的模型文件、贴图、动作和表情，不能从“iframe 中看得到人物”推断已拥有资源。

```mermaid
flowchart LR
    Scene[场景点击 / 短选项 / 语音输入] --> Controller[现有交互控制器]
    Controller --> Backend[现有 Spring Boot 会话与业务]
    Backend --> Reply[台词与允许执行的动作]
    Reply --> Controller
    Controller --> Host[受控 Live2D 宿主]
    Host --> Audio[真实音频播放与口型]
    Audio -->|开始 / 结束 / 打断| Controller
```

第一轮验收：输入一句台词，人物真实播报并随音频张嘴；可中途打断，声音和嘴部及时停止；切页取消当前轮次；旧回调不复活；只有音频自然结束才推进下一步。保持同一音频播放链路，动作结束不能代替播报结束。

之后再加最小的场景热点和底部选项。教学 Agent 后续负责理解输入、提示和对话，业务代码负责允许的状态变化及判分。用户尚未选定具体游戏，本记录不预设题库或玩法。
