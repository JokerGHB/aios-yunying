# 腾讯会议同步与今日会议提醒设计计划

## 目标与范围

为 EasyWork 上安装的运营工作台增加腾讯会议能力：

1. 插入计划时可以填写会议链接或会议号，并在计划卡片上提供一键进入会议。
2. 通过 EasyWork 自带的腾讯会议连接器读取当前用户的腾讯会议，展示即将参加的会议。
3. 只要今天存在可识别时间的会议，用户打开工作台当天必须看到一次今日会议提醒；对每场未结束会议再提供 15 分钟、5 分钟和开始时提醒。
4. 连接器未登录、没有可用账号、网络失败或字段不完整时，日历仍能使用本地计划，且给出可恢复的状态提示。

本计划只覆盖设计和实施路径，不在本轮修改业务代码。现有工作区存在未提交改动，实施时必须保留这些改动。

## 当前实现与连接器事实

- 日历前端在 [app/calendar.js:11](/Users/chengnan/Desktop/工作台/yunying/app/calendar.js:11) 挂载，计划加载由 `api.getPlans()` 完成，当前刷新间隔为 3 秒（约 [app/calendar.js:35](/Users/chengnan/Desktop/工作台/yunying/app/calendar.js:35) 后半段）。
- 插入计划表单在 [app/calendar.js:17](/Users/chengnan/Desktop/工作台/yunying/app/calendar.js:17)，当前只有 `location` 字段，标签为“地点或会议链接”；AI 工具描述还单独暴露了 `meetingUrl`（[dsh/index.js:261](/Users/chengnan/Desktop/工作台/yunying/dsh/index.js:261)），字段需要统一并兼容历史数据。
- 本地日历 HTTP 路由在 [dsh/index.js:51](/Users/chengnan/Desktop/工作台/yunying/dsh/index.js:51) 和 [dsh/index.js:92](/Users/chengnan/Desktop/工作台/yunying/dsh/index.js:92)，数据落在插件配置根目录下的 `calendar.json`。
- 计划校验在 [dsh/calendar-data.js:16](/Users/chengnan/Desktop/工作台/yunying/dsh/calendar-data.js:16)，目前只校验日期、时间、类型和待办，不校验会议链接、会议号或外部会议 ID。
- 插件通过 `connection/tools/systemPrompt` 注入（[dsh/index.js:15](/Users/chengnan/Desktop/工作台/yunying/dsh/index.js:15)），HTTP 路由通过 `ctx.connection.fetch.register` 注册（[dsh/index.js:499](/Users/chengnan/Desktop/工作台/yunying/dsh/index.js:499)）。当前没有可直接调用的领域级腾讯会议 service，`ctx.tools.execute` 不能被日历 HTTP 请求假定为可用的执行上下文。
- EasyWork 的 `dsh-connectors` 提供同源 `/dsh-connectors/mcp` 代理，会代注入登录凭据。已验证的调用链为 `list_connections(service=tencent_meeting_mcp)`，再调用 `execute_action(actionId=tencent_meeting_mcp.get_user_meetings)`；会议号解析使用 `get_meeting_by_code`。返回字段包括 `subject/start_time/end_time/join_url/meeting_code/meeting_id/status`，单页最大 `page_size` 为 20。
- 日志中存在可用但不是默认连接的 Tencent Meeting Account，因此实现不得硬编码 `connectionName`，必须根据连接器返回的可用连接选择或提示用户选择。

## 总体设计

### 1. 数据模型：本地计划与外部会议分层

保留现有计划作为本地排期来源，在 `meeting` 计划上增加可选的外部会议字段：

```js
{
  type: 'meeting',
  title,
  date: 'YYYY-MM-DD',
  time: 'HH:MM',
  endTime: 'HH:MM',
  timeZone: 'Asia/Shanghai',
  location,                 // 旧数据和普通地点继续保留
  meetingUrl,               // 用户填写的 URL；兼容 location 中的旧链接
  meetingCode,              // 用户填写或从链接解析出的会议号
  meetingId,                // 腾讯会议返回的稳定 ID，可选
  joinUrl,                  // 连接器返回的官方入会链接
  source: 'local'|'tencent',
  externalUpdatedAt,
  syncStatus: 'linked'|'unlinked'|'error'
}
```

规则如下：

