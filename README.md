# 内容运营工作台

这是 Easywork 的内容运营工作台插件，基于 DSH 宿主运行。工作台源码和随包资源都位于 `yunying`。

## 功能

- 运营日历、会议、可选字段和会议准备待办保存在 DSH 数据目录 `yunying/`。
- AI 助理由 DSH 原生会话提供，可读写日历，并遵循本地打包的 `create-wechat-article` skill。
- 公众号文章可编辑、自动保存、查看手机预览，并导出 skill 生成的交付文件。
- 视频流水线可通过关联的 DSH AI 会话使用 `script-writing-studio` 生成脚本、分镜提示词和标签话题推荐；AI 成片仍为演示。
- 发布管理与数据看板接入工作台内置本地引擎（`services/`）：抖音扫码登录态会关联 CreatorHub，素材保存在工作台数据目录，新发布任务通过 CreatorHub 创建、编辑、执行和查询。正式包自带 Python、依赖、Chromium、Node 和 ffmpeg，首次使用无需安装这些运行环境。公众号分析服务可按需启动。

抖音发布需要有效登录态，可能需要在弹出的创作者页面完成验证。任务状态以 CreatorHub 回读为准；“结果待核对”时请先核对平台作品，避免重复发布。旧版本仅保存在 JSON 队列中的任务不会自动执行，请重新选择素材创建任务；删除旧任务后不会再次出现在列表中。

## 开发验证

```sh
node --test test/python-runtime.test.js test/release-runtime.test.js test/runtime-services.test.js
npm run verify
npm run build:release
```

## 完整运行包

在对应平台安装 Node.js 22 或更新版本后执行 `npm run build:release`（兼容旧命令 `npm run build:local`）。构建机器需要访问 GitHub、PyPI 和 Playwright 下载站；用户安装后不需要下载 Python 依赖或浏览器，登录平台仍需要联网。

| 构建环境 | 生成的安装包后缀 |
| --- | --- |
| Windows x64 | `-win32-x64.tgz` |
| Mac Apple Silicon，原生 ARM64 Node | `-darwin-arm64.tgz` |
| Mac Intel，原生 x64 Node | `-darwin-x64.tgz` |

安装包需匹配 Easywork 的运行架构；Apple Silicon 上如果 Easywork 通过 Rosetta 以 x64 运行，应选择 `darwin-x64` 包。

构建脚本自动下载 SHA-256 锁定的 Python 3.12 独立发行版，安装依赖与 Chromium，并实际启动完整浏览器和 headless shell。随后复制到独立目录、保留浏览器所需资源、将符号链接物化，生成含平台与依赖清单的包。最后解压到含空格的新路径，在移除系统 Python/Node 路径及注入错误 Python 配置的环境下验证依赖、浏览器、ffmpeg 和 JS 执行；只有通过后才输出 `.tgz` 和 `.sha256`。

Windows 默认输出目录为 `C:\dsh-workbench`，Mac 为 `build/packages`；可通过 `EASYWORK_PACKAGE_DIR` 指定输出目录。缓存位于 `build/runtime/<平台-架构>`，可用 `EASYWORK_RUNTIME_DIR` 指定独立构建目录。`npm run bootstrap:runtime` 可单独准备运行时；`npm run prepare:runtime` 重新验证运行时；`npm run test:release -- <包路径>` 可单独验证完整包。

下载官方 Python 运行时受网络限制时，可在能联网的环境下载 `scripts/python-standalone.json` 对应版本和架构的官方文件，再设置 `EASYWORK_PYTHON_ARCHIVE` 为本地文件路径。构建仍会严格核对 SHA-256，不会改用电脑上的 Python。

**不要直接使用 `npm pack` 分发源码包**：此入口会拒绝生成缺少运行时的安装包。三个包需要分别在对应系统与架构构建，不能把 Windows Python 复制到 Mac。仓库提供 `.github/workflows/package-runtime.yml` 三平台构建模板（需在 GitHub 镜像上运行；Gitee 仓库本身不会执行 GitHub Actions）。构建平台要求由所锁定 Python/Chromium 版本决定，旧系统需要另行验证；此流程不代表已在所有操作系统版本上验收。

从 Easywork 本地安装器选择与系统、架构匹配的包，然后完全退出并重新打开 Easywork。安装器应保留来源包及可执行权限，并在 `cordis.patch.yml` 中以 `dshHomePath('yunying')` 创建本地数据目录。升级不删除账号、文章或素材；旧缓存虚拟环境不再被正式包使用。Windows 安装包建议放在纯英文路径，避免部分安装器对中文 `file:` 路径的编码问题。

正式包默认只允许内置环境；缺失运行时、错误架构或依赖不完整时给出明确错误，不回退到系统 Python。仅源码开发时可显式设置 `YUNYI_ALLOW_SYSTEM_PYTHON=1`，此模式需要开发者自行准备 Python 3.12。不要在用户的 Easywork 启动环境中设置此变量。

## 数据和 skill

插件 API 使用 `/api/dsh-yunying-workbench/` 前缀。日历、文章、生成版本和媒体文件写入 Harness 注入的数据根目录；生成脚本及参考资料随插件安装在 `skills/create-wechat-article/`，运行时不依赖开发机的用户目录。

视频脚本 skill 随插件安装在 `skills/script-writing-studio/`。视频选题生成需要先创建与工作台关联的 DSH 会话；提交选题后，AI 会根据 skill 收集缺少的创作要求，并将完成的脚本和逐镜提示词回填到视频流水线。

爆款选题通过 60s API 获取微博、抖音和知乎榜单，在 DSH 数据目录缓存每个来源的最近结果。正常情况下缓存一小时，手动刷新最多每分钟请求一次；上游失败时显示上次成功的数据和获取时间。60s 公共服务有请求额度限制。

会议或计划只要求名称。日期、时间、地点、会议链接、参与人、备注和准备事项都是可选的；没有日期的条目会出现在日历下方“待安排日期”列表中。
