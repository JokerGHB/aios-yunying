# 公众号实时搭建预览设计方案

## 目标

在不改变 `create-wechat-article` 正式研究、写作、校验和 `build_article.py` 交付流程的前提下，让左侧预览在文章生成期间持续出现可验证的 HTML、CSS、组件层级和图片位置。

核心要求：

- 主路径只保留一次公众号生成调用，不因每个段落增加模型往返。
- 左侧必须在最终生成结束前至少出现多次有效更新，而不是只在最后替换一次。
- 每次左侧更新都是完整 HTML 文档，不把半截 HTML、半截 CSS 或半截 JSON 写入 iframe。
- 预览使用与正式排版相同的主题和组件渲染器；最终 HTML 仍由 `build_article.py` 生成。
- 当 DSH 不提供参数增量时，系统必须检测出来并切换到有界的阶段提交方案，不能假称实时。
- 原始 `create-wechat-article` Skill 的现有文件保持不变；工作台特有行为由插件协议和 DSH 系统提示承载。

## 当前事实与问题

- [dsh/index.js:331](/Users/chengnan/Desktop/工作台/yunying/dsh/index.js:331) 的 `yunying_wechat_start` 只绑定任务和文章版本，没有初始化结构化预览状态。
- [dsh/index.js:356](/Users/chengnan/Desktop/工作台/yunying/dsh/index.js:356) 的 `yunying_wechat_preview` 接受完整 JSON 快照，模型可以一次传入整篇文章；后端没有验证快照是否只新增了一个阶段或内容块。
- [dsh/index.js:389](/Users/chengnan/Desktop/工作台/yunying/dsh/index.js:389) 的 `yunying_wechat_generate` 只接受完整 `article.json`，并在收到后直接进入正式排版。
- [dsh/index.js:439](/Users/chengnan/Desktop/工作台/yunying/dsh/index.js:439) 已订阅 `agent/assistant-stream`，但当前没有消费 `yunying_wechat_generate` 的 `tool-call-delta` 参数增量。已安装的 EasyWork DSH `StreamChunk` 定义包含 `tool-call-delta { id, name?, argumentsDelta }`，没有独立的 `tool-call-start` chunk。
- [dsh/article-stream.js:1](/Users/chengnan/Desktop/工作台/yunying/dsh/article-stream.js:1) 只有旧的文本字段提取器，不能产生与最终主题渲染器一致的结构化快照。
- [app/wechat.js:91](/Users/chengnan/Desktop/工作台/yunying/app/wechat.js:91) 以 800ms 间隔轮询预览状态，具备展示基础，但目前只有后端写入 `html` 后才会变化。
- [skills/create-wechat-article/scripts/preview_article.py:142](/Users/chengnan/Desktop/工作台/yunying/skills/create-wechat-article/scripts/preview_article.py:142) 已能从不完整文章快照渲染安全的完整 HTML，因此可以作为增量渲染器复用。

此前 session 日志没有任何 `yunying_wechat_*` 调用，说明必须增加运行时能力检测和可观察性，不能把插件是否加载当成前提假设。

## 设计原则

1. **增量优先，调用次数受控**：优先消费一次生成调用的参数增量；只有运行时不支持增量时才增加少量阶段调用。
2. **结构先于 HTML**：AI 产生的是结构化文章数据，工作台渲染 HTML；不直接拼接模型生成的 HTML。
3. **最后一次必须是替换，不是第一次可见**：正式排版只负责校验和最终替换，不能成为左侧首次展示。
4. **失败保留最后正确页面**：任何中间解析或渲染失败都保留上一版 HTML，并显示状态，不清空 iframe。
5. **可证明而非凭提示**：以事件计数、预览修订号和最终生成门槛证明中间确实发生过预览更新。

## 方案比较

### 方案 A：每个段落调用一次预览工具

模型分别调用 `yunying_wechat_preview` 提交每个段落或组件。

