# 组件库逐项接入清单

此清单按源文档中的每一个 HTML 示例编号，深蓝科技按 `<!-- 组件： -->` 提取。
编号由文件名与示例序号组成；同名组件的多个示例分别列出，完整文章骨架与全局容器标为装配示例，不计作独立组件族。
全量离线渲染检查：每个源示例均用演示文本槽调用 registry，并通过本地 check_html.py。该检查证明模板可解析且输出符合本地标签/属性约束，不证明与参考 HTML 像素一致，也不等同于公众号后台粘贴验证。兼容调整栏记录实际转换和无法保留的语义。

机器可读清单见 [component-inventory.json](component-inventory.json)，可运行 `python3 scripts/component_inventory.py` 重新生成。

| 组件库 | HTML示例 | 组件示例 | 装配示例 | registry已注册 | 离线渲染/check通过 | 缺失 |
|---|---:|---:|---:|---:|---:|---:|
| [common-components.md](themes/common-components.md) | 11 | 11 | 0 | 11 | 11 | 0 |
| [theme-cinnabar-paper.md](themes/theme-cinnabar-paper.md) | 39 | 37 | 2 | 39 | 39 | 0 |
| [theme-cyber-neon.md](themes/theme-cyber-neon.md) | 39 | 37 | 2 | 39 | 39 | 0 |
| [theme-deep-blue-tech.md](themes/theme-deep-blue-tech.md) | 28 | 28 | 0 | 28 | 28 | 0 |
| [theme-dusty-plum.md](themes/theme-dusty-plum.md) | 39 | 37 | 2 | 39 | 39 | 0 |
| [theme-dusty-rose.md](themes/theme-dusty-rose.md) | 39 | 37 | 2 | 39 | 39 | 0 |
| [theme-electric-indigo.md](themes/theme-electric-indigo.md) | 39 | 37 | 2 | 39 | 39 | 0 |
| [theme-graphite-minimal.md](themes/theme-graphite-minimal.md) | 41 | 39 | 2 | 41 | 41 | 0 |
| [theme-mist-slate.md](themes/theme-mist-slate.md) | 39 | 37 | 2 | 39 | 39 | 0 |
| [theme-moyu-green.md](themes/theme-moyu-green.md) | 44 | 42 | 2 | 44 | 44 | 0 |
| [theme-moyu-ticket.md](themes/theme-moyu-ticket.md) | 20 | 18 | 2 | 20 | 20 | 0 |
| [theme-olive-journal.md](themes/theme-olive-journal.md) | 40 | 38 | 2 | 40 | 40 | 0 |
| [theme-red-white.md](themes/theme-red-white.md) | 37 | 35 | 2 | 37 | 37 | 0 |
| [theme-sakura.md](themes/theme-sakura.md) | 39 | 37 | 2 | 39 | 39 | 0 |
| [theme-silver-blue.md](themes/theme-silver-blue.md) | 39 | 37 | 2 | 39 | 39 | 0 |
| [theme-tundra-clay.md](themes/theme-tundra-clay.md) | 39 | 37 | 2 | 39 | 39 | 0 |
| [theme-zen-whitespace.md](themes/theme-zen-whitespace.md) | 29 | 27 | 2 | 29 | 29 | 0 |
| [theme-zhici-qinglv.md](themes/theme-zhici-qinglv.md) | 44 | 42 | 2 | 44 | 44 | 0 |

## common-components.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `common-components-001` | [一、代码块组件（Markdown ``` 围栏 → 这里） / 1a. 深色代码块（默认，技术感强，适配所有主题）](themes/common-components.md#L17) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `common-components-002` | [一、代码块组件（Markdown ``` 围栏 → 这里） / 1b. 浅色代码块（适配浅色温和主题，如玫瑰粉/天蓝/焦糖棕）](themes/common-components.md#L37) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `common-components-003` | [一、代码块组件（Markdown ``` 围栏 → 这里） / 1c. 行内代码（正文中的 `code` 短片段）](themes/common-components.md#L52) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `common-components-004` | [二、图片 / GIF 组件（Markdown `![](...)` → 这里） / 2a. 标准图片（带说明）](themes/common-components.md#L66) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `common-components-005` | [二、图片 / GIF 组件（Markdown `![](...)` → 这里） / 2b. GIF 动图（同图片，加"GIF 动图"角标）](themes/common-components.md#L83) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `common-components-006` | [二、图片 / GIF 组件（Markdown `![](...)` → 这里） / 2c. 待补素材占位（**居中板块**，用于 GIF / 录屏 / 视频 / 成果图待补处）](themes/common-components.md#L103) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `common-components-007` | [三、小标签标题组件（突出标题/强调，**替代虚线框**） / 3a. 左竖条小标题（最推荐，干净）](themes/common-components.md#L131) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `common-components-008` | [三、小标签标题组件（突出标题/强调，**替代虚线框**） / 3b. 药丸标签小标题（实色底，最醒目）](themes/common-components.md#L139) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `common-components-009` | [三、小标签标题组件（突出标题/强调，**替代虚线框**） / 3c. 序号药丸 + 标题（清单/步骤）](themes/common-components.md#L147) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `common-components-010` | [三、小标签标题组件（突出标题/强调，**替代虚线框**） / 3d. 金句引用（左竖条版，取代旧的虚线框金句）](themes/common-components.md#L156) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `common-components-011` | [三、小标签标题组件（突出标题/强调，**替代虚线框**） / 3e. 提示 / 旁注块（左竖条 + 类型小标签，取代旧的虚线提示框）](themes/common-components.md#L166) | 组件/变体 | 已注册 | 通过 | 无自动转换 |