- `location` 不删除、不覆盖；读取时按 `meetingUrl -> joinUrl -> location` 顺序寻找可打开链接，按 `meetingCode` 或 URL 解析会议号。
- URL 必须使用 `http:` 或 `https:`，长度限制沿用现有输入上限；会议号只接受连接器定义的数字/短码格式，不能把任意文本当成会议号。
- 外部会议以 `meetingId` 为首选去重键，缺少 ID 时使用规范化 `joinUrl`，最后才使用“标题 + 开始时间”的弱匹配。同步结果不直接覆盖用户编辑的标题、备注和待办。
- 远程会议默认以“同步视图”展示，不自动写入 `calendar.json`，避免每次同步产生重复计划；用户点击“加入日历”后才创建带 `source: 'tencent'`、`meetingId` 的本地计划。已关联的计划只更新外部字段和同步时间。

### 2. 连接器 adapter 与调用边界

新增独立的 `app/tencent-meeting.js`（或同等命名模块）作为唯一领域 adapter，UI 只依赖以下接口，不直接拼接 MCP 请求：

```js
getConnections(): Promise<{ status, connections, selectedConnection }>
listMeetings({ from, to, pageToken }): Promise<{ meetings, nextPageToken }>
getMeetingByCode(code): Promise<Meeting | null>
normalizeMeeting(raw): Meeting
```

adapter 的 transport 按以下优先级实现：

1. 若 EasyWork 后续注入领域级 Tencent Meeting service，优先调用该 service。
2. 当前版本通过浏览器同源请求 `/dsh-connectors/mcp`，封装 `list_connections`、`execute_action(get_user_meetings)` 和 `execute_action(get_meeting_by_code)` 的 MCP 协议。MCP 细节只允许出现在 adapter，不能泄漏到日历渲染代码。

连接策略：

- 先查询 `service=tencent_meeting_mcp` 的连接列表。
- 无连接时返回 `not_connected`，不重试刷屏；有多个连接时使用上次成功连接 ID，否则在状态条提供账号选择。
- 查询会议按 `Asia/Shanghai` 生成当天起止时间，并额外请求未来 7 天以支持“即将参加”；处理分页直到 `nextPageToken` 为空，单次请求遵守 `page_size <= 20`。
- 将 `start_time/end_time` 统一转换为带时区的毫秒时间戳；保留 `join_url`、`meeting_code`、`meeting_id`、`status` 原值供一键进入和去重使用。

### 3. 同步与页面状态

在 `mountCalendar` 中加入独立的会议同步状态机，不改变现有本地计划轮询：

- `idle -> loading -> ready`：页面首次加载后立即查询，随后每 5 分钟刷新一次；手动“刷新会议”可立即触发。
- `loading -> error`：保留上次成功会议结果，显示“上次同步时间”和重试按钮；本地日历不受影响。
- 每次同步按 `meetingId/joinUrl/title+start` 去重，并将远程会议与本地 `meeting` 计划合并成按开始时间排序的“今天会议”和“即将开始”列表。
- 今日范围以 `Asia/Shanghai` 的本地日历日计算，包含今日已经开始但尚未结束的会议；跨午夜会议只在开始日期的今日摘要出现一次，结束日期不重复提醒。
- 会议卡片显示主题、开始/结束时间、账号来源、状态、会议号（若有）和“进入会议”按钮；`join_url` 缺失时降级为“复制会议号”，无链接也无会议号时禁用进入操作并显示原因。

### 4. 一键进入与输入体验

调整 [app/calendar.js:17](/Users/chengnan/Desktop/工作台/yunying/app/calendar.js:17) 的会议表单：

- `meeting` 类型显示“会议链接”和“会议号”两个可选字段；其他类型保持简洁，可继续使用 `location`。
- 保存时将链接标准化、从腾讯会议 URL 尝试解析会议号；用户只填会议号时调用 `getMeetingByCode` 补全官方 `joinUrl`，查询失败仍允许保存为未关联计划。
- 会议卡片上的“进入会议”使用连接器返回的官方 `join_url`，通过 `window.open(url, '_blank', 'noopener')` 打开；不自行拼接腾讯会议 URL，不把会议号拼成可疑地址。
- 如果浏览器阻止新窗口，显示可复制链接的对话框；复制失败也必须把完整 URL 可见地展示给用户。

### 5. 今日提醒与重复去重

提醒服务放在 `app/meeting-reminders.js`（纯时间计算）和日历挂载层（UI 展示）中，使用注入的 `now()` 便于测试：