优点：状态最容易理解，增量边界清楚。

缺点：会增加大量模型工具往返，生成时间和 token 成本上升；模型仍可能漏调用，除非后端强制拒绝最终生成。

结论：作为 DSH 不支持参数增量时的兜底，不作为主路径。

### 方案 B：单次生成调用 + 消费 `tool-call-delta`

模型仍然只调用一次 `yunying_wechat_generate`，插件在 `agent/assistant-stream` 中累积 `argumentsDelta`，解析已经闭合的文章字段和内容块，按节点刷新预览。

优点：不增加模型往返；能在同一生成过程中展示标题、章节、组件和图片位置。

缺点：依赖 DSH 发送参数增量；需要处理跨 chunk 的转义 JSON、中文、引号和数组闭合；必须有无增量兜底。

结论：推荐主路径。

### 方案 C：修改 Skill，让模型输出 HTML token 流

让 Skill 要求模型直接逐 token 输出 HTML/CSS。

优点：表面上最接近“HTML 正在搭建”。

缺点：半截标签和 CSS 会频繁导致解析错误；绕过结构化组件校验；最终 HTML 与正式渲染器容易不一致；需要大幅修改 Skill。

结论：废弃，不采用。

## 推荐架构

采用 **方案 B 主路径 + 方案 A 的有界兜底**。

### 1. 任务状态

将 `liveByArticle` 中的状态扩展为：

```text
streamMode: pending | delta | checkpoint | unavailable
attemptId
toolCallId
deltaCount
previewRevision
acceptedBlockCount
acceptedStage
lastDeltaAt
lastPreviewAt
pendingArguments
lastGoodHtml
renderQueued
rendering
```

`generation-preview` 接口额外返回：

```text
revision
streamMode
stage
acceptedBlockCount
deltaCount
lastUpdatedAt
message
html
```

前端只在 `revision` 变化时更新 iframe，避免比较大段 HTML 字符串。

### 2. 增量能力检测

在 `yunying_wechat_start` 完成后，插件立即创建实时状态并监听当前 session 的助手流。

监听规则：

- 收到匹配任务的 `start` 事件，记录 `attemptId`。
- 收到 `tool-call-delta` 且 `name` 为 `yunying_wechat_generate` 时，记录 `toolCallId` 并创建解析器；后续以相同 `id` 的 `argumentsDelta` 继续解析。
- 收到该工具的第一条非空 `argumentsDelta`，进入 `delta`，递增 `deltaCount`。
- DSH 没有独立的 tool-call-start chunk，因此在最终 generate 工具执行时检查是否观察到 delta；没有增量或增量不足时拒绝本次最终排版，并引导模型走 checkpoint 兜底。
- 匹配不到任务、attempt 或 toolCallId 的事件全部丢弃，避免旧任务污染当前预览。

能力检测结果必须写入状态和 session 日志。没有 delta 时不能把最终一次 HTML 替换描述为“实时搭建”。

### 3. 增量解析与渲染

解析器不使用正则直接拼 HTML，而是维护跨 chunk 的参数缓冲区：

- 先解析外层工具参数中的 `article` 字段字符串；
- 使用括号、字符串转义和数组深度扫描，识别已经闭合的顶层字段、section、paragraph、component 和 figure；
- 只把已经完整闭合的结构块加入 canonical snapshot；
- 任何未闭合块留在缓冲区，不进入预览；
- 解析器必须支持中文、emoji、换行、转义引号和跨 delta 边界字符串。

渲染调度：

- 元数据完整时立即生成一次预览；
- 新章节、组件、图片引用闭合时优先刷新；
- 普通段落按 500～800ms 合并刷新，避免每个 token 启动 Python；
- 同一时刻只允许一个预览渲染任务；新快照到达时保留最新待渲染快照；
- 渲染失败保留 `lastGoodHtml`，只更新错误状态；
- 预览渲染继续调用 `preview_article.py`，正式生成继续调用 `build_article.py`。