## theme-cinnabar-paper.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-cinnabar-paper-001` | [组件 1 全局容器](themes/theme-cinnabar-paper.md#L54) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-002` | [组件 2 封面 cover](themes/theme-cinnabar-paper.md#L72) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-003` | [组件 3 目录 toc](themes/theme-cinnabar-paper.md#L95) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-004` | [组件 4 章节标题 chapter-title](themes/theme-cinnabar-paper.md#L111) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-005` | [组件 5 正文段落 paragraph](themes/theme-cinnabar-paper.md#L128) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-006` | [组件 6 行内样式（9 种 + 使用原则） / 6a. 主色加粗（核心概念、关键结论、品牌名）](themes/theme-cinnabar-paper.md#L140) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-007` | [组件 6 行内样式（9 种 + 使用原则） / 6b. 主色浅底标签](themes/theme-cinnabar-paper.md#L146) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-008` | [组件 6 行内样式（9 种 + 使用原则） / 6c. 强调色渐变高亮（每段不超过 1–2 处）](themes/theme-cinnabar-paper.md#L152) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-009` | [组件 6 行内样式（9 种 + 使用原则） / 6d. 强调色底边（下划线效果）](themes/theme-cinnabar-paper.md#L158) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-010` | [组件 6 行内样式（9 种 + 使用原则） / 6e. 正文关键词下划线（**正文默认标记，逐段使用**）](themes/theme-cinnabar-paper.md#L164) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-011` | [组件 6 行内样式（9 种 + 使用原则） / 6f. 反面色下划线（对比、否定、风险）](themes/theme-cinnabar-paper.md#L170) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-012` | [组件 6 行内样式（9 种 + 使用原则） / 6g. 行内代码](themes/theme-cinnabar-paper.md#L176) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-013` | [组件 6 行内样式（9 种 + 使用原则） / 6h. 获取方式标签](themes/theme-cinnabar-paper.md#L182) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-014` | [组件 6 行内样式（9 种 + 使用原则） / 6i. 删除线（被淘汰的概念）](themes/theme-cinnabar-paper.md#L188) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-015` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7a. step-label（步骤标签）](themes/theme-cinnabar-paper.md#L198) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cinnabar-paper-016` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7b. case-label（案例标签）](themes/theme-cinnabar-paper.md#L210) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cinnabar-paper-017` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7c. skill / tool-label（编号标签，可改 TOOL / SKILL / CASE）](themes/theme-cinnabar-paper.md#L222) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cinnabar-paper-018` | [组件 8 代码 / 命令 / Prompt / 8a. prompt-block（提示词展示）](themes/theme-cinnabar-paper.md#L239) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-019` | [组件 8 代码 / 命令 / Prompt / 8b. cmd-block（单行命令）](themes/theme-cinnabar-paper.md#L248) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-020` | [组件 9 引用与亮点 / 9a. quote-box（引用框）](themes/theme-cinnabar-paper.md#L261) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-021` | [组件 9 引用与亮点 / 9b. oneliner（一句话金句）](themes/theme-cinnabar-paper.md#L271) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-022` | [组件 9 引用与亮点 / 9c. subtitle-highlight（小节标题）](themes/theme-cinnabar-paper.md#L281) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-023` | [组件 9 引用与亮点 / 9d. center-divider（分隔）](themes/theme-cinnabar-paper.md#L289) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-024` | [组件 10 提示与信息 / 10a. warn-tip（踩坑提示，无框）](themes/theme-cinnabar-paper.md#L301) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-025` | [组件 10 提示与信息 / 10b. accent-tip（正向提示，无框）](themes/theme-cinnabar-paper.md#L310) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-026` | [组件 10 提示与信息 / 10c. warning-box（风险框）](themes/theme-cinnabar-paper.md#L319) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-027` | [组件 10 提示与信息 / 10d. info-box（信息框）](themes/theme-cinnabar-paper.md#L327) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-028` | [组件 11 布局组件 / 11a. pill-list（并列要点）](themes/theme-cinnabar-paper.md#L339) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-029` | [组件 11 布局组件 / 11b. flow-cards（三步流程）](themes/theme-cinnabar-paper.md#L347) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cinnabar-paper-030` | [组件 11 布局组件 / 11c. three-col-cards（三项对比）](themes/theme-cinnabar-paper.md#L371) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cinnabar-paper-031` | [组件 11 布局组件 / 11d. timeline（时间线，节点形状随族变化）](themes/theme-cinnabar-paper.md#L390) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cinnabar-paper-032` | [组件 11 布局组件 / 11e. tool-card（工具/说明卡片）](themes/theme-cinnabar-paper.md#L409) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-033` | [组件 11 布局组件 / 11f. table（数据表，表头样式随族变化）](themes/theme-cinnabar-paper.md#L419) | 组件/变体 | 已注册 | 通过 | convert-table；convert-tbody；convert-td；convert-th；convert-thead；convert-tr；table-to-flex-rows |
| `theme-cinnabar-paper-034` | [组件 11 布局组件 / 11g. ordered-list（编号列表）](themes/theme-cinnabar-paper.md#L447) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cinnabar-paper-035` | [组件 12 媒体组件 / 12a. image（图片容器）](themes/theme-cinnabar-paper.md#L470) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-036` | [组件 12 媒体组件 / 12b. video-card（视频容器）](themes/theme-cinnabar-paper.md#L478) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cinnabar-paper-037` | [组件 13 结尾组件 / 13a. footer-cta（互动三连区）](themes/theme-cinnabar-paper.md#L500) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-038` | [组件 13 结尾组件 / 13b. brand-card（品牌尾图）](themes/theme-cinnabar-paper.md#L517) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cinnabar-paper-039` | [完整文章模板骨架](themes/theme-cinnabar-paper.md#L527) | 装配示例 | 已注册 | 通过 | 无自动转换 |

## theme-cyber-neon.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-cyber-neon-001` | [组件 1 全局容器](themes/theme-cyber-neon.md#L54) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-002` | [组件 2 封面 cover](themes/theme-cyber-neon.md#L72) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-003` | [组件 3 目录 toc](themes/theme-cyber-neon.md#L99) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cyber-neon-004` | [组件 4 章节标题 chapter-title](themes/theme-cyber-neon.md#L125) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cyber-neon-005` | [组件 5 正文段落 paragraph](themes/theme-cyber-neon.md#L147) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-006` | [组件 6 行内样式（9 种 + 使用原则） / 6a. 主色加粗（核心概念、关键结论、品牌名）](themes/theme-cyber-neon.md#L159) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-007` | [组件 6 行内样式（9 种 + 使用原则） / 6b. 主色浅底标签](themes/theme-cyber-neon.md#L165) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-008` | [组件 6 行内样式（9 种 + 使用原则） / 6c. 强调色渐变高亮（每段不超过 1–2 处）](themes/theme-cyber-neon.md#L171) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-009` | [组件 6 行内样式（9 种 + 使用原则） / 6d. 强调色底边（下划线效果）](themes/theme-cyber-neon.md#L177) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-010` | [组件 6 行内样式（9 种 + 使用原则） / 6e. 正文关键词下划线（**正文默认标记，逐段使用**）](themes/theme-cyber-neon.md#L183) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-011` | [组件 6 行内样式（9 种 + 使用原则） / 6f. 反面色下划线（对比、否定、风险）](themes/theme-cyber-neon.md#L189) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-012` | [组件 6 行内样式（9 种 + 使用原则） / 6g. 行内代码](themes/theme-cyber-neon.md#L195) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-013` | [组件 6 行内样式（9 种 + 使用原则） / 6h. 获取方式标签](themes/theme-cyber-neon.md#L201) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-014` | [组件 6 行内样式（9 种 + 使用原则） / 6i. 删除线（被淘汰的概念）](themes/theme-cyber-neon.md#L207) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-015` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7a. step-label（步骤标签）](themes/theme-cyber-neon.md#L217) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cyber-neon-016` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7b. case-label（案例标签）](themes/theme-cyber-neon.md#L229) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cyber-neon-017` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7c. skill / tool-label（编号标签，可改 TOOL / SKILL / CASE）](themes/theme-cyber-neon.md#L241) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cyber-neon-018` | [组件 8 代码 / 命令 / Prompt / 8a. prompt-block（提示词展示）](themes/theme-cyber-neon.md#L258) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-019` | [组件 8 代码 / 命令 / Prompt / 8b. cmd-block（单行命令）](themes/theme-cyber-neon.md#L267) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-020` | [组件 9 引用与亮点 / 9a. quote-box（引用框）](themes/theme-cyber-neon.md#L280) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-021` | [组件 9 引用与亮点 / 9b. oneliner（一句话金句）](themes/theme-cyber-neon.md#L290) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-022` | [组件 9 引用与亮点 / 9c. subtitle-highlight（小节标题）](themes/theme-cyber-neon.md#L301) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cyber-neon-023` | [组件 9 引用与亮点 / 9d. center-divider（分隔）](themes/theme-cyber-neon.md#L310) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-024` | [组件 10 提示与信息 / 10a. warn-tip（踩坑提示，无框）](themes/theme-cyber-neon.md#L322) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-025` | [组件 10 提示与信息 / 10b. accent-tip（正向提示，无框）](themes/theme-cyber-neon.md#L331) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-026` | [组件 10 提示与信息 / 10c. warning-box（风险框）](themes/theme-cyber-neon.md#L340) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-027` | [组件 10 提示与信息 / 10d. info-box（信息框）](themes/theme-cyber-neon.md#L348) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-028` | [组件 11 布局组件 / 11a. pill-list（并列要点）](themes/theme-cyber-neon.md#L360) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-029` | [组件 11 布局组件 / 11b. flow-cards（三步流程）](themes/theme-cyber-neon.md#L370) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cyber-neon-030` | [组件 11 布局组件 / 11c. three-col-cards（三项对比）](themes/theme-cyber-neon.md#L394) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cyber-neon-031` | [组件 11 布局组件 / 11d. timeline（时间线，节点形状随族变化）](themes/theme-cyber-neon.md#L413) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cyber-neon-032` | [组件 11 布局组件 / 11e. tool-card（工具/说明卡片）](themes/theme-cyber-neon.md#L432) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-033` | [组件 11 布局组件 / 11f. table（数据表，表头样式随族变化）](themes/theme-cyber-neon.md#L442) | 组件/变体 | 已注册 | 通过 | convert-table；convert-tbody；convert-td；convert-th；convert-thead；convert-tr；table-to-flex-rows |
| `theme-cyber-neon-034` | [组件 11 布局组件 / 11g. ordered-list（编号列表）](themes/theme-cyber-neon.md#L470) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cyber-neon-035` | [组件 12 媒体组件 / 12a. image（图片容器）](themes/theme-cyber-neon.md#L493) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-036` | [组件 12 媒体组件 / 12b. video-card（视频容器）](themes/theme-cyber-neon.md#L501) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cyber-neon-037` | [组件 13 结尾组件 / 13a. footer-cta（互动三连区）](themes/theme-cyber-neon.md#L523) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-cyber-neon-038` | [组件 13 结尾组件 / 13b. brand-card（品牌尾图）](themes/theme-cyber-neon.md#L539) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-cyber-neon-039` | [完整文章模板骨架](themes/theme-cyber-neon.md#L549) | 装配示例 | 已注册 | 通过 | 无自动转换 |

## theme-deep-blue-tech.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-deep-blue-tech-001` | [刊头主视觉卡](themes/theme-deep-blue-tech.md#L31) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-002` | [标签信息条](themes/theme-deep-blue-tech.md#L39) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-003` | [导读卡](themes/theme-deep-blue-tech.md#L44) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-004` | [编号章节标题](themes/theme-deep-blue-tech.md#L54) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-005` | [结语章节标题](themes/theme-deep-blue-tech.md#L61) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-006` | [左竖条小节标题](themes/theme-deep-blue-tech.md#L68) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-007` | [药丸小节标题](themes/theme-deep-blue-tech.md#L73) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-008` | [正文段落](themes/theme-deep-blue-tech.md#L78) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-009` | [关键词下划线](themes/theme-deep-blue-tech.md#L81) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-010` | [深蓝加粗](themes/theme-deep-blue-tech.md#L84) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-011` | [高亮标记](themes/theme-deep-blue-tech.md#L87) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-012` | [行内代码](themes/theme-deep-blue-tech.md#L90) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-013` | [强调段落卡](themes/theme-deep-blue-tech.md#L93) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-014` | [深色金句卡](themes/theme-deep-blue-tech.md#L100) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-015` | [浅蓝提示卡](themes/theme-deep-blue-tech.md#L106) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-016` | [终端查询卡](themes/theme-deep-blue-tech.md#L111) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-017` | [协作关系卡](themes/theme-deep-blue-tech.md#L117) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-018` | [方块勾选列表](themes/theme-deep-blue-tech.md#L126) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-019` | [编号步骤列表](themes/theme-deep-blue-tech.md#L133) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-020` | [横向流程条](themes/theme-deep-blue-tech.md#L142) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-021` | [数据指标条](themes/theme-deep-blue-tech.md#L147) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-022` | [渐变分割线](themes/theme-deep-blue-tech.md#L155) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-023` | [CTA 深蓝卡](themes/theme-deep-blue-tech.md#L158) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-024` | [作者签名卡](themes/theme-deep-blue-tech.md#L165) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-025` | [深色代码块](themes/theme-deep-blue-tech.md#L173) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-026` | [浅色代码块](themes/theme-deep-blue-tech.md#L180) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-deep-blue-tech-027` | [图片卡](themes/theme-deep-blue-tech.md#L187) | 组件/变体 | 已注册 | 通过 | convert-figure |
| `theme-deep-blue-tech-028` | [图片说明](themes/theme-deep-blue-tech.md#L192) | 组件/变体 | 已注册 | 通过 | 无自动转换 |

## theme-dusty-plum.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-dusty-plum-001` | [组件 1 全局容器](themes/theme-dusty-plum.md#L54) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-002` | [组件 2 封面 cover](themes/theme-dusty-plum.md#L72) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-003` | [组件 3 目录 toc](themes/theme-dusty-plum.md#L94) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-004` | [组件 4 章节标题 chapter-title](themes/theme-dusty-plum.md#L110) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-005` | [组件 5 正文段落 paragraph](themes/theme-dusty-plum.md#L127) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-006` | [组件 6 行内样式（9 种 + 使用原则） / 6a. 主色加粗（核心概念、关键结论、品牌名）](themes/theme-dusty-plum.md#L139) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-007` | [组件 6 行内样式（9 种 + 使用原则） / 6b. 主色浅底标签](themes/theme-dusty-plum.md#L145) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-008` | [组件 6 行内样式（9 种 + 使用原则） / 6c. 强调色渐变高亮（每段不超过 1–2 处）](themes/theme-dusty-plum.md#L151) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-009` | [组件 6 行内样式（9 种 + 使用原则） / 6d. 强调色底边（下划线效果）](themes/theme-dusty-plum.md#L157) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-010` | [组件 6 行内样式（9 种 + 使用原则） / 6e. 正文关键词下划线（**正文默认标记，逐段使用**）](themes/theme-dusty-plum.md#L163) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-011` | [组件 6 行内样式（9 种 + 使用原则） / 6f. 反面色下划线（对比、否定、风险）](themes/theme-dusty-plum.md#L169) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-012` | [组件 6 行内样式（9 种 + 使用原则） / 6g. 行内代码](themes/theme-dusty-plum.md#L175) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-013` | [组件 6 行内样式（9 种 + 使用原则） / 6h. 获取方式标签](themes/theme-dusty-plum.md#L181) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-014` | [组件 6 行内样式（9 种 + 使用原则） / 6i. 删除线（被淘汰的概念）](themes/theme-dusty-plum.md#L187) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-015` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7a. step-label（步骤标签）](themes/theme-dusty-plum.md#L197) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-plum-016` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7b. case-label（案例标签）](themes/theme-dusty-plum.md#L209) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-plum-017` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7c. skill / tool-label（编号标签，可改 TOOL / SKILL / CASE）](themes/theme-dusty-plum.md#L221) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-plum-018` | [组件 8 代码 / 命令 / Prompt / 8a. prompt-block（提示词展示）](themes/theme-dusty-plum.md#L238) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-019` | [组件 8 代码 / 命令 / Prompt / 8b. cmd-block（单行命令）](themes/theme-dusty-plum.md#L247) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-020` | [组件 9 引用与亮点 / 9a. quote-box（引用框）](themes/theme-dusty-plum.md#L260) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-021` | [组件 9 引用与亮点 / 9b. oneliner（一句话金句）](themes/theme-dusty-plum.md#L270) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-022` | [组件 9 引用与亮点 / 9c. subtitle-highlight（小节标题）](themes/theme-dusty-plum.md#L280) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-023` | [组件 9 引用与亮点 / 9d. center-divider（分隔）](themes/theme-dusty-plum.md#L288) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-024` | [组件 10 提示与信息 / 10a. warn-tip（踩坑提示，无框）](themes/theme-dusty-plum.md#L300) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-025` | [组件 10 提示与信息 / 10b. accent-tip（正向提示，无框）](themes/theme-dusty-plum.md#L309) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-026` | [组件 10 提示与信息 / 10c. warning-box（风险框）](themes/theme-dusty-plum.md#L318) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-027` | [组件 10 提示与信息 / 10d. info-box（信息框）](themes/theme-dusty-plum.md#L326) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-028` | [组件 11 布局组件 / 11a. pill-list（并列要点）](themes/theme-dusty-plum.md#L338) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-029` | [组件 11 布局组件 / 11b. flow-cards（三步流程）](themes/theme-dusty-plum.md#L346) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-plum-030` | [组件 11 布局组件 / 11c. three-col-cards（三项对比）](themes/theme-dusty-plum.md#L370) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-plum-031` | [组件 11 布局组件 / 11d. timeline（时间线，节点形状随族变化）](themes/theme-dusty-plum.md#L389) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-plum-032` | [组件 11 布局组件 / 11e. tool-card（工具/说明卡片）](themes/theme-dusty-plum.md#L408) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-033` | [组件 11 布局组件 / 11f. table（数据表，表头样式随族变化）](themes/theme-dusty-plum.md#L418) | 组件/变体 | 已注册 | 通过 | convert-table；convert-tbody；convert-td；convert-th；convert-thead；convert-tr；table-to-flex-rows |
| `theme-dusty-plum-034` | [组件 11 布局组件 / 11g. ordered-list（编号列表）](themes/theme-dusty-plum.md#L446) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-plum-035` | [组件 12 媒体组件 / 12a. image（图片容器）](themes/theme-dusty-plum.md#L469) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-036` | [组件 12 媒体组件 / 12b. video-card（视频容器）](themes/theme-dusty-plum.md#L477) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-plum-037` | [组件 13 结尾组件 / 13a. footer-cta（互动三连区）](themes/theme-dusty-plum.md#L499) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-038` | [组件 13 结尾组件 / 13b. brand-card（品牌尾图）](themes/theme-dusty-plum.md#L516) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-plum-039` | [完整文章模板骨架](themes/theme-dusty-plum.md#L526) | 装配示例 | 已注册 | 通过 | 无自动转换 |

## theme-dusty-rose.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-dusty-rose-001` | [组件 1 全局容器](themes/theme-dusty-rose.md#L54) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-002` | [组件 2 封面 cover](themes/theme-dusty-rose.md#L72) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-rose-003` | [组件 3 目录 toc](themes/theme-dusty-rose.md#L101) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-rose-004` | [组件 4 章节标题 chapter-title](themes/theme-dusty-rose.md#L130) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-rose-005` | [组件 5 正文段落 paragraph](themes/theme-dusty-rose.md#L152) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-006` | [组件 6 行内样式（9 种 + 使用原则） / 6a. 主色加粗（核心概念、关键结论、品牌名）](themes/theme-dusty-rose.md#L164) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-007` | [组件 6 行内样式（9 种 + 使用原则） / 6b. 主色浅底标签](themes/theme-dusty-rose.md#L170) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-008` | [组件 6 行内样式（9 种 + 使用原则） / 6c. 强调色渐变高亮（每段不超过 1–2 处）](themes/theme-dusty-rose.md#L176) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-009` | [组件 6 行内样式（9 种 + 使用原则） / 6d. 强调色底边（下划线效果）](themes/theme-dusty-rose.md#L182) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-010` | [组件 6 行内样式（9 种 + 使用原则） / 6e. 正文关键词下划线（**正文默认标记，逐段使用**）](themes/theme-dusty-rose.md#L188) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-011` | [组件 6 行内样式（9 种 + 使用原则） / 6f. 反面色下划线（对比、否定、风险）](themes/theme-dusty-rose.md#L194) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-012` | [组件 6 行内样式（9 种 + 使用原则） / 6g. 行内代码](themes/theme-dusty-rose.md#L200) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-013` | [组件 6 行内样式（9 种 + 使用原则） / 6h. 获取方式标签](themes/theme-dusty-rose.md#L206) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-014` | [组件 6 行内样式（9 种 + 使用原则） / 6i. 删除线（被淘汰的概念）](themes/theme-dusty-rose.md#L212) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-015` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7a. step-label（步骤标签）](themes/theme-dusty-rose.md#L222) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-rose-016` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7b. case-label（案例标签）](themes/theme-dusty-rose.md#L234) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-rose-017` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7c. skill / tool-label（编号标签，可改 TOOL / SKILL / CASE）](themes/theme-dusty-rose.md#L246) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-rose-018` | [组件 8 代码 / 命令 / Prompt / 8a. prompt-block（提示词展示）](themes/theme-dusty-rose.md#L263) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-019` | [组件 8 代码 / 命令 / Prompt / 8b. cmd-block（单行命令）](themes/theme-dusty-rose.md#L272) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-020` | [组件 9 引用与亮点 / 9a. quote-box（引用框）](themes/theme-dusty-rose.md#L285) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-021` | [组件 9 引用与亮点 / 9b. oneliner（一句话金句）](themes/theme-dusty-rose.md#L296) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-022` | [组件 9 引用与亮点 / 9c. subtitle-highlight（小节标题）](themes/theme-dusty-rose.md#L306) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-023` | [组件 9 引用与亮点 / 9d. center-divider（分隔）](themes/theme-dusty-rose.md#L314) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-024` | [组件 10 提示与信息 / 10a. warn-tip（踩坑提示，无框）](themes/theme-dusty-rose.md#L328) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-025` | [组件 10 提示与信息 / 10b. accent-tip（正向提示，无框）](themes/theme-dusty-rose.md#L337) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-026` | [组件 10 提示与信息 / 10c. warning-box（风险框）](themes/theme-dusty-rose.md#L346) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-027` | [组件 10 提示与信息 / 10d. info-box（信息框）](themes/theme-dusty-rose.md#L354) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-028` | [组件 11 布局组件 / 11a. pill-list（并列要点）](themes/theme-dusty-rose.md#L366) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-029` | [组件 11 布局组件 / 11b. flow-cards（三步流程）](themes/theme-dusty-rose.md#L376) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-rose-030` | [组件 11 布局组件 / 11c. three-col-cards（三项对比）](themes/theme-dusty-rose.md#L400) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-rose-031` | [组件 11 布局组件 / 11d. timeline（时间线，节点形状随族变化）](themes/theme-dusty-rose.md#L419) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-rose-032` | [组件 11 布局组件 / 11e. tool-card（工具/说明卡片）](themes/theme-dusty-rose.md#L438) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-033` | [组件 11 布局组件 / 11f. table（数据表，表头样式随族变化）](themes/theme-dusty-rose.md#L448) | 组件/变体 | 已注册 | 通过 | convert-table；convert-tbody；convert-td；convert-th；convert-thead；convert-tr；table-to-flex-rows |
| `theme-dusty-rose-034` | [组件 11 布局组件 / 11g. ordered-list（编号列表）](themes/theme-dusty-rose.md#L476) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-rose-035` | [组件 12 媒体组件 / 12a. image（图片容器）](themes/theme-dusty-rose.md#L499) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-036` | [组件 12 媒体组件 / 12b. video-card（视频容器）](themes/theme-dusty-rose.md#L507) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-rose-037` | [组件 13 结尾组件 / 13a. footer-cta（互动三连区）](themes/theme-dusty-rose.md#L529) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-dusty-rose-038` | [组件 13 结尾组件 / 13b. brand-card（品牌尾图）](themes/theme-dusty-rose.md#L545) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-dusty-rose-039` | [完整文章模板骨架](themes/theme-dusty-rose.md#L555) | 装配示例 | 已注册 | 通过 | 无自动转换 |

## theme-electric-indigo.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-electric-indigo-001` | [组件 1 全局容器](themes/theme-electric-indigo.md#L54) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-002` | [组件 2 封面 cover](themes/theme-electric-indigo.md#L72) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-003` | [组件 3 目录 toc](themes/theme-electric-indigo.md#L99) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-electric-indigo-004` | [组件 4 章节标题 chapter-title](themes/theme-electric-indigo.md#L125) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-electric-indigo-005` | [组件 5 正文段落 paragraph](themes/theme-electric-indigo.md#L147) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-006` | [组件 6 行内样式（9 种 + 使用原则） / 6a. 主色加粗（核心概念、关键结论、品牌名）](themes/theme-electric-indigo.md#L159) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-007` | [组件 6 行内样式（9 种 + 使用原则） / 6b. 主色浅底标签](themes/theme-electric-indigo.md#L165) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-008` | [组件 6 行内样式（9 种 + 使用原则） / 6c. 强调色渐变高亮（每段不超过 1–2 处）](themes/theme-electric-indigo.md#L171) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-009` | [组件 6 行内样式（9 种 + 使用原则） / 6d. 强调色底边（下划线效果）](themes/theme-electric-indigo.md#L177) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-010` | [组件 6 行内样式（9 种 + 使用原则） / 6e. 正文关键词下划线（**正文默认标记，逐段使用**）](themes/theme-electric-indigo.md#L183) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-011` | [组件 6 行内样式（9 种 + 使用原则） / 6f. 反面色下划线（对比、否定、风险）](themes/theme-electric-indigo.md#L189) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-012` | [组件 6 行内样式（9 种 + 使用原则） / 6g. 行内代码](themes/theme-electric-indigo.md#L195) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-013` | [组件 6 行内样式（9 种 + 使用原则） / 6h. 获取方式标签](themes/theme-electric-indigo.md#L201) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-014` | [组件 6 行内样式（9 种 + 使用原则） / 6i. 删除线（被淘汰的概念）](themes/theme-electric-indigo.md#L207) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-015` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7a. step-label（步骤标签）](themes/theme-electric-indigo.md#L217) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-electric-indigo-016` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7b. case-label（案例标签）](themes/theme-electric-indigo.md#L229) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-electric-indigo-017` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7c. skill / tool-label（编号标签，可改 TOOL / SKILL / CASE）](themes/theme-electric-indigo.md#L241) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-electric-indigo-018` | [组件 8 代码 / 命令 / Prompt / 8a. prompt-block（提示词展示）](themes/theme-electric-indigo.md#L258) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-019` | [组件 8 代码 / 命令 / Prompt / 8b. cmd-block（单行命令）](themes/theme-electric-indigo.md#L267) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-020` | [组件 9 引用与亮点 / 9a. quote-box（引用框）](themes/theme-electric-indigo.md#L280) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-021` | [组件 9 引用与亮点 / 9b. oneliner（一句话金句）](themes/theme-electric-indigo.md#L290) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-022` | [组件 9 引用与亮点 / 9c. subtitle-highlight（小节标题）](themes/theme-electric-indigo.md#L301) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-electric-indigo-023` | [组件 9 引用与亮点 / 9d. center-divider（分隔）](themes/theme-electric-indigo.md#L310) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-024` | [组件 10 提示与信息 / 10a. warn-tip（踩坑提示，无框）](themes/theme-electric-indigo.md#L322) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-025` | [组件 10 提示与信息 / 10b. accent-tip（正向提示，无框）](themes/theme-electric-indigo.md#L331) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-026` | [组件 10 提示与信息 / 10c. warning-box（风险框）](themes/theme-electric-indigo.md#L340) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-027` | [组件 10 提示与信息 / 10d. info-box（信息框）](themes/theme-electric-indigo.md#L348) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-028` | [组件 11 布局组件 / 11a. pill-list（并列要点）](themes/theme-electric-indigo.md#L360) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-029` | [组件 11 布局组件 / 11b. flow-cards（三步流程）](themes/theme-electric-indigo.md#L370) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-electric-indigo-030` | [组件 11 布局组件 / 11c. three-col-cards（三项对比）](themes/theme-electric-indigo.md#L394) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-electric-indigo-031` | [组件 11 布局组件 / 11d. timeline（时间线，节点形状随族变化）](themes/theme-electric-indigo.md#L413) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-electric-indigo-032` | [组件 11 布局组件 / 11e. tool-card（工具/说明卡片）](themes/theme-electric-indigo.md#L432) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-033` | [组件 11 布局组件 / 11f. table（数据表，表头样式随族变化）](themes/theme-electric-indigo.md#L442) | 组件/变体 | 已注册 | 通过 | convert-table；convert-tbody；convert-td；convert-th；convert-thead；convert-tr；table-to-flex-rows |
| `theme-electric-indigo-034` | [组件 11 布局组件 / 11g. ordered-list（编号列表）](themes/theme-electric-indigo.md#L470) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-electric-indigo-035` | [组件 12 媒体组件 / 12a. image（图片容器）](themes/theme-electric-indigo.md#L493) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-036` | [组件 12 媒体组件 / 12b. video-card（视频容器）](themes/theme-electric-indigo.md#L501) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-electric-indigo-037` | [组件 13 结尾组件 / 13a. footer-cta（互动三连区）](themes/theme-electric-indigo.md#L523) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-electric-indigo-038` | [组件 13 结尾组件 / 13b. brand-card（品牌尾图）](themes/theme-electric-indigo.md#L539) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-electric-indigo-039` | [完整文章模板骨架](themes/theme-electric-indigo.md#L549) | 装配示例 | 已注册 | 通过 | 无自动转换 |

## theme-graphite-minimal.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-graphite-minimal-001` | [组件 1 全局容器](themes/theme-graphite-minimal.md#L47) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-002` | [组件 2 开头引言卡片（纯白 + 上下细线 + 大字金句）](themes/theme-graphite-minimal.md#L65) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-003` | [组件 3 前言导读区域（本文看点，三列极简线框目录卡）](themes/theme-graphite-minimal.md#L89) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-004` | [组件 4 章节分割线（1px 石墨细线）](themes/theme-graphite-minimal.md#L117) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-005` | [组件 5 章节标题（超大水印编号 + 标题 + 细线）](themes/theme-graphite-minimal.md#L131) | 组件/变体 | 已注册 | 通过 | convert-h3；remove-position-gap-float |
| `theme-graphite-minimal-006` | [组件 5 章节标题（超大水印编号 + 标题 + 细线）](themes/theme-graphite-minimal.md#L154) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-007` | [组件 6 正文段落](themes/theme-graphite-minimal.md#L170) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-008` | [组件 6 正文段落](themes/theme-graphite-minimal.md#L178) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-009` | [组件 6b 子标题（`###` 小节标题）](themes/theme-graphite-minimal.md#L194) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-010` | [组件 7 正文高亮样式（6 种变体 + 使用策略） / 7a. 加粗强调](themes/theme-graphite-minimal.md#L212) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-011` | [组件 7 正文高亮样式（6 种变体 + 使用策略） / 7a. 加粗强调](themes/theme-graphite-minimal.md#L218) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-012` | [组件 7 正文高亮样式（6 种变体 + 使用策略） / 7b. 极浅灰底深炭字标签（核心概念，每篇 2~4 个）](themes/theme-graphite-minimal.md#L224) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-013` | [组件 7 正文高亮样式（6 种变体 + 使用策略） / 7c. 极浅灰背景高亮（次要关键词）](themes/theme-graphite-minimal.md#L230) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-014` | [组件 7 正文高亮样式（6 种变体 + 使用策略） / 7d. 石墨下划线（最常用，本风格标志性标记）](themes/theme-graphite-minimal.md#L236) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-015` | [组件 7 正文高亮样式（6 种变体 + 使用策略） / 7e. 荧光笔效果（偶尔用于长句强调，底部 40% 极浅灰高亮）](themes/theme-graphite-minimal.md#L242) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-016` | [组件 7 正文高亮样式（6 种变体 + 使用策略） / 7f. 橙色下划线（点睛锚点，全篇 ≤3 处含引言卡）](themes/theme-graphite-minimal.md#L248) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-017` | [组件 7 正文高亮样式（6 种变体 + 使用策略） / 7g. 行内代码](themes/theme-graphite-minimal.md#L254) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-018` | [组件 8 引用高亮块（4 种变体） / 8a. 石墨竖条金句引用（视觉焦点最强，核心金句）](themes/theme-graphite-minimal.md#L266) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-019` | [组件 8 引用高亮块（4 种变体） / 8b. 极浅灰底内容引用块（Prompt / 引用内容）](themes/theme-graphite-minimal.md#L278) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-020` | [组件 8 引用高亮块（4 种变体） / 8c. 辅助色竖条轻量旁注（个人吐槽 / 补充说明）](themes/theme-graphite-minimal.md#L293) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-021` | [组件 8 引用高亮块（4 种变体） / 8d. 居中金句分隔（章节间的过渡金句）](themes/theme-graphite-minimal.md#L305) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-022` | [组件 9 提示 / 警示条（3 种变体） / 9a. 石墨竖条提示条（默认，重要提醒 / 核心结论）](themes/theme-graphite-minimal.md#L319) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-023` | [组件 9 提示 / 警示条（3 种变体） / 9b. 橙色竖条提示条（强调，全篇 ≤3 处配额共享）](themes/theme-graphite-minimal.md#L331) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-024` | [组件 9 提示 / 警示条（3 种变体） / 9c. 踩坑提示（极浅灰底，风险 / 注意事项，内容量大时）](themes/theme-graphite-minimal.md#L343) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-025` | [组件 10 内容标签组（STEP / SKILL / TOOL / CASE） / 10a. step-label（教程步骤）](themes/theme-graphite-minimal.md#L362) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-graphite-minimal-026` | [组件 10 内容标签组（STEP / SKILL / TOOL / CASE） / 10b. skill/tool-label（盘点编号标签）](themes/theme-graphite-minimal.md#L378) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-graphite-minimal-027` | [组件 10 内容标签组（STEP / SKILL / TOOL / CASE） / 10c. tool-card（工具 / 条目说明卡，极简线框版）](themes/theme-graphite-minimal.md#L391) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-028` | [组件 11 列表组件 / 11a. ordered-list（石墨圆标数字编号列表）](themes/theme-graphite-minimal.md#L405) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-graphite-minimal-029` | [组件 11 列表组件 / 11b. pill-list（无序要点，石墨圆点前缀 + 说明）](themes/theme-graphite-minimal.md#L424) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-030` | [组件 11 列表组件 / 11c. timeline（时间线 / 递进脉络，访谈经历、案例演进）](themes/theme-graphite-minimal.md#L437) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-031` | [组件 12 数据 / 要点卡片组 / 两列数据卡（极简线框版）](themes/theme-graphite-minimal.md#L458) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-032` | [组件 12 数据 / 要点卡片组 / 三列要点卡（顶部细线版）](themes/theme-graphite-minimal.md#L473) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-033` | [组件 12 数据 / 要点卡片组 / 表格（真实数据表用）](themes/theme-graphite-minimal.md#L495) | 组件/变体 | 已注册 | 通过 | convert-table；convert-tbody；convert-td；convert-th；convert-thead；convert-tr；table-to-flex-rows |
| `theme-graphite-minimal-034` | [组件 13 标签胶囊](themes/theme-graphite-minimal.md#L524) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-035` | [组件 13 标签胶囊](themes/theme-graphite-minimal.md#L530) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-036` | [组件 13 标签胶囊](themes/theme-graphite-minimal.md#L536) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-037` | [组件 14 图片容器](themes/theme-graphite-minimal.md#L546) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-038` | [组件 14 图片容器](themes/theme-graphite-minimal.md#L556) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-039` | [组件 15 END 结尾分割线](themes/theme-graphite-minimal.md#L570) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-040` | [组件 16 尾部作者签名区](themes/theme-graphite-minimal.md#L588) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-graphite-minimal-041` | [完整文章模板骨架](themes/theme-graphite-minimal.md#L607) | 装配示例 | 已注册 | 通过 | 无自动转换 |

## theme-mist-slate.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-mist-slate-001` | [组件 1 全局容器](themes/theme-mist-slate.md#L54) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-002` | [组件 2 封面 cover](themes/theme-mist-slate.md#L72) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-mist-slate-003` | [组件 3 目录 toc](themes/theme-mist-slate.md#L101) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-mist-slate-004` | [组件 4 章节标题 chapter-title](themes/theme-mist-slate.md#L131) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-mist-slate-005` | [组件 5 正文段落 paragraph](themes/theme-mist-slate.md#L161) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-006` | [组件 6 行内样式（9 种 + 使用原则） / 6a. 主色加粗（核心概念、关键结论、品牌名）](themes/theme-mist-slate.md#L173) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-007` | [组件 6 行内样式（9 种 + 使用原则） / 6b. 主色浅底标签](themes/theme-mist-slate.md#L179) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-008` | [组件 6 行内样式（9 种 + 使用原则） / 6c. 强调色渐变高亮（每段不超过 1–2 处）](themes/theme-mist-slate.md#L185) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-009` | [组件 6 行内样式（9 种 + 使用原则） / 6d. 强调色底边（下划线效果）](themes/theme-mist-slate.md#L191) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-010` | [组件 6 行内样式（9 种 + 使用原则） / 6e. 正文关键词下划线（**正文默认标记，逐段使用**）](themes/theme-mist-slate.md#L197) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-011` | [组件 6 行内样式（9 种 + 使用原则） / 6f. 反面色下划线（对比、否定、风险）](themes/theme-mist-slate.md#L203) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-012` | [组件 6 行内样式（9 种 + 使用原则） / 6g. 行内代码](themes/theme-mist-slate.md#L209) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-013` | [组件 6 行内样式（9 种 + 使用原则） / 6h. 获取方式标签](themes/theme-mist-slate.md#L215) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-014` | [组件 6 行内样式（9 种 + 使用原则） / 6i. 删除线（被淘汰的概念）](themes/theme-mist-slate.md#L221) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-015` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7a. step-label（步骤标签）](themes/theme-mist-slate.md#L231) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-mist-slate-016` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7b. case-label（案例标签）](themes/theme-mist-slate.md#L243) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-mist-slate-017` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7c. skill / tool-label（编号标签，可改 TOOL / SKILL / CASE）](themes/theme-mist-slate.md#L255) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-mist-slate-018` | [组件 8 代码 / 命令 / Prompt / 8a. prompt-block（提示词展示）](themes/theme-mist-slate.md#L272) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-019` | [组件 8 代码 / 命令 / Prompt / 8b. cmd-block（单行命令）](themes/theme-mist-slate.md#L281) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-020` | [组件 9 引用与亮点 / 9a. quote-box（引用框）](themes/theme-mist-slate.md#L294) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-021` | [组件 9 引用与亮点 / 9b. oneliner（一句话金句）](themes/theme-mist-slate.md#L304) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-022` | [组件 9 引用与亮点 / 9c. subtitle-highlight（小节标题）](themes/theme-mist-slate.md#L314) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-023` | [组件 9 引用与亮点 / 9d. center-divider（分隔）](themes/theme-mist-slate.md#L322) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-mist-slate-024` | [组件 10 提示与信息 / 10a. warn-tip（踩坑提示，无框）](themes/theme-mist-slate.md#L336) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-025` | [组件 10 提示与信息 / 10b. accent-tip（正向提示，无框）](themes/theme-mist-slate.md#L345) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-026` | [组件 10 提示与信息 / 10c. warning-box（风险框）](themes/theme-mist-slate.md#L354) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-027` | [组件 10 提示与信息 / 10d. info-box（信息框）](themes/theme-mist-slate.md#L362) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-028` | [组件 11 布局组件 / 11a. pill-list（并列要点）](themes/theme-mist-slate.md#L374) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-029` | [组件 11 布局组件 / 11b. flow-cards（三步流程）](themes/theme-mist-slate.md#L384) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-mist-slate-030` | [组件 11 布局组件 / 11c. three-col-cards（三项对比）](themes/theme-mist-slate.md#L408) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-mist-slate-031` | [组件 11 布局组件 / 11d. timeline（时间线，节点形状随族变化）](themes/theme-mist-slate.md#L427) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-mist-slate-032` | [组件 11 布局组件 / 11e. tool-card（工具/说明卡片）](themes/theme-mist-slate.md#L446) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-033` | [组件 11 布局组件 / 11f. table（数据表，表头样式随族变化）](themes/theme-mist-slate.md#L456) | 组件/变体 | 已注册 | 通过 | convert-table；convert-tbody；convert-td；convert-th；convert-thead；convert-tr；table-to-flex-rows |
| `theme-mist-slate-034` | [组件 11 布局组件 / 11g. ordered-list（编号列表）](themes/theme-mist-slate.md#L484) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-mist-slate-035` | [组件 12 媒体组件 / 12a. image（图片容器）](themes/theme-mist-slate.md#L507) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-036` | [组件 12 媒体组件 / 12b. video-card（视频容器）](themes/theme-mist-slate.md#L515) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-mist-slate-037` | [组件 13 结尾组件 / 13a. footer-cta（互动三连区）](themes/theme-mist-slate.md#L537) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-mist-slate-038` | [组件 13 结尾组件 / 13b. brand-card（品牌尾图）](themes/theme-mist-slate.md#L557) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-mist-slate-039` | [完整文章模板骨架](themes/theme-mist-slate.md#L567) | 装配示例 | 已注册 | 通过 | 无自动转换 |

## theme-moyu-green.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-moyu-green-001` | [组件 1 全局容器](themes/theme-moyu-green.md#L58) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-002` | [组件 2 封面 cover-breaking（杂志快讯封面）](themes/theme-moyu-green.md#L78) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-moyu-green-003` | [组件 2 封面 cover-breaking（杂志快讯封面）](themes/theme-moyu-green.md#L125) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-moyu-green-004` | [组件 3 目录 toc-scroll（横向滚动目录）](themes/theme-moyu-green.md#L179) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-005` | [组件 4 章节标题 chapter-title](themes/theme-moyu-green.md#L236) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-moyu-green-006` | [组件 5 正文段落 paragraph](themes/theme-moyu-green.md#L267) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-007` | [组件 6 行内样式（9 种 + 使用原则） / 6a. 绿色加粗（核心概念、关键结论、品牌名/产品名）](themes/theme-moyu-green.md#L281) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-008` | [组件 6 行内样式（9 种 + 使用原则） / 6b. 绿色背景标签](themes/theme-moyu-green.md#L287) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-009` | [组件 6 行内样式（9 种 + 使用原则） / 6c. 黄色渐变高亮（一段话中最想让读者注意的短语，每段不超过 1-2 处）](themes/theme-moyu-green.md#L293) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-010` | [组件 6 行内样式（9 种 + 使用原则） / 6d. 黄色底部高亮（下划线效果）](themes/theme-moyu-green.md#L299) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-011` | [组件 6 行内样式（9 种 + 使用原则） / 6e. 绿色下划线（次要强调，**正文关键词的默认标记**）](themes/theme-moyu-green.md#L305) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-012` | [组件 6 行内样式（9 种 + 使用原则） / 6f. 红色下划线（对比、否定、需要注意的内容）](themes/theme-moyu-green.md#L311) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-013` | [组件 6 行内样式（9 种 + 使用原则） / 6g. 代码标签（行内代码）](themes/theme-moyu-green.md#L317) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-014` | [组件 6 行内样式（9 种 + 使用原则） / 6h. 获取方式标签（黄色背景）](themes/theme-moyu-green.md#L323) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-015` | [组件 6 行内样式（9 种 + 使用原则） / 6i. 删除线灰色（旧的/被淘汰的概念）](themes/theme-moyu-green.md#L329) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-016` | [组件 7 内容标签组（STEP / CASE / SKILL / TOOL） / 7a. step-label（STEP 步骤标签）](themes/theme-moyu-green.md#L347) | 组件/变体 | 已注册 | 通过 | convert-h4；remove-position-gap-float |
| `theme-moyu-green-017` | [组件 7 内容标签组（STEP / CASE / SKILL / TOOL） / 7b. case-label（CASE 案例标签）](themes/theme-moyu-green.md#L363) | 组件/变体 | 已注册 | 通过 | convert-h4；remove-position-gap-float |
| `theme-moyu-green-018` | [组件 7 内容标签组（STEP / CASE / SKILL / TOOL） / 7c. skill-label / tool-label（编号标签）](themes/theme-moyu-green.md#L377) | 组件/变体 | 已注册 | 通过 | convert-h4；remove-position-gap-float |
| `theme-moyu-green-019` | [组件 8 代码/命令/Prompt / 8a. prompt-block（PROMPT 展示块）](themes/theme-moyu-green.md#L396) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-020` | [组件 8 代码/命令/Prompt / 8b. cmd-block（CMD 单行命令块）](themes/theme-moyu-green.md#L405) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-021` | [组件 9 引用与亮点 / 9a. quote-box（灰色虚线引用框）](themes/theme-moyu-green.md#L424) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-022` | [组件 9 引用与亮点 / 9b. oneliner-card（一句话亮点卡片）](themes/theme-moyu-green.md#L438) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-023` | [组件 9 引用与亮点 / 9b. oneliner-card（一句话亮点卡片）](themes/theme-moyu-green.md#L448) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-024` | [组件 9 引用与亮点 / 9b. oneliner-card（一句话亮点卡片）](themes/theme-moyu-green.md#L461) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-025` | [组件 9 引用与亮点 / 9c. subtitle-highlight（小节黄色下划线标题）](themes/theme-moyu-green.md#L474) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-026` | [组件 9 引用与亮点 / 9d. center-divider（居中金句分隔）](themes/theme-moyu-green.md#L484) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-027` | [组件 10 提示与信息 / 10a. warn-tip（踩坑提示）](themes/theme-moyu-green.md#L496) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-028` | [组件 10 提示与信息 / 10b. green-tip（绿色提示）](themes/theme-moyu-green.md#L511) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-029` | [组件 10 提示与信息 / 10c. yellow-warning（黄色警告框）](themes/theme-moyu-green.md#L524) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-030` | [组件 10 提示与信息 / 10d. green-info（绿色信息框）](themes/theme-moyu-green.md#L534) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-031` | [组件 11 布局组件 / 11a. pill-list（绿色胶囊列表）](themes/theme-moyu-green.md#L550) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-032` | [组件 11 布局组件 / 11a. pill-list（绿色胶囊列表）](themes/theme-moyu-green.md#L560) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-033` | [组件 11 布局组件 / 11b. flow-cards（三步横排流程卡片）](themes/theme-moyu-green.md#L573) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-moyu-green-034` | [组件 11 布局组件 / 11c. three-col-cards（三列对比卡片）](themes/theme-moyu-green.md#L617) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-moyu-green-035` | [组件 11 布局组件 / 11d. timeline（时间线列表）](themes/theme-moyu-green.md#L650) | 组件/变体 | 已注册 | 通过 | convert-h4；remove-position-gap-float |
| `theme-moyu-green-036` | [组件 11 布局组件 / 11e. tool-card（工具说明卡片）](themes/theme-moyu-green.md#L683) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-037` | [组件 11 布局组件 / 11e. tool-card（工具说明卡片）](themes/theme-moyu-green.md#L693) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-038` | [组件 11 布局组件 / 11f. table（表格）](themes/theme-moyu-green.md#L708) | 组件/变体 | 已注册 | 通过 | convert-table；convert-tbody；convert-td；convert-th；convert-thead；convert-tr；table-to-flex-rows |
| `theme-moyu-green-039` | [组件 11 布局组件 / 11g. ordered-list（数字编号列表）](themes/theme-moyu-green.md#L738) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-moyu-green-040` | [组件 12 媒体组件 / 12a. image（图片容器）](themes/theme-moyu-green.md#L767) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-041` | [组件 12 媒体组件 / 12b. video-card（视频容器卡片）](themes/theme-moyu-green.md#L775) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-moyu-green-042` | [组件 13 结尾组件 / 13a. footer-cta（互动三连区，即本主题的签名/CTA 区）](themes/theme-moyu-green.md#L797) | 组件/变体 | 已注册 | 通过 | convert-circle；convert-path；convert-polyline；convert-svg；remove-position-gap-float；svg-geometry-to-text-layout |
| `theme-moyu-green-043` | [组件 13 结尾组件 / 13b. brand-card（品牌尾图）](themes/theme-moyu-green.md#L832) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-green-044` | [完整文章模板骨架](themes/theme-moyu-green.md#L844) | 装配示例 | 已注册 | 通过 | 无自动转换 |

## theme-moyu-ticket.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-moyu-ticket-001` | [组件 1 全局容器](themes/theme-moyu-ticket.md#L48) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-ticket-002` | [组件 2 票据封面 ticket-cover](themes/theme-moyu-ticket.md#L73) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-moyu-ticket-003` | [组件 3 章节标题 chapter-title](themes/theme-moyu-ticket.md#L133) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-moyu-ticket-004` | [组件 4 小节标题 subtitle](themes/theme-moyu-ticket.md#L154) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-moyu-ticket-005` | [组件 5 正文段落 paragraph](themes/theme-moyu-ticket.md#L171) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-ticket-006` | [组件 6 文字强调（5 种子样式） / 6a. 绿色加粗 —— 产品名/工具名](themes/theme-moyu-ticket.md#L187) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-ticket-007` | [组件 6 文字强调（5 种子样式） / 6b. 绿色高亮 —— 核心观点/关键数据](themes/theme-moyu-ticket.md#L193) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-ticket-008` | [组件 6 文字强调（5 种子样式） / 6c. 绿色下划线 —— 重要短语（正文关键词的默认标记）](themes/theme-moyu-ticket.md#L199) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-ticket-009` | [组件 6 文字强调（5 种子样式） / 6d. 代码标签 —— 技术名词/模型名/命令](themes/theme-moyu-ticket.md#L205) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-ticket-010` | [组件 6 文字强调（5 种子样式） / 6e. 品牌紫色 —— Claude / Obsidian / Gemini 等 AI 品牌名专用](themes/theme-moyu-ticket.md#L211) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-ticket-011` | [组件 7 Case 标题 case-title](themes/theme-moyu-ticket.md#L225) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-ticket-012` | [组件 8 图片容器 image-ticket](themes/theme-moyu-ticket.md#L239) | 组件/变体 | 已注册 | 通过 | convert-figure |
| `theme-moyu-ticket-013` | [组件 9 结论卡片 conclusion-card](themes/theme-moyu-ticket.md#L257) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-ticket-014` | [组件 10 编号特点列表 numbered-feature-list](themes/theme-moyu-ticket.md#L276) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-ticket-015` | [组件 11 核心观点卡片 key-point-card](themes/theme-moyu-ticket.md#L300) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-ticket-016` | [组件 12 标签组 tag-group](themes/theme-moyu-ticket.md#L325) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-moyu-ticket-017` | [组件 13 结尾互动区 footer-cta（本主题的签名/CTA 区）](themes/theme-moyu-ticket.md#L345) | 组件/变体 | 已注册 | 通过 | convert-circle；convert-path；convert-polygon；convert-svg；remove-position-gap-float；svg-geometry-to-text-layout |
| `theme-moyu-ticket-018` | [组件 14 结束符 end-mark](themes/theme-moyu-ticket.md#L386) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-moyu-ticket-019` | [组件 15 隐藏标记 hidden-mark](themes/theme-moyu-ticket.md#L398) | 组件/变体 | 已注册 | 通过 | convert-mp-style-type；video-to-text-placeholder |
| `theme-moyu-ticket-020` | [完整文章模板骨架](themes/theme-moyu-ticket.md#L414) | 装配示例 | 已注册 | 通过 | 无自动转换 |

## theme-olive-journal.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-olive-journal-001` | [组件 1 全局容器](themes/theme-olive-journal.md#L51) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-olive-journal-002` | [组件 2 头图卡 hero-card](themes/theme-olive-journal.md#L67) | 组件/变体 | 已注册 | 通过 | convert-circle；convert-ellipse；convert-path；convert-svg；remove-position-gap-float；svg-geometry-to-text-layout |
| `theme-olive-journal-003` | [组件 3 章节标题 section-title](themes/theme-olive-journal.md#L120) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-olive-journal-004` | [组件 4 内刊标签条 masthead-minimal-label](themes/theme-olive-journal.md#L146) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-olive-journal-005` | [组件 5 暗色标题条 masthead-black-strip](themes/theme-olive-journal.md#L166) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-olive-journal-006` | [组件 6 期号徽章条 masthead-issue-badge](themes/theme-olive-journal.md#L185) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-olive-journal-007` | [组件 7 步骤内联标题 step-heading-inline](themes/theme-olive-journal.md#L208) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-olive-journal-008` | [组件 8 强调标题 highlight-title](themes/theme-olive-journal.md#L227) | 组件/变体 | 已注册 | 通过 | convert-h3 |
| `theme-olive-journal-009` | [组件 9 前导词标题 kicker-title](themes/theme-olive-journal.md#L243) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-olive-journal-010` | [组件 10 正文段落 richtext-paragraph](themes/theme-olive-journal.md#L263) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-olive-journal-011` | [组件 10 正文段落 richtext-paragraph / 文字强调（5 种子样式，正文段落内使用，一段不叠加超过 2 种）](themes/theme-olive-journal.md#L277) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-olive-journal-012` | [组件 10 正文段落 richtext-paragraph / 文字强调（5 种子样式，正文段落内使用，一段不叠加超过 2 种）](themes/theme-olive-journal.md#L283) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-olive-journal-013` | [组件 10 正文段落 richtext-paragraph / 文字强调（5 种子样式，正文段落内使用，一段不叠加超过 2 种）](themes/theme-olive-journal.md#L289) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-olive-journal-014` | [组件 10 正文段落 richtext-paragraph / 文字强调（5 种子样式，正文段落内使用，一段不叠加超过 2 种）](themes/theme-olive-journal.md#L295) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-olive-journal-015` | [组件 10 正文段落 richtext-paragraph / 文字强调（5 种子样式，正文段落内使用，一段不叠加超过 2 种）](themes/theme-olive-journal.md#L301) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-olive-journal-016` | [组件 11 行内代码段落 inline-code-paragraph](themes/theme-olive-journal.md#L313) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-olive-journal-017` | [组件 12 新旧对照段落 before-after-paragraph](themes/theme-olive-journal.md#L331) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-olive-journal-018` | [组件 13 无序列表 bullet-list-basic](themes/theme-olive-journal.md#L351) | 组件/变体 | 已注册 | 通过 | convert-li；convert-ul；remove-position-gap-float |
| `theme-olive-journal-019` | [组件 14 编者按 editors-note](themes/theme-olive-journal.md#L371) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-olive-journal-020` | [组件 15 重点观点卡 key-point-card](themes/theme-olive-journal.md#L393) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-olive-journal-021` | [组件 16 分割线 divider-solid](themes/theme-olive-journal.md#L411) | 组件/变体 | 已注册 | 通过 | convert-hr |
| `theme-olive-journal-022` | [组件 17 分割点 divider-dots](themes/theme-olive-journal.md#L423) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-olive-journal-023` | [组件 18 通栏图片 media-full-bleed-image](themes/theme-olive-journal.md#L441) | 组件/变体 | 已注册 | 通过 | convert-figure |
| `theme-olive-journal-024` | [组件 19 图片卡 image-card](themes/theme-olive-journal.md#L461) | 组件/变体 | 已注册 | 通过 | convert-figcaption；convert-figure |
| `theme-olive-journal-025` | [组件 20 图表占位卡 chart-card](themes/theme-olive-journal.md#L482) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-olive-journal-026` | [组件 21 对比摘要卡 compare-summary](themes/theme-olive-journal.md#L501) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-olive-journal-027` | [组件 22 精简对照表 compare-table-lite](themes/theme-olive-journal.md#L527) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-olive-journal-028` | [组件 23 流程示意图 flow-diagram](themes/theme-olive-journal.md#L559) | 组件/变体 | 已注册 | 通过 | convert-line；convert-polygon；convert-rect；convert-svg；convert-text；convert-tspan；svg-geometry-to-text-layout |
| `theme-olive-journal-029` | [组件 24 条目列表卡 item-list-card](themes/theme-olive-journal.md#L599) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-olive-journal-030` | [组件 25 常见问题列表 faq-listing](themes/theme-olive-journal.md#L622) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-olive-journal-031` | [组件 26 案例时间线 case-timeline](themes/theme-olive-journal.md#L646) | 组件/变体 | 已注册 | 通过 | convert-h4；remove-position-gap-float |
| `theme-olive-journal-032` | [组件 27 信任墙 summary-logo-wall](themes/theme-olive-journal.md#L681) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-olive-journal-033` | [组件 28 结尾行动区 ending-actions（本主题的签名/CTA 区）](themes/theme-olive-journal.md#L707) | 组件/变体 | 已注册 | 通过 | convert-circle；convert-path；convert-polygon；convert-svg；remove-position-gap-float；svg-geometry-to-text-layout |
| `theme-olive-journal-034` | [组件 29 路线胶囊组 roadmap-pills](themes/theme-olive-journal.md#L744) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-olive-journal-035` | [组件 30 暗色摘要分栏 dark-summary-split](themes/theme-olive-journal.md#L766) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-olive-journal-036` | [组件 31 暗色摘要边框 dark-summary-outline](themes/theme-olive-journal.md#L789) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-olive-journal-037` | [组件 32 摘要横幅条 frontpage-summary-strip](themes/theme-olive-journal.md#L810) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-olive-journal-038` | [组件 33 作者签名条 author-signature](themes/theme-olive-journal.md#L829) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-olive-journal-039` | [组件 34 结尾内容块 ending-content](themes/theme-olive-journal.md#L848) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-olive-journal-040` | [完整文章模板骨架](themes/theme-olive-journal.md#L881) | 装配示例 | 已注册 | 通过 | convert-mp-style-type；video-to-text-placeholder |

## theme-red-white.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-red-white-001` | [组件 1 全局容器](themes/theme-red-white.md#L46) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-002` | [组件 2 开头引言卡片（白底 + 红色阴影光晕）](themes/theme-red-white.md#L64) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-003` | [组件 3 前言导读区域（本文看点，三列目录卡片）](themes/theme-red-white.md#L87) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-004` | [组件 4 章节分割线（红色渐变）](themes/theme-red-white.md#L113) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-005` | [组件 5 章节标题（红底编号标签 + 标题）](themes/theme-red-white.md#L127) | 组件/变体 | 已注册 | 通过 | convert-h3 |
| `theme-red-white-006` | [组件 5 章节标题（红底编号标签 + 标题）](themes/theme-red-white.md#L150) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-007` | [组件 6 正文段落](themes/theme-red-white.md#L162) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-008` | [组件 6 正文段落](themes/theme-red-white.md#L170) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-009` | [组件 6b 子标题（`###` 小节标题）](themes/theme-red-white.md#L186) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-010` | [组件 7 正文高亮样式（5 种变体 + 使用策略） / 7a. 加粗强调](themes/theme-red-white.md#L204) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-011` | [组件 7 正文高亮样式（5 种变体 + 使用策略） / 7a. 加粗强调](themes/theme-red-white.md#L210) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-012` | [组件 7 正文高亮样式（5 种变体 + 使用策略） / 7b. 浅红底深红字标签（核心概念，每篇 2~4 个）](themes/theme-red-white.md#L216) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-013` | [组件 7 正文高亮样式（5 种变体 + 使用策略） / 7c. 浅红背景高亮（次要关键词）](themes/theme-red-white.md#L222) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-014` | [组件 7 正文高亮样式（5 种变体 + 使用策略） / 7d. 淡粉下划线（最常用，本风格标志性标记）](themes/theme-red-white.md#L228) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-015` | [组件 7 正文高亮样式（5 种变体 + 使用策略） / 7e. 荧光笔效果（偶尔用于长句强调）](themes/theme-red-white.md#L234) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-016` | [组件 7 正文高亮样式（5 种变体 + 使用策略） / 7f. 行内代码](themes/theme-red-white.md#L240) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-017` | [组件 8 引用高亮块（3 种变体） / 8a. 粉底左竖条金句引用（视觉焦点最强，核心金句）](themes/theme-red-white.md#L250) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-018` | [组件 8 引用高亮块（3 种变体） / 8b. 浅红背景引用块（Prompt / 引用内容）](themes/theme-red-white.md#L260) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-019` | [组件 8 引用高亮块（3 种变体） / 8c. 灰色左竖条引用（轻量旁注、个人吐槽）](themes/theme-red-white.md#L270) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-020` | [组件 8 引用高亮块（3 种变体） / 8d. 居中金句分隔（章节间的过渡金句）](themes/theme-red-white.md#L280) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-021` | [组件 9 提示 / 警示条 / 9a. 红色提示条（重要提醒、核心结论）](themes/theme-red-white.md#L292) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-022` | [组件 9 提示 / 警示条 / 9b. 踩坑提示（灰底，风险/注意事项）](themes/theme-red-white.md#L302) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-023` | [组件 10 内容标签组（STEP / SKILL / TOOL / CASE） / 10a. step-label（教程步骤）](themes/theme-red-white.md#L321) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-red-white-024` | [组件 10 内容标签组（STEP / SKILL / TOOL / CASE） / 10b. tool-card（工具/条目说明卡）](themes/theme-red-white.md#L337) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-025` | [组件 11 列表组件 / 11a. ordered-list（红色圆标数字编号列表）](themes/theme-red-white.md#L351) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-red-white-026` | [组件 11 列表组件 / 11b. pill-list（无序要点，红点前缀 + 说明）](themes/theme-red-white.md#L370) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-027` | [组件 11 列表组件 / 11c. timeline（时间线 / 递进脉络，访谈经历、案例演进）](themes/theme-red-white.md#L383) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-028` | [组件 12 数据 / 要点卡片组 / 两列版](themes/theme-red-white.md#L404) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-029` | [组件 12 数据 / 要点卡片组 / 三列版](themes/theme-red-white.md#L419) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-030` | [组件 12 数据 / 要点卡片组 / 表格（真实数据表用）](themes/theme-red-white.md#L438) | 组件/变体 | 已注册 | 通过 | convert-table；convert-tbody；convert-td；convert-th；convert-thead；convert-tr；table-to-flex-rows |
| `theme-red-white-031` | [组件 13 标签胶囊](themes/theme-red-white.md#L467) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-032` | [组件 13 标签胶囊](themes/theme-red-white.md#L473) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-033` | [组件 14 图片容器](themes/theme-red-white.md#L481) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-034` | [组件 14 图片容器](themes/theme-red-white.md#L491) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-035` | [组件 15 END 结尾分割线](themes/theme-red-white.md#L503) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-036` | [组件 16 尾部作者签名区](themes/theme-red-white.md#L521) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-red-white-037` | [完整文章模板骨架](themes/theme-red-white.md#L541) | 装配示例 | 已注册 | 通过 | 无自动转换 |

## theme-sakura.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-sakura-001` | [组件 1 全局容器](themes/theme-sakura.md#L54) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-002` | [组件 2 封面 cover](themes/theme-sakura.md#L72) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-sakura-003` | [组件 3 目录 toc](themes/theme-sakura.md#L101) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-sakura-004` | [组件 4 章节标题 chapter-title](themes/theme-sakura.md#L130) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-sakura-005` | [组件 5 正文段落 paragraph](themes/theme-sakura.md#L152) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-006` | [组件 6 行内样式（9 种 + 使用原则） / 6a. 主色加粗（核心概念、关键结论、品牌名）](themes/theme-sakura.md#L164) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-007` | [组件 6 行内样式（9 种 + 使用原则） / 6b. 主色浅底标签](themes/theme-sakura.md#L170) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-008` | [组件 6 行内样式（9 种 + 使用原则） / 6c. 强调色渐变高亮（每段不超过 1–2 处）](themes/theme-sakura.md#L176) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-009` | [组件 6 行内样式（9 种 + 使用原则） / 6d. 强调色底边（下划线效果）](themes/theme-sakura.md#L182) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-010` | [组件 6 行内样式（9 种 + 使用原则） / 6e. 正文关键词下划线（**正文默认标记，逐段使用**）](themes/theme-sakura.md#L188) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-011` | [组件 6 行内样式（9 种 + 使用原则） / 6f. 反面色下划线（对比、否定、风险）](themes/theme-sakura.md#L194) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-012` | [组件 6 行内样式（9 种 + 使用原则） / 6g. 行内代码](themes/theme-sakura.md#L200) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-013` | [组件 6 行内样式（9 种 + 使用原则） / 6h. 获取方式标签](themes/theme-sakura.md#L206) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-014` | [组件 6 行内样式（9 种 + 使用原则） / 6i. 删除线（被淘汰的概念）](themes/theme-sakura.md#L212) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-015` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7a. step-label（步骤标签）](themes/theme-sakura.md#L222) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-sakura-016` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7b. case-label（案例标签）](themes/theme-sakura.md#L234) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-sakura-017` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7c. skill / tool-label（编号标签，可改 TOOL / SKILL / CASE）](themes/theme-sakura.md#L246) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-sakura-018` | [组件 8 代码 / 命令 / Prompt / 8a. prompt-block（提示词展示）](themes/theme-sakura.md#L263) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-019` | [组件 8 代码 / 命令 / Prompt / 8b. cmd-block（单行命令）](themes/theme-sakura.md#L272) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-020` | [组件 9 引用与亮点 / 9a. quote-box（引用框）](themes/theme-sakura.md#L285) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-021` | [组件 9 引用与亮点 / 9b. oneliner（一句话金句）](themes/theme-sakura.md#L296) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-022` | [组件 9 引用与亮点 / 9c. subtitle-highlight（小节标题）](themes/theme-sakura.md#L306) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-023` | [组件 9 引用与亮点 / 9d. center-divider（分隔）](themes/theme-sakura.md#L314) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-024` | [组件 10 提示与信息 / 10a. warn-tip（踩坑提示，无框）](themes/theme-sakura.md#L328) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-025` | [组件 10 提示与信息 / 10b. accent-tip（正向提示，无框）](themes/theme-sakura.md#L337) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-026` | [组件 10 提示与信息 / 10c. warning-box（风险框）](themes/theme-sakura.md#L346) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-027` | [组件 10 提示与信息 / 10d. info-box（信息框）](themes/theme-sakura.md#L354) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-028` | [组件 11 布局组件 / 11a. pill-list（并列要点）](themes/theme-sakura.md#L366) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-029` | [组件 11 布局组件 / 11b. flow-cards（三步流程）](themes/theme-sakura.md#L376) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-sakura-030` | [组件 11 布局组件 / 11c. three-col-cards（三项对比）](themes/theme-sakura.md#L400) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-sakura-031` | [组件 11 布局组件 / 11d. timeline（时间线，节点形状随族变化）](themes/theme-sakura.md#L419) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-sakura-032` | [组件 11 布局组件 / 11e. tool-card（工具/说明卡片）](themes/theme-sakura.md#L438) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-033` | [组件 11 布局组件 / 11f. table（数据表，表头样式随族变化）](themes/theme-sakura.md#L448) | 组件/变体 | 已注册 | 通过 | convert-table；convert-tbody；convert-td；convert-th；convert-thead；convert-tr；table-to-flex-rows |
| `theme-sakura-034` | [组件 11 布局组件 / 11g. ordered-list（编号列表）](themes/theme-sakura.md#L476) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-sakura-035` | [组件 12 媒体组件 / 12a. image（图片容器）](themes/theme-sakura.md#L499) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-036` | [组件 12 媒体组件 / 12b. video-card（视频容器）](themes/theme-sakura.md#L507) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-sakura-037` | [组件 13 结尾组件 / 13a. footer-cta（互动三连区）](themes/theme-sakura.md#L529) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-sakura-038` | [组件 13 结尾组件 / 13b. brand-card（品牌尾图）](themes/theme-sakura.md#L545) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-sakura-039` | [完整文章模板骨架](themes/theme-sakura.md#L555) | 装配示例 | 已注册 | 通过 | 无自动转换 |

## theme-silver-blue.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-silver-blue-001` | [组件 1 全局容器](themes/theme-silver-blue.md#L48) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-002` | [组件 2 封面栏目卡（连载系列头）](themes/theme-silver-blue.md#L62) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-003` | [组件 2b 栏目条（连载期数细线条）](themes/theme-silver-blue.md#L72) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-004` | [组件 3 引言摘要卡（导语，100~200 字）](themes/theme-silver-blue.md#L85) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-005` | [组件 4 开篇金句卡（上下细线 + 大字金句）](themes/theme-silver-blue.md#L98) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-006` | [组件 5 章节标题（水印编号 + 标题 + 细线）](themes/theme-silver-blue.md#L116) | 组件/变体 | 已注册 | 通过 | convert-h3；remove-position-gap-float |
| `theme-silver-blue-007` | [组件 6 章节细线分割](themes/theme-silver-blue.md#L134) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-008` | [组件 7 正文段落（含下划线标记）](themes/theme-silver-blue.md#L146) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-009` | [组件 7 正文段落（含下划线标记）](themes/theme-silver-blue.md#L154) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-010` | [组件 7 正文段落（含下划线标记）](themes/theme-silver-blue.md#L164) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-011` | [组件 7 正文段落（含下划线标记）](themes/theme-silver-blue.md#L172) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-012` | [组件 8 行内强调（4 种变体 + 使用策略）](themes/theme-silver-blue.md#L186) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-013` | [组件 8 行内强调（4 种变体 + 使用策略）](themes/theme-silver-blue.md#L192) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-014` | [组件 8 行内强调（4 种变体 + 使用策略）](themes/theme-silver-blue.md#L198) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-015` | [组件 8 行内强调（4 种变体 + 使用策略）](themes/theme-silver-blue.md#L204) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-016` | [组件 8 行内强调（4 种变体 + 使用策略）](themes/theme-silver-blue.md#L210) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-017` | [组件 9 引用块（3 种变体）](themes/theme-silver-blue.md#L220) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-018` | [组件 9 引用块（3 种变体）](themes/theme-silver-blue.md#L230) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-019` | [组件 9 引用块（3 种变体）](themes/theme-silver-blue.md#L239) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-020` | [组件 10 提示 / 警示条（2 种变体）](themes/theme-silver-blue.md#L251) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-021` | [组件 10 提示 / 警示条（2 种变体）](themes/theme-silver-blue.md#L262) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-022` | [组件 11 数据表格（淡蓝表头）](themes/theme-silver-blue.md#L277) | 组件/变体 | 已注册 | 通过 | convert-table；convert-tbody；convert-td；convert-th；convert-thead；convert-tr；table-to-flex-rows |
| `theme-silver-blue-023` | [组件 12 指标 / 数据卡](themes/theme-silver-blue.md#L308) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-024` | [组件 12 指标 / 数据卡](themes/theme-silver-blue.md#L327) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-025` | [组件 12 指标 / 数据卡](themes/theme-silver-blue.md#L342) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-026` | [组件 13 列表组件](themes/theme-silver-blue.md#L355) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-027` | [组件 13 列表组件](themes/theme-silver-blue.md#L367) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-028` | [组件 13 列表组件](themes/theme-silver-blue.md#L378) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-029` | [组件 13 列表组件](themes/theme-silver-blue.md#L390) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-030` | [组件 13 列表组件](themes/theme-silver-blue.md#L399) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-031` | [组件 14 图片 / 待补素材](themes/theme-silver-blue.md#L420) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-032` | [组件 14 图片 / 待补素材](themes/theme-silver-blue.md#L435) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-033` | [组件 16 结尾总结卡（本篇小结）](themes/theme-silver-blue.md#L453) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-034` | [组件 17 下期预告条](themes/theme-silver-blue.md#L466) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-035` | [组件 18 END 分割线](themes/theme-silver-blue.md#L477) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-036` | [组件 19 尾部作者签名区（仅末尾一处）](themes/theme-silver-blue.md#L495) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-037` | [组件 20 标签胶囊](themes/theme-silver-blue.md#L516) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-038` | [组件 20 标签胶囊](themes/theme-silver-blue.md#L522) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-silver-blue-039` | [完整文章模板骨架](themes/theme-silver-blue.md#L530) | 装配示例 | 已注册 | 通过 | 无自动转换 |

## theme-tundra-clay.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-tundra-clay-001` | [组件 1 全局容器](themes/theme-tundra-clay.md#L54) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-002` | [组件 2 封面 cover](themes/theme-tundra-clay.md#L72) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-tundra-clay-003` | [组件 3 目录 toc](themes/theme-tundra-clay.md#L102) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-004` | [组件 4 章节标题 chapter-title](themes/theme-tundra-clay.md#L129) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-tundra-clay-005` | [组件 5 正文段落 paragraph](themes/theme-tundra-clay.md#L153) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-006` | [组件 6 行内样式（9 种 + 使用原则） / 6a. 主色加粗（核心概念、关键结论、品牌名）](themes/theme-tundra-clay.md#L165) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-007` | [组件 6 行内样式（9 种 + 使用原则） / 6b. 主色浅底标签](themes/theme-tundra-clay.md#L171) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-008` | [组件 6 行内样式（9 种 + 使用原则） / 6c. 强调色渐变高亮（每段不超过 1–2 处）](themes/theme-tundra-clay.md#L177) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-009` | [组件 6 行内样式（9 种 + 使用原则） / 6d. 强调色底边（下划线效果）](themes/theme-tundra-clay.md#L183) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-010` | [组件 6 行内样式（9 种 + 使用原则） / 6e. 正文关键词下划线（**正文默认标记，逐段使用**）](themes/theme-tundra-clay.md#L189) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-011` | [组件 6 行内样式（9 种 + 使用原则） / 6f. 反面色下划线（对比、否定、风险）](themes/theme-tundra-clay.md#L195) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-012` | [组件 6 行内样式（9 种 + 使用原则） / 6g. 行内代码](themes/theme-tundra-clay.md#L201) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-013` | [组件 6 行内样式（9 种 + 使用原则） / 6h. 获取方式标签](themes/theme-tundra-clay.md#L207) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-014` | [组件 6 行内样式（9 种 + 使用原则） / 6i. 删除线（被淘汰的概念）](themes/theme-tundra-clay.md#L213) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-015` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7a. step-label（步骤标签）](themes/theme-tundra-clay.md#L223) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-tundra-clay-016` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7b. case-label（案例标签）](themes/theme-tundra-clay.md#L235) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-tundra-clay-017` | [组件 7 内容标签组（STEP / CASE / TOOL） / 7c. skill / tool-label（编号标签，可改 TOOL / SKILL / CASE）](themes/theme-tundra-clay.md#L247) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-tundra-clay-018` | [组件 8 代码 / 命令 / Prompt / 8a. prompt-block（提示词展示）](themes/theme-tundra-clay.md#L264) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-019` | [组件 8 代码 / 命令 / Prompt / 8b. cmd-block（单行命令）](themes/theme-tundra-clay.md#L273) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-020` | [组件 9 引用与亮点 / 9a. quote-box（引用框）](themes/theme-tundra-clay.md#L286) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-021` | [组件 9 引用与亮点 / 9b. oneliner（一句话金句）](themes/theme-tundra-clay.md#L297) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-022` | [组件 9 引用与亮点 / 9c. subtitle-highlight（小节标题）](themes/theme-tundra-clay.md#L307) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-023` | [组件 9 引用与亮点 / 9d. center-divider（分隔）](themes/theme-tundra-clay.md#L315) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-024` | [组件 10 提示与信息 / 10a. warn-tip（踩坑提示，无框）](themes/theme-tundra-clay.md#L327) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-025` | [组件 10 提示与信息 / 10b. accent-tip（正向提示，无框）](themes/theme-tundra-clay.md#L336) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-026` | [组件 10 提示与信息 / 10c. warning-box（风险框）](themes/theme-tundra-clay.md#L345) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-027` | [组件 10 提示与信息 / 10d. info-box（信息框）](themes/theme-tundra-clay.md#L353) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-028` | [组件 11 布局组件 / 11a. pill-list（并列要点）](themes/theme-tundra-clay.md#L365) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-029` | [组件 11 布局组件 / 11b. flow-cards（三步流程）](themes/theme-tundra-clay.md#L375) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-tundra-clay-030` | [组件 11 布局组件 / 11c. three-col-cards（三项对比）](themes/theme-tundra-clay.md#L399) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-tundra-clay-031` | [组件 11 布局组件 / 11d. timeline（时间线，节点形状随族变化）](themes/theme-tundra-clay.md#L418) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-tundra-clay-032` | [组件 11 布局组件 / 11e. tool-card（工具/说明卡片）](themes/theme-tundra-clay.md#L437) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-033` | [组件 11 布局组件 / 11f. table（数据表，表头样式随族变化）](themes/theme-tundra-clay.md#L447) | 组件/变体 | 已注册 | 通过 | convert-table；convert-tbody；convert-td；convert-th；convert-thead；convert-tr；table-to-flex-rows |
| `theme-tundra-clay-034` | [组件 11 布局组件 / 11g. ordered-list（编号列表）](themes/theme-tundra-clay.md#L475) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-tundra-clay-035` | [组件 12 媒体组件 / 12a. image（图片容器）](themes/theme-tundra-clay.md#L498) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-036` | [组件 12 媒体组件 / 12b. video-card（视频容器）](themes/theme-tundra-clay.md#L506) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-tundra-clay-037` | [组件 13 结尾组件 / 13a. footer-cta（互动三连区）](themes/theme-tundra-clay.md#L528) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-tundra-clay-038` | [组件 13 结尾组件 / 13b. brand-card（品牌尾图）](themes/theme-tundra-clay.md#L546) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-tundra-clay-039` | [完整文章模板骨架](themes/theme-tundra-clay.md#L556) | 装配示例 | 已注册 | 通过 | 无自动转换 |

## theme-zen-whitespace.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-zen-whitespace-001` | [组件 1 全局容器](themes/theme-zen-whitespace.md#L49) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-002` | [组件 2 开头引言卡片（纯白 + 居中细线上下边 + 衬线大字金句）](themes/theme-zen-whitespace.md#L63) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-003` | [组件 3 前言导读区域（极简目录）](themes/theme-zen-whitespace.md#L82) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-004` | [组件 4 章节分割线（1px 极细线，超大留白）](themes/theme-zen-whitespace.md#L112) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-005` | [组件 5 章节标题组件（小号墨绿英文 + 大号衬线中文 + 短细线）](themes/theme-zen-whitespace.md#L126) | 组件/变体 | 已注册 | 通过 | convert-h3 |
| `theme-zen-whitespace-006` | [组件 5 章节标题组件（小号墨绿英文 + 大号衬线中文 + 短细线）](themes/theme-zen-whitespace.md#L145) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-007` | [组件 6 正文段落](themes/theme-zen-whitespace.md#L159) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-008` | [组件 6 正文段落](themes/theme-zen-whitespace.md#L167) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-009` | [组件 7 正文高亮样式（4 种变体 + 使用策略） / 7a. 加粗强调](themes/theme-zen-whitespace.md#L198) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-010` | [组件 7 正文高亮样式（4 种变体 + 使用策略） / 7a. 加粗强调](themes/theme-zen-whitespace.md#L203) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-011` | [组件 7 正文高亮样式（4 种变体 + 使用策略） / 7b. 浅墨绿底深字标签](themes/theme-zen-whitespace.md#L211) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-012` | [组件 7 正文高亮样式（4 种变体 + 使用策略） / 7d. 低饱和墨绿下划线 —— 最常用](themes/theme-zen-whitespace.md#L223) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-013` | [组件 7 正文高亮样式（4 种变体 + 使用策略） / 7d. 低饱和墨绿下划线 —— 最常用](themes/theme-zen-whitespace.md#L229) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-014` | [组件 7 正文高亮样式（4 种变体 + 使用策略） / 7e. 极浅墨绿荧光笔效果](themes/theme-zen-whitespace.md#L243) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-015` | [组件 8 引用块（3 种变体） / 8a. 居中衬线大字引用（核心金句，视觉焦点最强）](themes/theme-zen-whitespace.md#L255) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-016` | [组件 8 引用块（3 种变体） / 8b. 左竖条轻量引用（次要旁注 / 补充说明）](themes/theme-zen-whitespace.md#L267) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-017` | [组件 8 引用块（3 种变体） / 8c. 极细线旁注（最轻量，几乎无存在感）](themes/theme-zen-whitespace.md#L279) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-018` | [组件 9 提示块（左竖条 + 小标签 + 大留白）](themes/theme-zen-whitespace.md#L293) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-019` | [组件 10 图片容器](themes/theme-zen-whitespace.md#L308) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-020` | [组件 10 图片容器](themes/theme-zen-whitespace.md#L318) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-021` | [组件 11 加粗结论段落](themes/theme-zen-whitespace.md#L333) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-022` | [组件 11 加粗结论段落](themes/theme-zen-whitespace.md#L341) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-023` | [组件 12 数据/要点卡片组 / 两列版（用细线边框替代色块）](themes/theme-zen-whitespace.md#L353) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-024` | [组件 12 数据/要点卡片组 / 要点列表版（竖排，细线分隔）](themes/theme-zen-whitespace.md#L368) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-025` | [组件 13 标签胶囊 / 浅墨绿底深字（默认）](themes/theme-zen-whitespace.md#L391) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-026` | [组件 13 标签胶囊 / 细线描边（轻量，更透气）](themes/theme-zen-whitespace.md#L397) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-027` | [组件 14 END 结尾分割线](themes/theme-zen-whitespace.md#L407) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-028` | [组件 15 尾部作者签名区](themes/theme-zen-whitespace.md#L423) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zen-whitespace-029` | [完整文章模板骨架](themes/theme-zen-whitespace.md#L440) | 装配示例 | 已注册 | 通过 | 无自动转换 |

## theme-zhici-qinglv.md

| 调用 ID | 原始组件或变体 | 类型 | 状态 | 实测渲染 | 实际转换/限制 |
|---|---|---|---|---|---|
| `theme-zhici-qinglv-001` | [组件 1 全局容器](themes/theme-zhici-qinglv.md#L57) | 装配示例 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-002` | [组件 2 封面 cover-breaking（杂志快讯封面）](themes/theme-zhici-qinglv.md#L77) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-zhici-qinglv-003` | [组件 2 封面 cover-breaking（杂志快讯封面）](themes/theme-zhici-qinglv.md#L124) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-zhici-qinglv-004` | [组件 3 目录 toc-scroll（横向滚动目录）](themes/theme-zhici-qinglv.md#L178) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-005` | [组件 4 章节标题 chapter-title](themes/theme-zhici-qinglv.md#L235) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-zhici-qinglv-006` | [组件 5 正文段落 paragraph](themes/theme-zhici-qinglv.md#L266) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-007` | [组件 6 行内样式（9 种 + 使用原则） / 6a. 绿色加粗（核心概念、关键结论、品牌名/产品名）](themes/theme-zhici-qinglv.md#L280) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-008` | [组件 6 行内样式（9 种 + 使用原则） / 6b. 绿色背景标签](themes/theme-zhici-qinglv.md#L286) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-009` | [组件 6 行内样式（9 种 + 使用原则） / 6c. 黄色渐变高亮（一段话中最想让读者注意的短语，每段不超过 1-2 处）](themes/theme-zhici-qinglv.md#L292) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-010` | [组件 6 行内样式（9 种 + 使用原则） / 6d. 黄色底部高亮（下划线效果）](themes/theme-zhici-qinglv.md#L298) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-011` | [组件 6 行内样式（9 种 + 使用原则） / 6e. 绿色下划线（次要强调，**正文关键词的默认标记**）](themes/theme-zhici-qinglv.md#L304) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-012` | [组件 6 行内样式（9 种 + 使用原则） / 6f. 红色下划线（对比、否定、需要注意的内容）](themes/theme-zhici-qinglv.md#L310) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-013` | [组件 6 行内样式（9 种 + 使用原则） / 6g. 代码标签（行内代码）](themes/theme-zhici-qinglv.md#L316) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-014` | [组件 6 行内样式（9 种 + 使用原则） / 6h. 获取方式标签（黄色背景）](themes/theme-zhici-qinglv.md#L322) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-015` | [组件 6 行内样式（9 种 + 使用原则） / 6i. 删除线灰色（旧的/被淘汰的概念）](themes/theme-zhici-qinglv.md#L328) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-016` | [组件 7 内容标签组（STEP / CASE / SKILL / TOOL） / 7a. step-label（STEP 步骤标签）](themes/theme-zhici-qinglv.md#L346) | 组件/变体 | 已注册 | 通过 | convert-h4；remove-position-gap-float |
| `theme-zhici-qinglv-017` | [组件 7 内容标签组（STEP / CASE / SKILL / TOOL） / 7b. case-label（CASE 案例标签）](themes/theme-zhici-qinglv.md#L362) | 组件/变体 | 已注册 | 通过 | convert-h4；remove-position-gap-float |
| `theme-zhici-qinglv-018` | [组件 7 内容标签组（STEP / CASE / SKILL / TOOL） / 7c. skill-label / tool-label（编号标签）](themes/theme-zhici-qinglv.md#L376) | 组件/变体 | 已注册 | 通过 | convert-h4；remove-position-gap-float |
| `theme-zhici-qinglv-019` | [组件 8 代码/命令/Prompt / 8a. prompt-block（PROMPT 展示块）](themes/theme-zhici-qinglv.md#L395) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-020` | [组件 8 代码/命令/Prompt / 8b. cmd-block（CMD 单行命令块）](themes/theme-zhici-qinglv.md#L404) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-021` | [组件 9 引用与亮点 / 9a. quote-box（灰色虚线引用框）](themes/theme-zhici-qinglv.md#L423) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-022` | [组件 9 引用与亮点 / 9b. oneliner-card（一句话亮点卡片）](themes/theme-zhici-qinglv.md#L437) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-023` | [组件 9 引用与亮点 / 9b. oneliner-card（一句话亮点卡片）](themes/theme-zhici-qinglv.md#L447) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-024` | [组件 9 引用与亮点 / 9b. oneliner-card（一句话亮点卡片）](themes/theme-zhici-qinglv.md#L460) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-025` | [组件 9 引用与亮点 / 9c. subtitle-highlight（小节黄色下划线标题）](themes/theme-zhici-qinglv.md#L473) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-026` | [组件 9 引用与亮点 / 9d. center-divider（居中金句分隔）](themes/theme-zhici-qinglv.md#L483) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-027` | [组件 10 提示与信息 / 10a. warn-tip（踩坑提示）](themes/theme-zhici-qinglv.md#L495) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-028` | [组件 10 提示与信息 / 10b. green-tip（绿色提示）](themes/theme-zhici-qinglv.md#L510) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-029` | [组件 10 提示与信息 / 10c. yellow-warning（黄色警告框）](themes/theme-zhici-qinglv.md#L523) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-030` | [组件 10 提示与信息 / 10d. green-info（绿色信息框）](themes/theme-zhici-qinglv.md#L533) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-031` | [组件 11 布局组件 / 11a. pill-list（绿色胶囊列表）](themes/theme-zhici-qinglv.md#L549) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-032` | [组件 11 布局组件 / 11a. pill-list（绿色胶囊列表）](themes/theme-zhici-qinglv.md#L559) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-033` | [组件 11 布局组件 / 11b. flow-cards（三步横排流程卡片）](themes/theme-zhici-qinglv.md#L572) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-zhici-qinglv-034` | [组件 11 布局组件 / 11c. three-col-cards（三列对比卡片）](themes/theme-zhici-qinglv.md#L616) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-zhici-qinglv-035` | [组件 11 布局组件 / 11d. timeline（时间线列表）](themes/theme-zhici-qinglv.md#L649) | 组件/变体 | 已注册 | 通过 | convert-h4；remove-position-gap-float |
| `theme-zhici-qinglv-036` | [组件 11 布局组件 / 11e. tool-card（工具说明卡片）](themes/theme-zhici-qinglv.md#L682) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-037` | [组件 11 布局组件 / 11e. tool-card（工具说明卡片）](themes/theme-zhici-qinglv.md#L692) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-038` | [组件 11 布局组件 / 11f. table（表格）](themes/theme-zhici-qinglv.md#L707) | 组件/变体 | 已注册 | 通过 | convert-table；convert-tbody；convert-td；convert-th；convert-thead；convert-tr；table-to-flex-rows |
| `theme-zhici-qinglv-039` | [组件 11 布局组件 / 11g. ordered-list（数字编号列表）](themes/theme-zhici-qinglv.md#L737) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-zhici-qinglv-040` | [组件 12 媒体组件 / 12a. image（图片容器）](themes/theme-zhici-qinglv.md#L766) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-041` | [组件 12 媒体组件 / 12b. video-card（视频容器卡片）](themes/theme-zhici-qinglv.md#L774) | 组件/变体 | 已注册 | 通过 | remove-position-gap-float |
| `theme-zhici-qinglv-042` | [组件 13 结尾组件 / 13a. footer-cta（互动三连区，即本主题的签名/CTA 区）](themes/theme-zhici-qinglv.md#L796) | 组件/变体 | 已注册 | 通过 | convert-circle；convert-path；convert-polyline；convert-svg；remove-position-gap-float；svg-geometry-to-text-layout |
| `theme-zhici-qinglv-043` | [组件 13 结尾组件 / 13b. brand-card（品牌尾图）](themes/theme-zhici-qinglv.md#L831) | 组件/变体 | 已注册 | 通过 | 无自动转换 |
| `theme-zhici-qinglv-044` | [完整文章模板骨架](themes/theme-zhici-qinglv.md#L843) | 装配示例 | 已注册 | 通过 | 无自动转换 |
