# 发布管理与数据看板 — 设计规格

> 状态：待评审  
> 日期：2026-12-01  
> 范围：工作台「发布管理」「数据看板」一期完整可用；不动 `teacher/`；打包与运行时与参考项目完全隔离  
> 前置讨论：对照 `teacher/creatorhub`、`teacher/gzh-analytics` 的能力评估与产品问卷定稿

---

## 1. 背景与目标

### 1.1 现状

内容运营工作台（`dsh-yunying-workbench`）已具备：

- 运营日历、会议提醒
- 公众号文章编辑 / 预览 / 导出（`create-wechat-article`）
- 视频流水线：热点选题、脚本与分镜回填（`script-writing-studio`）

仍为演示（`app/demo.html` iframe）的模块：

- **发布管理**：五平台表单、任务队列、账号切换（内存假数据）
- **数据看板**：数据 / 监控 / 账号三 Tab（内存假数据）

视频成片生成仍为演示；发布与看板与流水线、后端 API 均无真实桥接。

### 1.2 一期目标

用户**只安装本工作台插件**即可使用发布与看板相关能力，无需再装其它插件或手动克隆参考仓库。

一期交付可验收的闭环：

1. 至少 **2 个短视频平台**走通：登录 → 本地上传发布 → 队列状态可追踪  
2. 其余已承诺平台（见范围）按同一引擎可发布，验收可抽测  
3. **公众号数据看板**：配置 AppID/AppSecret 与 IP 白名单后，能拉取并展示昨日及近窗数据  
4. **本账号**作品列表与粉丝/互动趋势可见  
5. 发布成功后能关联到本账号作品维度，供看板查看

### 1.3 明确非目标（一期不做）

- 自动评论、私信机器人、批量关注/取关
- 代理池管理 UI、Fingerprint 浏览器全家桶（引擎侧可保留最小隔离能力，产品不暴露）
- 竞品关键词批量采集、大规模第三方主页盯梢
- 公众号一键群发到微信后台（继续用现有文章编辑 + 导出）
- AI 真成片生成链路（仍可用演示；发布以本地上传成片为主）
- B 站真发布 / 真拉数（演示入口隐藏或标注未接入）
- 任何对 `teacher/` 目录的运行时引用、打包纳入或源码修改

---

## 2. 已锁定决策

| # | 议题 | 选择 |
|---|---|---|
| 1 | 能力边界 | 对齐演示页可见能力 + 发布侧最小风控排队/冷却；不做自动互动矩阵 |
| 2 | 短视频引擎落地 | 仓库内自有目录裁剪/迁入参考实现，作为本机 sidecar；**不**引用 `teacher/` |
| 3 | 系统依赖 | 尽量自带运行时；优先系统 Chrome；首次使用可有「准备运行时」等待 |
| 4 | 平台 | 抖音、视频号、小红书、快手；B 站不接入 |
| 5 | 公众号 | 现有编辑保留；看板接官方 datacube；不做群发 |
| 6 | 监控 | 轻量：盯**本账号**已发作品与简单异常（如久无播放）；不做竞品采集中心 |
| 7 | 进程 | 工作台自动拉起内置本地服务，用户无感；不另装插件 |
| 8 | 登录 | 系统浏览器/独立窗口扫码；账号状态回写工作台 |
| 9 | 与视频流水线 | 本地上传成片 + 可从流水线带入文案/话题；AI 成片后置 |
| 10 | 数据落盘 | 引擎可用 SQLite/profiles/media，但必须在 DSH `yunying/` 下；对外经工作台 API |
| 11 | 公众号资质 | 设置页写清门槛；未就绪空态/可切演示说明 |
| 12 | 合规默认 | 本人账号、本机助手；保守频率；结果不确定不盲重试 |
| 13 | 系统 | **Windows + macOS 一期均需可用**（允许注明平台差异，但主路径双端可测） |
| 14 | 隔离 | 打包与运行不含 `teacher/`；允许开发期对照后迁入自有目录并附许可证 |
| 15 | 验收 | 主路径真通优先，而非演示每个按钮像素级全真 |

