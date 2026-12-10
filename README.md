# 内容运营工作台

这是用于 DSH Desktop 的本地工作台插件，工作台源码和随包资源都位于 `yunying`。

## 功能

- 运营日历、会议、可选字段和会议准备待办保存在 DSH 数据目录 `yunying/`。
- AI 助理由 DSH 原生会话提供，可读写日历，并遵循本地打包的 `create-wechat-article` skill。
- 公众号文章可编辑、自动保存、查看手机预览，并导出 skill 生成的交付文件。
- 视频流水线可通过关联的 DSH AI 会话使用 `script-writing-studio` 生成脚本、分镜提示词和标签话题推荐；AI 成片仍为演示。
- 发布管理与数据看板已接入工作台内置本地引擎（`services/`，与 `teacher/` 参考目录隔离）：短视频账号/队列持久化与运行时拉起、公众号 datacube 分析服务可按需启动；浏览器自动化真发仍依赖后续 upstream bootstrap。

## 开发验证

```sh
npm test
npm run verify
npm pack --dry-run
```

`npm pack` 会生成带当前版本号的 `dsh-yunying-workbench-<version>.tgz`。将新版本包加入 DSH Desktop 的本地工作台安装器后，需要完全退出并重新打开 DSH。安装器应保留 tgz 来源包，并在 `cordis.patch.yml` 中以 `dshHomePath('yunying')` 创建本地数据目录。

Windows 本地安装请运行 `npm run build:local`。脚本会把 tgz 写入纯英文路径 `C:\dsh-workbench`，再从 EasyWork 本地安装器选择该目录中的包。避免从含中文字符的项目路径直接安装，部分安装器版本会把 `file:` 路径编码损坏。

## 数据和 skill

插件 API 使用 `/api/dsh-yunying-workbench/` 前缀。日历、文章、生成版本和媒体文件写入 Harness 注入的数据根目录；生成脚本及参考资料随插件安装在 `skills/create-wechat-article/`，运行时不依赖开发机的用户目录。

视频脚本 skill 随插件安装在 `skills/script-writing-studio/`。视频选题生成需要先创建与工作台关联的 DSH 会话；提交选题后，AI 会根据 skill 收集缺少的创作要求，并将完成的脚本和逐镜提示词回填到视频流水线。

爆款选题通过 60s API 获取微博、抖音和知乎榜单，在 DSH 数据目录缓存每个来源的最近结果。正常情况下缓存一小时，手动刷新最多每分钟请求一次；上游失败时显示上次成功的数据和获取时间。60s 公共服务有请求额度限制。

会议或计划只要求名称。日期、时间、地点、会议链接、参与人、备注和准备事项都是可选的；没有日期的条目会出现在日历下方“待安排日期”列表中。
