# 发布管理与数据看板 Implementation Plan

> **For agentic workers:** 按任务推进；本计划对应规格 `docs/superpowers/specs/2026-12-01-publish-dashboard-design.md`。

**Goal:** 工作台内置发布管理与数据看板能力（与 `teacher/` 隔离），打包安装后 DSH Desktop 可加载不报错，并具备运行时 API 门面。

**Architecture:** Node 插件门面 + Runtime Manager 拉起 `services/gzh-analytics` 与 `services/shortvideo-engine`（Node 本地桥 + upstream Python 源码副本）；数据落在 `yunying/`。

**Tech Stack:** Cordis/DSH 插件、Node http sidecar、裁剪迁入的 CreatorHub/gzh-analytics 副本

**Spec:** `docs/superpowers/specs/2026-12-01-publish-dashboard-design.md`

## Global Constraints

- 禁止修改或运行时引用 `teacher/`
- `package.json` files 含 `services`；`.npmignore` 排除 `teacher/`
- 插件 `apply()` 不得因引擎未启动而抛错
- Win + Mac；引擎只绑 `127.0.0.1`

---

### Task 1: 隔离与服务副本

- [x] 迁入 `services/gzh-analytics`、`services/shortvideo-engine/upstream`
- [ ] 打包配置、Runtime Manager、API、前端接线、测试、pack 安装验证

（后续任务在实现中内联完成。）