---

## 3. 方案对比与推荐

### 方案 A — 工作台编排 + 内置双引擎 sidecar（推荐）

```text
DSH Desktop
└─ dsh-yunying-workbench（Cordis 插件，Node）
   ├─ UI：发布管理 / 数据看板（正式模块，告别纯演示壳）
   ├─ API：/api/dsh-yunying-workbench/publish|dashboard|accounts|…
   ├─ Runtime Manager：检测/安装/拉起/健康检查/停止子进程
   ├─ services/shortvideo-engine/   ← 迁入裁剪后的短视频执行器（Python）
   └─ services/gzh-analytics/      ← 迁入裁剪后的公众号拉数服务（Node）
```

- **优点**：与参考能力对齐快；工作台保持 Node 插件形态；`teacher/` 可继续只读存在于开发机且永不入包  
- **缺点**：包体变大；需处理 Win/Mac 运行时引导；双进程运维  
- **适用**：一期要真发布多平台 + 公众号官方数据

### 方案 B — 全量 Node 重写短视频自动化

- **优点**：单一运行时  
- **缺点**：一期重写登录/发布/风控，风险与工期不可控  
- **结论**：不采用

### 方案 C — 仅官方 Open API

- **优点**：合规清晰  
- **缺点**：四平台「创作者后台式发布」覆盖不足，无法兑现演示中的扫码发布体验  
- **结论**：不采用（公众号拉数仍走官方 API，属方案 A 的一部分）

**选定：方案 A。**

---

## 4. 隔离与打包铁律

### 4.1 `teacher/` 边界

| 允许 | 禁止 |
|---|---|
| 开发时阅读、对照行为与数据结构 | `import` / `require` / 相对路径引用 `teacher/**` |
| 将所需子集**复制**到 `services/**` 后修改副本 | 修改 `teacher/` 内任何文件 |
| 在副本中保留上游 LICENSE/NOTICE | `package.json` 的 `files` 或 pack 内容包含 `teacher/` |
| 文档注明「参考实现来源」 | 安装后工作台去读开发者机器上的 `teacher/` |

### 4.2 建议目录（均在仓库内、非 teacher）

```text
yunying/
├─ dsh/                          # 现有插件服务端（扩展 API + Runtime Manager）
├─ app/                          # 现有前端（发布/看板从 demo 迁出或实装）
├─ services/
│  ├─ shortvideo-engine/         # 短视频执行器（自 teacher/creatorhub 裁剪迁入）
│  │  ├─ LICENSE*
│  │  ├─ app/ …
│  │  └─ requirements.txt / 启动脚本
│  └─ gzh-analytics/             # 公众号分析（自 teacher/gzh-analytics/assets 迁入）
│     ├─ LICENSE*
│     ├─ server.js / lib/ / public/
│     └─ …
├─ docs/superpowers/specs/       # 本规格
└─ teacher/                      # 仅本地参考；.npmignore / files 排除
```

### 4.3 打包

- `package.json` → `files`：显式包含 `services/**` 中运行所需文件；**不**包含 `teacher`  
- `.npmignore`：增加 `teacher/`（双保险）  
- 验证：`npm pack --dry-run` 列表不得出现 `teacher/`  
- 运行时路径：仅相对于插件安装目录与 `config.root`（`dshHomePath('yunying')`），禁止解析到源码树 `teacher`

### 4.4 许可证

迁入前确认上游许可证允许再分发；在 `services/*/LICENSE` 与工作台 README/第三方声明中保留归属。若某上游条款与商业分发冲突，该子系统改为受限重写并下调平台范围——须在实现前再开评审（当前假设可合规迁入裁剪副本）。

---

## 5. 总体架构

### 5.1 逻辑视图