- 首次打开工作台：只要今天存在至少一场会议（包括开始时间未填写的本地会议），立即显示“今日有 N 场会议”的摘要弹窗。远程同步会议排除已取消/已结束项；本地计划只按日期判断，不因为时间缺失而漏提醒。弹窗列出全部会议并把无时间会议标记为“时间未设置”；这是“今天有会议就要提醒”的硬规则。
- 单场提醒：开始前 15 分钟、5 分钟、到点各触发一次；已开始或已结束的会议不再触发对应的未来提醒。
- 操作：`进入会议`、`稍后提醒`（默认延后 10 分钟，仅对当前提醒有效）、`今天不再提醒`（只抑制今日该会议的后续弹窗，不影响进入会议）。
- 去重键为 `localDate + meetingIdentity + reminderKind`，状态存入插件根目录的 `meeting-reminder-state.json`，保留最近 30 天并在跨日时清理；同一会议从远程同步和本地关联计划出现时只提醒一次。
- 页面处于后台时继续使用 `setTimeout`/轮询；系统级通知只在宿主显式提供通知桥接且用户授权后启用，MVP 以工作台内弹窗为保证能力。
- 没有开始时间的会议仍触发首次打开的今日摘要并出现在“今天会议”列表，但不触发 15/5 分钟和到点提醒；弹窗中明确标记“时间未设置”。

### 6. 后端路由与持久化

在 [dsh/index.js:92](/Users/chengnan/Desktop/工作台/yunying/dsh/index.js:92) 的路由结构中新增最小的本地配置/提醒状态读写能力，或由前端 adapter 通过现有连接器代理完成远程查询：

- 新增 `meeting-reminder-state` GET/POST 路由，仅存储提醒去重、稍后提醒和“今日不再提醒”状态，不存储连接器凭据。
- 若宿主允许插件后端发起同源内部请求，增加 `tencent-meetings` 只读路由作为稳定代理；若不能保证该上下文，保留浏览器 adapter 方案，不在日历 HTTP handler 中调用 `ctx.tools.execute`。
- 对路由输入做日期、时间范围和页面令牌校验；错误返回稳定的 `code`（如 `not_connected`、`connector_unavailable`、`invalid_response`），UI 根据 code 展示可操作提示。

## 可测试验收标准

1. **字段兼容**：旧计划只含 `location` 时仍能正常展示；新建/更新会议可保存 `meetingUrl`、`meetingCode`、`meetingId`，普通计划接口行为不变。
2. **链接校验**：`http/https` URL 可保存，其他协议、超长值和明显非法会议号被拒绝；只填会议号时允许保存并标记未关联。
3. **连接状态**：无 Tencent Meeting Account、多个账号、代理超时、MCP 非法响应分别得到稳定状态和重试入口，不影响本地计划读写。
4. **同步结果**：给定分页 fixture（每页最多 20 条）能完整拉取未来 7 天会议，按 `meeting_id` 去重，并正确解析 `start_time/end_time/join_url/meeting_code/status`。
5. **今日范围**：在 `Asia/Shanghai` 跨日边界测试中，只展示当天会议和今日仍在进行的会议；取消/已结束会议不进入未来提醒队列。
6. **一键进入**：有 `join_url` 时点击只打开该官方 URL；无 URL 但有会议号时提供复制；两者都没有时按钮禁用并说明原因。
7. **硬提醒**：首次打开且今天有 1 场或多场会议时（包括没有开始时间的本地会议）必出现今日摘要弹窗；今天没有会议时不出现该摘要。
8. **时间提醒**：同一会议在 15 分钟、5 分钟、到点各最多弹一次；“稍后提醒”按 10 分钟重新排程；“今天不再提醒”抑制当日后续弹窗；刷新页面不重复弹已确认提醒。
9. **重复会议**：同一腾讯会议同时存在远程记录和本地关联计划时只出现一张卡、只触发一组提醒；用户手动创建的同名不同时间会议不能被错误合并。
10. **回归**：现有日历新增、编辑、删除、版本冲突、待办和页面卸载测试全部通过。

## 实施步骤

1. **建立模型与校验边界**
   - 修改 [dsh/calendar-data.js](/Users/chengnan/Desktop/工作台/yunying/dsh/calendar-data.js) 增加会议字段归一化、URL/会议号校验、时区和外部字段白名单；保留未知字段透传的兼容策略，但禁止把连接器原始响应直接写入计划。
   - 在 [dsh/index.js](/Users/chengnan/Desktop/工作台/yunying/dsh/index.js) 的计划创建、更新、候选确认和 AI 工具描述中统一 `meetingUrl/meetingCode/meetingId/joinUrl` 语义，并保留从 `location` 读取旧链接的兼容转换。
   - 添加纯函数测试覆盖非法输入、旧数据和规范化结果。