### 4. 可见阶段

一次正常的中长文生成至少应产生以下预览修订：

1. 主题骨架或等待元数据页面；
2. 标题、摘要、主题色；
3. 开篇组件或目录；
4. 第一章；
5. 中间章节或正文视觉组件；
6. 最后一章、图片占位和结尾结构；
7. 正式 HTML 替换。

短文可以减少章节修订，但正式生成前必须至少存在骨架、元数据和一个正文块三类状态。

### 5. checkpoint 兜底

如果 DSH 不发送参数 delta，系统切换到 `checkpoint` 模式。系统提示只要求三个阶段调用，而不是每段调用：

1. `metadata`：标题、摘要、主题和开篇结构；
2. `body`：已经完成的正文中段和组件；
3. `final`：完整文章 JSON。

后端记录 checkpoint 数量和阶段名。`yunying_wechat_generate` 在没有达到最低 checkpoint 条件时拒绝进入 `formatting`，返回明确的下一阶段要求。

这样主路径不增加模型往返；只有旧版或不支持 delta 的 DSH 才增加最多两次预览调用。

### 6. 最终生成门槛

`yunying_wechat_generate` 在执行 `build_article.py` 前检查：

- 任务仍处于当前 session 和文章版本；
- 已检测到 `delta` 模式，且 `previewRevision >= 2`、至少一个正文块已接受；或处于 `checkpoint` 模式且完成 `metadata`、`body` 两个阶段；
- 完整 `article.json` 仍然经过原有字段校验；
- 最终构建失败时不替换左侧最后正确预览。

门槛只保证“中间确实有展示过”，不要求每个 token 都可见。

### 7. 前端表现

沿用 [app/wechat.js:91](/Users/chengnan/Desktop/工作台/yunying/app/wechat.js:91) 的轮询与 sandbox iframe，但增加：

- 阶段文案：`正在搭建主题骨架`、`正在生成第 1 章`、`正在整理图片位置`；
- 修订号驱动的刷新；
- 渲染中继续显示上一版，不闪白；
- `streamMode=unavailable` 时显示“当前运行时不支持细粒度流式，已切换阶段预览”；
- 复制全文按钮仍只在 `complete` 状态显示；
- 失败或中断时保留最后一版，并说明是否存在正式 HTML。

## Skill 边界

不修改原始 `create-wechat-article` 的研究、组件和正式交付规则。当前工作台 Skill 副本应继续与源 Skill 的已有文件保持一致，额外的 `preview_article.py` 作为工作台预览适配器保留。

工作台系统提示需要调整为：

- 主路径不主动要求模型为每个段落调用预览工具；
- 让 `yunying_wechat_generate` 保持一次完整生成调用；
- 由插件监听参数增量；
- 只有进入 checkpoint 兜底时，才要求三个阶段预览。

## 实施步骤

### 1. 重构实时状态与事件协议

修改 [dsh/index.js](/Users/chengnan/Desktop/工作台/yunying/dsh/index.js)：

- 扩展 live 状态、`generation-preview` 返回结构和任务生命周期；
- 统一处理 attempt、tool call、delta、终止和错误事件；
- 为旧任务和文章切换保留版本隔离；
- 增加能力检测和 checkpoint 状态。

### 2. 实现增量解析器

修改或替换 [dsh/article-stream.js](/Users/chengnan/Desktop/工作台/yunying/dsh/article-stream.js)：

- 从字段提取升级为跨 chunk 的结构化快照解析；
- 输出统一 canonical snapshot，不生成 HTML；
- 添加 malformed、跨边界转义和重复 delta 测试夹具。

### 3. 增加渲染调度和安全门槛

在 [dsh/index.js](/Users/chengnan/Desktop/工作台/yunying/dsh/index.js) 集成：

- 500～800ms 合并刷新；
- 单任务渲染队列和最后快照优先；
- 失败保留 last-good HTML；
- 最终生成前检查最小预览进度。