```text
┌─────────────────────────────────────────────────────────────┐
│ 工作台 UI（app）                                              │
│  发布管理 │ 数据看板 │（可选）设置·运行时状态                   │
└────────────┬───────────────────────────┬────────────────────┘
             │ fetch PREFIX/*            │
┌────────────▼───────────────────────────▼────────────────────┐
│ dsh/index.js（唯一对外 API 面）                                │
│  · 业务 CRUD / 聚合读模型                                      │
│  · Runtime Manager（spawn、health、日志、首次 bootstrap）      │
│  · 适配器：ShortvideoAdapter / GzhAnalyticsAdapter             │
└────────────┬───────────────────────────┬────────────────────┘
             │ 本机 HTTP 127.0.0.1       │
   ┌─────────▼─────────┐       ┌─────────▼─────────┐
   │ shortvideo-engine │       │ gzh-analytics     │
   │ (Python/FastAPI)  │       │ (Node, 零依赖)    │
   │ 登录/发布/本账号   │       │ datacube 拉数     │
   │ 作品同步/轻监控    │       │ 矩阵/周报 API     │
   └─────────┬─────────┘       └─────────┬─────────┘
             │                           │
             ▼                           ▼
   yunying/runtime/shortvideo/   yunying/analytics/gzh/
   (db, profiles, media, logs)   (config, store, tokens)
```

### 5.2 设计原则

1. **单一门面**：浏览器只打工作台 `PREFIX`；不直连引擎端口（避免 CORS/端口漂移/安全面扩大）。  
2. **引擎可替换**：Adapter 隔离 URL、鉴权与 DTO 映射；UI 不绑定上游字段名。  
3. **数据归属工作台**：一切持久化在 `config.root`（`yunying/`）下。  
4. **失败可解释**：引擎未就绪、登录失效、风控冷却、公众号白名单错误，均映射为工作台可读错误码与中文提示。  
5. **保守写操作**：共享写间隔、活跃时段、不确定结果 → `uncertain`，禁止自动连点重试。

---

## 6. 子系统设计

### 6.1 Runtime Manager（工作台内）

**职责**

- 首次进入发布/短视频看板/账号相关页时：检测引擎是否可用  
- 若不存在 venv/依赖：执行一次性 bootstrap（创建虚拟环境、安装 `requirements`、安装 Chromium 后备组件等）  
- `spawn` 短视频引擎与公众号分析进程，绑定 **127.0.0.1 随机或固定端口**（建议固定偏移并写入 `yunying/runtime/ports.json`，避免冲突时自增）  
- 周期性 health check；崩溃自动重启（带退避）；DSH/插件卸载或停用时尽量 SIGTERM 子进程  
- 向 UI 暴露：`GET /runtime/status`（两引擎状态、版本、最近错误、bootstrap 进度）

**Win / Mac**

| 项 | Windows | macOS |
|---|---|---|
| Python | 优先嵌入式/便携 Python 随 `services/shortvideo-engine/runtime` 分发；否则引导安装官方 Python 3.10+ | 同左；注意 Gatekeeper/公证若分发二进制 |
| 浏览器 | 优先系统 Chrome；缺失时引擎文档约定的 Chromium 后备 | 同左；首次辅助功能/屏幕权限按系统对话框由用户授权 |
| 路径 | 全英文或正确 quote；避免用户目录空格问题 | 同左 |
| 进程 | `python -m uvicorn …` 或引擎自带 start 脚本，cwd=服务目录，env 注入数据根 | 同左 |

**「安装即用」含义**

- 用户不需要 npm 再装其它 DSH 插件  
- 允许**第一次**使用发布功能时自动下载/解压依赖（需联网），UI 显示进度，而不是要求用户自己 git clone  
- 若系统缺少 Chrome：设置页给出安装链接与检测按钮（这是 OS 级依赖，不是「另装插件」）

### 6.2 Shortvideo Adapter + 引擎裁剪范围

**从 CreatorHub 迁入时保留**

- 账号：扫码 / 创作者登录、登录态检测、资料刷新  
- 发布：`PublishTask` 语义、上传、定时、可见性/保存权限（按平台）、队列  
- 本账号：作品同步、日快照（粉丝/作品/互动合计）  
- 轻监控：作品健康（久无播放、违规/下架状态）→ 通知可选后置，至少写入事件供看板展示  
- 最小风控：同账号写间隔、小时/日额度、活跃时段、冷却、`uncertain` 不盲重试  
- 任务队列查询 API

