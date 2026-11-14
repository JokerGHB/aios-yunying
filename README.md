# 内容运营工作台

这是用于 DSH Desktop 的本地工作台插件，工作台源码和随包资源都位于 `yunying`。

## 功能

- 运营日历、会议、可选字段和会议准备待办保存在 DSH 数据目录 `yunying/`。
- AI 助理由 DSH 原生会话提供，可读写日历，并遵循本地打包的 `create-wechat-article` skill。
- 公众号文章可编辑、自动保存、查看手机预览，并导出 skill 生成的交付文件。
- 视频流水线、发布管理和数据看板沿用 HTML 演示数据，不执行真实发布或数据同步。

## 开发验证

```sh
npm test
npm run verify
npm pack --dry-run
```

`npm pack` 会生成带当前版本号的 `dsh-yunying-workbench-<version>.tgz`。将新版本包加入 DSH Desktop 的本地工作台安装器后，需要完全退出并重新打开 DSH。安装器应保留 tgz 来源包，并在 `cordis.patch.yml` 中以 `dshHomePath('yunying')` 创建本地数据目录。

## 数据和 skill

插件 API 使用 `/api/dsh-yunying-workbench/` 前缀。日历、文章、生成版本和媒体文件写入 Harness 注入的数据根目录；生成脚本及参考资料随插件安装在 `skills/create-wechat-article/`，运行时不依赖开发机的用户目录。

会议或计划只要求名称。日期、时间、地点、会议链接、参与人、备注和准备事项都是可选的；没有日期的条目会出现在日历下方“待安排日期”列表中。