保留 [skills/create-wechat-article/scripts/preview_article.py](/Users/chengnan/Desktop/工作台/yunying/skills/create-wechat-article/scripts/preview_article.py) 的宽容字段过滤和安全 URL 规则。

### 4. 更新前端状态展示

修改 [app/wechat.js](/Users/chengnan/Desktop/工作台/yunying/app/wechat.js) 和 [app/wechat.css](/Users/chengnan/Desktop/工作台/yunying/app/wechat.css)：

- 使用修订号刷新 iframe；
- 显示阶段、增量模式和兜底状态；
- 保留上一版 HTML；
- 保持 sandbox、复制全文和完成态交互。

### 5. 调整 DSH 系统提示，不扩大原 Skill

修改 [dsh/index.js:435](/Users/chengnan/Desktop/工作台/yunying/dsh/index.js:435) 的工作台系统提示：

- 说明一次完整生成由宿主监听增量；
- 只在 checkpoint 模式要求三次阶段预览；
- 明确不得绕过 `yunying_wechat_start` 或直接宣称实时。

不修改源 Skill 的现有文案和正式生成脚本。

### 6. 增加验证与运行时诊断

扩展现有测试并增加 session 诊断：

- 记录 `streamMode`、`deltaCount`、`previewRevision`、`acceptedBlockCount` 和 render 时间；
- 诊断信息不记录完整文章正文，避免日志膨胀；
- 在插件加载后用最小模拟流确认事件格式；
- 在真实 DSH 新会话中确认工具和 delta 事件存在。

## 可测试验收标准

- [ ] 使用模拟 `tool-call-delta` 流时，最终工具结束前至少产生 3 次不同 `revision` 的 HTML 预览。
- [ ] 每次预览返回完整 `<!doctype html>` 文档；任何不完整 JSON、HTML 或 CSS 不会写入 iframe。
- [ ] 标题、摘要、章节、组件和图片占位按完成顺序出现，不能在第一版预览中凭空出现未收到的正文。
- [ ] 相同 delta 重放不会增加 `revision`，旧 attempt 的事件不会污染新任务。
- [ ] 跨 chunk 的中文、emoji、转义引号、换行和数组边界均能正确解析。
- [ ] 正常长文主路径只执行一次 `yunying_wechat_generate`，渲染合并不会产生额外模型调用。
- [ ] 没有任何 delta 时，系统将 `streamMode` 标记为 `unavailable`，并进入 checkpoint 兜底，不声称细粒度实时。
- [ ] checkpoint 模式在缺少 `metadata` 或 `body` 阶段时拒绝最终生成，并返回下一步要求。
- [ ] 预览渲染失败时左侧保留上一版有效 HTML；最终正式构建失败时不覆盖有效预览。
- [ ] `yunying_wechat_generate` 只有满足最小预览门槛后才进入 `formatting`。
- [ ] 真实 DSH session 日志能看到 `tool-call-delta`、多次 `generation-preview revision` 和最后的正式替换。
- [ ] 单次本地预览渲染耗时、渲染队列长度和额外模型调用可观测；主路径不因预览增加新的模型回合。

## 风险与缓解

| 风险 | 缓解 |
| --- | --- |
| DSH 版本不发送 `tool-call-delta` | 任务启动时检测；切换三阶段 checkpoint；日志明确标记 unavailable |
| 工具参数中的嵌套 JSON 跨 chunk 解析失败 | 使用状态化扫描器和固定夹具；只接受闭合结构；保留 last-good HTML |
| 预览渲染过于频繁拖慢本地 | 500～800ms 合并、单队列、最新快照优先、组件完成时优先刷新 |
| 模型一次传入完整文章 | 主路径增量监听；checkpoint 模式限制阶段；最终生成门槛拒绝无预览任务 |
| 插件未重启导致旧系统提示 | 记录插件版本、工具注册清单和 streamMode；安装后完全重启并创建新 session |
| 预览与最终 HTML 不一致 | 两者复用 `build_article.py` 的主题/组件渲染逻辑；预览只放宽未完成字段，不改变正式规则 |
| 图片提示词被误当成正文图片 | 预览只接受真实 HTTP(S) 图片；无真实地址只显示图号占位 |
| 中途失败清空左侧 | 使用 last-good HTML；错误只更新状态栏，不覆盖 iframe |