**明确裁掉或默认关闭（减少包体与攻击面）**

- 关键词批量采集、分享下载中心（可后置）  
- 自动评论规则、私信自动回复、账号动作批量任务  
- 代理池 UI、Fingerprint 内核扫描（若底层硬依赖隔离，仅保留「每账号独立 Profile」，不暴露高级指纹编辑）  
- 群聊/直播线索等与工作台无关模块

**工作台 API（建议前缀均在现有 `PREFIX` 下）**

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/runtime/status` | 双引擎与 bootstrap |
| GET/POST | `/publish/accounts` | 列表；发起登录（返回 poll 句柄） |
| GET | `/publish/accounts/:id/status` | 登录/风控状态 |
| POST | `/publish/upload` | 素材上传到工作台数据目录，再转引擎路径 |
| GET/POST | `/publish/tasks` | 列表 / 创建 |
| PATCH | `/publish/tasks/:id` | 改文案/定时/取消 |
| POST | `/publish/tasks/:id/run` | 尽快执行（仍受风控） |
| GET | `/publish/queue` | 聚合队列视图 |
| GET | `/dashboard/shortvideo/overview` | KPI + 近 7/30 日趋势 |
| GET | `/dashboard/shortvideo/works` | 本账号作品 |
| POST | `/dashboard/shortvideo/sync` | 触发同步 |
| GET | `/dashboard/shortvideo/health` | 轻监控异常列表 |

DTO 由 Adapter 映射为工作台稳定 schema，避免 UI 绑死上游字段。

### 6.3 Gzh Analytics Adapter + 服务裁剪

**迁入**：`teacher/gzh-analytics` 中 `assets/gzh-analytics/` 模板（零依赖 Node），放入 `services/gzh-analytics/`。

**保留**：多账号、sync job、overview/users/articles/messages/matrix/report、演示 seed、本机 JSON store。

**工作台集成方式**

- Runtime Manager 拉起 `node server.js`，`PORT` 与 `DATA_DIR` 指向 `yunying/analytics/gzh/`  
- 工作台 API 代理：

| 方法 | 路径 | 说明 |
|---|---|---|
| GET/POST | `/dashboard/gzh/accounts` | 账号与密钥配置（密钥勿进日志/AI 上下文） |
| POST | `/dashboard/gzh/test` | 测连 |
| POST | `/dashboard/gzh/sync` | 拉数 |
| GET | `/dashboard/gzh/overview` 等 | 聚合页数据 |
| GET | `/dashboard/gzh/report.md` | 周报导出 |
| GET | `/dashboard/gzh/egress-ip` | 白名单指引 |

**UI**：数据看板增加「公众号」维度（与短视频平台并列或二级切换），设置页内嵌资质说明（认证号、IP 白名单、T+1、新图文接口起始日）。

### 6.4 前端模块落地

**离开「纯演示」**

- `publish` / `dash` 不再只靠 `demo.html` 内存态；改为与日历/公众号同级的正式页（可继续复用现有视觉，但数据走 API）  
- B 站：从平台切换中移除或 `disabled + 未接入`  
- 队列统计：「执行中 / 风控延后」必须能对应真实状态（`publishing` / blocked+pending）  
- 监控 Tab：改为「本账号作品健康 / 异常」列表，文案与创作者竞品监控区分，避免名不副实  

**与视频流水线**

- 「加入发布队列」可接收：`mediaPath`（用户上传）、`title`/`body`/`topics`（来自 `video-task` 回填）  
- 无成片时禁用一键发布并提示上传  

**AI 助手入口**：一期可继续弱化（toast/说明）；不把密钥与 Cookie 送进模型上下文。

---

## 7. 数据模型（工作台侧）

### 7.1 目录布局（均在 `config.root`）

```text
yunying/
├─ calendar.json              # 已有
├─ articles.json              # 已有
├─ video-task.json            # 已有
├─ publish/
│  ├─ tasks-index.json        # 可选：工作台侧任务镜像/关联（引擎 id ↔ 流水线）
│  └─ uploads/                # 用户上传成片与封面
├─ analytics/
│  └─ gzh/                    # gzh-analytics 的 data/config
└─ runtime/
   ├─ ports.json
   ├─ shortvideo/             # db、profiles、media、logs（引擎数据根）
   └─ bootstrap-state.json