2. **实现腾讯会议 adapter 与同步状态**
   - 新增 `app/tencent-meeting.js`，实现连接发现、MCP transport 封装、响应归一化、分页和去重；用依赖注入的 fake transport 覆盖多账号、未登录、超时和非法响应。
   - 新增必要的插件路由/状态文件（计划中的 `tencent-meetings`、`meeting-reminder-state`），只读远程会议，绝不持久化凭据；如果宿主不支持后端内部调用，adapter 使用同源 `/dsh-connectors/mcp` fallback。
   - 保持现有 `plans` 路由和版本控制行为，避免把同步写操作混入本地计划写入队列。

3. **接入日历 UI 和一键进入**
   - 修改 [app/calendar.js](/Users/chengnan/Desktop/工作台/yunying/app/calendar.js) 的会议表单、会议卡片和侧栏，加入连接状态、刷新、同步会议列表、加入日历、复制和进入会议动作。
   - 新增/调整 [app/calendar.css](/Users/chengnan/Desktop/工作台/yunying/app/calendar.css) 及主题样式，保证弹窗、错误状态、禁用按钮和窄屏布局不遮挡已有日历。
   - 将远程会议与本地计划合并渲染，但不改变其他五类计划的显示和待办操作。

4. **实现提醒调度**
   - 新增 `app/meeting-reminders.js`，实现 Asia/Shanghai 日期计算、首次打开摘要、15/5/0 分钟触发、稍后提醒、今日静音和去重状态读写。
   - 在 `mountCalendar` 生命周期中启动和清理调度器，页面卸载后清理所有 timer；处理浏览器休眠后重新计算，不依赖单个长计时器的精确触发。
   - 明确系统通知桥接为可选增强；MVP 验收只依赖工作台内弹窗。

5. **补齐测试与验证**
   - 增加 `test/tencent-meeting.test.js`、`test/meeting-reminders.test.js` 和需要的路由集成 fixture；复用现有 [test/calendar-lifecycle.test.js](/Users/chengnan/Desktop/工作台/yunying/test/calendar-lifecycle.test.js) 的卸载检查模式。
   - 运行 `npm test`、`npm run verify`，再用浏览器/宿主 smoke test 验证首次打开今日提醒、连接器错误、加入日历和官方链接打开。
   - 检查 dirty worktree，确保只包含本功能文件和测试，不覆盖用户已有日历改动。

## 风险与缓解

| 风险 | 缓解 |
| --- | --- |
| 连接器账号不是默认连接，硬编码会导致“无会议” | 每次发现 `service=tencent_meeting_mcp` 连接；记忆上次成功连接 ID，失效后重新选择 |
| MCP 协议或字段变更 | 所有协议细节集中在 adapter；对字段做 schema/必填校验，返回 `invalid_response` 而不是渲染异常 |
| iframe/工作台休眠导致定时器延迟 | 每次获得焦点、页面恢复和轮询时重新计算所有触发点；以首次打开摘要保证“今天有会议就提醒” |
| 本地和远程会议重复 | `meetingId -> joinUrl -> title+start` 三级去重，并保留用户手动确认的关联关系 |
| 用户误打开非官方地址 | 只打开连接器提供的 `join_url` 或通过用户明确输入的合法 http(s) URL，不拼接会议 URL |
| 未登录或网络失败影响日历 | 同步是旁路能力；显示上次成功结果和重试入口，本地 CRUD 独立可用 |
| 提醒状态污染或跨日重复 | 状态键包含本地日期，保留 30 天并在跨日清理；所有提醒动作幂等 |
| 现有未提交改动被覆盖 | 实施前后检查 `git diff`，只对计划列出的文件做小范围 patch，不使用 reset/checkout |

## 验证步骤

1. 运行 `npm test`，确认现有日历生命周期、分类和路由测试以及新增单元测试通过。
2. 运行 `npm run verify`，确认插件打包/静态校验通过。
3. 使用 fake connector fixture 验证：无连接、单连接、多连接、分页、重复记录、取消会议和缺失 `join_url`。
4. 在固定时钟下验证 `Asia/Shanghai` 的 23:59/00:00、会议开始前 15/5 分钟、到点、稍后 10 分钟和“今天不再提醒”。
5. 在真实 EasyWork 环境进行一次只读连接器 smoke test：列出连接、查询会议、打开官方 `join_url`；不写入或删除腾讯会议数据。
6. 手动打开工作台检查：今日摘要弹窗、会议列表排序、连接失败提示、窄屏弹窗、页面卸载后无重复计时器。

## 交付边界

首版交付工作台内提醒和一键进入。系统级通知、自动创建/修改腾讯会议、跨用户共享连接和后台常驻提醒需要 EasyWork 后续提供通知桥接或领域级连接器 service，再单独立项。