## 验证计划

### 单元验证

- 增量扫描器：完整字段、嵌套 `article` 字符串、跨 chunk 转义、中文和 emoji。
- 快照合并：去重、顺序、只追加、无效块忽略。
- 调度器：合并窗口、队列覆盖、渲染失败回退。
- 门槛：delta 模式、checkpoint 模式、跳过预览和任务切换。

### 集成验证

- 模拟 DSH assistant-stream 事件，确认在 `tool-call-end` 前 `generation-preview` 已多次返回新 revision。
- 模拟无 delta 的 DSH，确认进入 checkpoint 且不误报实时。
- 模拟最终 build 成功和失败，确认最终替换或保留最后预览。
- 模拟旧 attempt、文章切换和中断，确认不会污染新任务。

### DSH 端到端验证

创建新 session，确认系统工具清单包含 `yunying_wechat_start`、`yunying_wechat_generate`，并在支持增量的运行时记录 `tool-call-delta`。用三章短文章验证左侧至少出现骨架、元数据、第一章、组件/图片和最终 HTML 五个阶段。

### 性能验证

- 统计一次完整生成的模型调用数，主路径应与原流程相同；
- 统计 preview render 次数和 p95 本地渲染耗时；
- 验证高频 delta 下渲染队列不无限增长；
- 验证 800ms 轮询不会在相同 revision 重载 iframe。

## ADR

### Decision

采用“单次生成参数增量监听 + 本地结构化渲染 + 无增量时三阶段 checkpoint 兜底”的混合方案。

### Drivers

- 必须保证左侧在最终生成前出现多次有效搭建结果。
- 不能让每个段落都产生额外模型往返，避免明显增加生成时间。
- 必须复用正式主题组件和 `build_article.py`，避免实时预览与最终 HTML 分叉。

### Alternatives considered

- 每个段落调用一次预览：实时边界清晰，但模型往返过多，作为兜底。
- 直接流式 HTML/CSS：看似直观，但中间状态不可解析且破坏结构化校验，拒绝。
- 完全依赖 Skill 提示：无法证明模型真的调用，拒绝。

### Why chosen

单次生成参数增量能满足效率要求；能力检测和 checkpoint 兜底能处理 DSH 不提供增量的实际环境；统一结构化渲染能保证左侧和最终排版一致。

### Consequences

- 需要实现跨 chunk 的结构化解析器和渲染调度器。
- 需要在 DSH 真实运行时验证事件名称和参数增量格式。
- 不修改原始 Skill，但工作台插件拥有更严格的任务状态和最终生成门槛。
- 当运行时不支持增量时，用户会看到阶段预览而非细粒度段落流式，这是可观测且诚实的降级。

### Follow-ups

- 首先用模拟事件确认 `assistant-stream` 的真实 payload 结构。
- 安装最新插件并完全重启 DSH，创建新 session 做端到端验证。
- 若 DSH 永远不提供 `tool-call-delta`，评估是否把三阶段 checkpoint 固化为唯一模式。

## 执行顺序与停止条件

执行顺序应为：事件样本确认 → 增量解析器 → 状态与门槛 → 渲染调度 → 前端状态 → 测试和 DSH 端到端验证。

在以下条件满足前不能宣称“实时搭建已完成”：

- 模拟流测试在最终结束前产生多次预览 revision；
- 无 delta 降级路径可用且不会误报；
- 真实 DSH session 日志出现中间 delta 和多次预览更新；
- 正式生成仍通过原有测试和完整 Skill 校验。