```

### 7.2 核心关联

工作台需要的最小关联记录（建议 `publish/tasks-index.json` 或 SQLite 一张表，二选一；优先 JSON 若量小）：

```text
WorkbenchPublishRef {
  id                // 工作台侧 UUID
  engineTaskId      // 短视频引擎任务 id
  platform          // douyin | xhs | kuaishou | shipinhao
  accountId
  videoTaskId?      // 可选，来自视频流水线
  localMediaPaths[]
  title, topics, body
  status            // 与引擎同步的投影
  resultUrl?
  engineItemId?     // 发布成功后的平台作品 id（若能取到）
  createdAt, updatedAt
}
```

看板「按我发过的内容看效果」：优先 `engineItemId` / `resultUrl` 对齐 `AccountWork`；对不齐时仍展示本账号同步列表。

### 7.3 状态机（发布）

```text
draft → pending → publishing → done
                      ↓
                 uncertain（需人工确认平台是否成功，禁止自动重试）
                      ↓
                   failed
任意未完成态 ← 风控/额度/时段 → 保持 pending + blockedReason
登录失效 → 保留任务，提示重新登录
canceled ← 用户取消
```

与演示页文案映射：

- 等待 ≈ `pending`（含被风控挡住）  
- 执行中 ≈ `publishing`  
- 风控延后 ≈ `pending` + `blockedReason`  
- 失败 ≈ `failed` / 长时间 `uncertain` 需用户处理  

---

## 8. 关键用户流程

### 8.1 首次发布

1. 用户打开「发布管理」  
2. Runtime Manager：若未 bootstrap → 进度条「正在准备发布运行时」  
3. 添加账号 → 弹出系统浏览器扫码/创作者登录 → poll 至成功  
4. 上传视频或选择已上传文件，填写标题/正文/话题（可从视频任务带入）  
5. 加入队列 → 状态可见 → 成功后可跳转看板作品  

### 8.2 公众号看板

1. 打开数据看板 → 公众号  
2. 设置：查出口 IP → 指引去公众号后台加白名单 → 填 AppID/Secret（仅本机）  
3. 测试连接 → 同步近 7 天 → 总览/文章/涨粉/周报  
4. 未认证或未配置：空态说明，不静默失败  

### 8.3 本账号数据

1. 短视频看板「数据/账号」→ 选择平台账号  
2. 同步作品与快照  
3. 「监控/健康」看久无播放或状态异常条目  

---

## 9. 安全与合规

- 引擎只监听 `127.0.0.1`  
- AppSecret、Cookie、Profile 仅存 `yunying/`；不进 git、不进 AI tool 参数、不进客户端日志全文  
- 默认保守风控参数；设置中可看不可盲目「解除全部限制」而无文案警告  
- 产品文案定位：**本人账号的本机创作者助手**  
- 打包产物扫描：禁止误含 `teacher/`、`.venv` 缓存、真实 `config.json` 密钥  

---

## 10. 错误码与体验（节选）

| 码 | 含义 | 用户提示方向 |
|---|---|---|
| `RUNTIME_BOOTSTRAP` | 依赖准备中 | 进度与预计等待 |
| `RUNTIME_DOWN` | 引擎起不来 | 查看日志/重试准备/系统要求 |
| `BROWSER_MISSING` | 无 Chrome | 打开下载页说明 |
| `LOGIN_REQUIRED` | 登录态失效 | 去重新登录 |
| `RISK_COOLDOWN` | 风控冷却 | 展示恢复时间 |
| `PUBLISH_UNCERTAIN` | 结果未知 | 去平台核对，勿重复连发 |
| `GZH_NOT_VERIFIED` | 未认证 | 说明官方接口限制 |
| `GZH_IP_NOT_ALLOWED` | 40164 | 白名单与等待生效 |
| `GZH_DATA_TPLUS1` | 今日无数据 | 说明次日 8 点后 |

---

## 11. 测试与验收

### 11.1 自动化（仓库内）

- `npm pack --dry-run`：无 `teacher/`  
- Adapter 契约单测：mock 引擎 HTTP，断言 DTO  
- Runtime Manager：端口文件写入、重复启动幂等（可用假进程）  
- 公众号 fetcher：对固定 fixture 的分桶/限速逻辑单测（随迁入服务）  

### 11.2 手工主路径（Win + Mac 各至少一条）

1. 干净安装工作台 tgz → 打开发布页 → bootstrap 成功  
2. 一平台登录成功  
3. 上传小视频发布到队列 → 出现终态 `done` 或可理解的 `uncertain`/`failed`  
4. 第二平台抽测登录 + 创建任务  
5. 本账号同步后看板有作品或明确空态  
6. 公众号：演示模式可开；真实账号在白名单具备时同步成功  
7. 退出 DSH 后子进程退出或再次打开可恢复（定义一种并测）  

### 11.3 验收标准（对应决策 15）

**通过**：上述主路径在 Win、Mac 均可完成；四平台中至少两平台真发布闭环；公众号在资质满足时数据可见。  

**不要求**：B 站、AI 成片、自动评论、每个演示次要按钮全真。

---

## 12. 风险与缓解

| 风险 | 缓解 |
|---|---|
| 平台改版导致发布选择器失效 | `uncertain` + 版本化引擎；失败可观测；避免盲重试 |
| 包体过大 | 裁剪 CreatorHub；嵌入式 Python 按需下载而非全部打进 tgz（若采用「首跑下载」，需在 README 写明） |
| Mac 权限/Chrome 差异 | 文档 + 设置页检测；CDP 失败时明确错误 |
| 家庭宽带 IP 变动导致公众号 40164 | 设置页一键查 IP + 排障文案 |
| 迁入许可证不合规 | 实现前核对；不行则缩小短视频平台或改写该适配器 |
| `demo.html` 巨石 | 按页拆分正式模块，避免继续堆演示脚本 |

---

## 13. 文档与发布说明（随一期交付）

- README 增加：「发布与看板」「系统要求（Win/Mac、Chrome）」「公众号认证与白名单」「首次准备运行时」  
- 第三方开源归属：`services/**/LICENSE`  
- 明确 `teacher/` 仅为开发者参考目录，不随安装包分发  

---

## 14. 实现顺序建议（仍属同一期交付，非产品分期）

> 产品上「一期做完」；工程上仍建议按可验证增量推进，每步可测，最终一起验收。

1. 隔离与脚手架：`services/` 迁入裁剪、`files`/`.npmignore`、Runtime Manager 骨架、pack 验证  
2. 公众号分析代理 + 看板公众号页实装（官方 API，双端易齐）  
3. 短视频引擎 bootstrap + 账号登录 API + 发布任务 API  
4. 发布管理 UI 接真数据；去掉 B 站；队列状态映射  
5. 本账号同步 + 短视频看板数据/账号/健康  
6. 与 `video-task` 文案桥接、上传目录、关联表  
7. Win/Mac 主路径验收与文案/错误码打磨  

---

## 15. 规格自检

- [x] 无「以后再说」却写入验收的功能（非目标已单列）  
- [x] `teacher/` 隔离规则可执行（目录、pack、运行时路径）  
- [x] 「安装即用」与 sidecar 进程、首跑 bootstrap 定义一致  
- [x] Win + Mac 均在范围  
- [x] 发布状态机含 `uncertain` / 风控，与演示文案可映射  
- [x] 公众号不做群发、短视频监控为轻量本账号，与问卷一致  
- [ ] 上游许可证需在迁入实现前人工确认（开放项，不阻塞本规格评审）  

---

## 16. 请评审者确认

若认可本规格，下一步将另写**实现计划**（`docs/superpowers/plans/…`），再开始改代码。  
若需修改，请直接批注本节或决策表差异项。
