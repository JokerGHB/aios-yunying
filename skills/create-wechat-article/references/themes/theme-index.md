# 17 套主题组件索引

每套主题由 `build_article.py` 中的主题 token 与版式 profile 驱动；下列组件库提供对应的封面、章节、目录、强调、卡片及文章骨架设计细则。生成时读取所选主题的组件库，并以 profile 已支持的 `paragraphs[].kind` 映射组件。组件库中的 HTML 仅作为视觉规范参考，不直接复制未经本地检查的片段。

| 主题值 | 名称 | 版式特点 | 组件库 |
|---|---|---|---|
| `onlygreen` | 只此青绿 | 东方杂志、卡片密集、标签化章节 | [theme-zhici-qinglv.md](theme-zhici-qinglv.md) |
| `green-fishing` | 摸鱼绿 | 绿色杂志、教程信息卡、快讯章节 | [theme-moyu-green.md](theme-moyu-green.md) |
| `red-white` | 红白色系 | 经典编辑、克制红色锚点、引言卡 | [theme-red-white.md](theme-red-white.md) |
| `graphite-minimal` | 石墨极简风 | 灰阶、超大编号、细线与留白 | [theme-graphite-minimal.md](theme-graphite-minimal.md) |
| `留白禅意` | 留白禅意风 | 衬线金句、居中、极简细线 | [theme-zen-whitespace.md](theme-zen-whitespace.md) |
| `green-review` | 摸鱼票据风 | 票据纸感、硬阴影、编号与评分 | [theme-moyu-ticket.md](theme-moyu-ticket.md) |
| `olive-notes` | 橄榄手记 | 编辑部内刊、分节眉题、橙色点睛 | [theme-olive-journal.md](theme-olive-journal.md) |
| `silver-blue` | 银蓝智识 | 银灰文档、淡蓝表格、水印编号 | [theme-silver-blue.md](theme-silver-blue.md) |
| `deep-blue-tech` | 深蓝科技 | 深蓝科技、方案卡、终端式提示 | [theme-deep-blue-tech.md](theme-deep-blue-tech.md) |
| `theme-mist-slate` | 雾霭蓝灰 | 直角编辑、超大编号、白皮书层级 | [theme-mist-slate.md](theme-mist-slate.md) |
| `theme-tundra-clay` | 苔原土褐 | 直角田野笔记、双细线、纸感 | [theme-tundra-clay.md](theme-tundra-clay.md) |
| `theme-sakura` | 樱花粉白 | 圆角卡片、宋体标题、草绿平衡 | [theme-sakura.md](theme-sakura.md) |
| `theme-dusty-rose` | 豆沙玫瑰 | 圆角访谈卡、雾蓝副色、温和留白 | [theme-dusty-rose.md](theme-dusty-rose.md) |
| `theme-electric-indigo` | 电光靛黄 | 靛蓝实色块、黄色综合强调、快节奏 | [theme-electric-indigo.md](theme-electric-indigo.md) |
| `theme-cyber-neon` | 赛博朋克 | 深底霓虹、等宽标签、技术提示卡 | [theme-cyber-neon.md](theme-cyber-neon.md) |
| `theme-cinnabar-paper` | 朱砂宣纸 | 米底宋体、居中对称、双细线印刷感 | [theme-cinnabar-paper.md](theme-cinnabar-paper.md) |
| `theme-dusty-plum` | 雾紫文艺 | 居中衬线、慢节奏、暖铜点缀 | [theme-dusty-plum.md](theme-dusty-plum.md) |

通用代码、图片/GIF 与待补素材样式见 [common-components.md](common-components.md)。主题说明中的 `div`、`style` 标签、class/id、定位、grid、gap 等写法不适用于本技能正文；渲染器只输出本地 HTML 检查器允许的内联样式和标签。

## 渲染效果基准

摸鱼绿以 `../samples/组件库样本册_摸鱼绿.html` 为直接视觉参考。其他主题借鉴其内容层次、主次对比、卡片分工和留白节奏，仍保留自身版式profile与主题色，不统一染绿或统一改为圆角。引用、判断、流程和提示需根据语义选用，不将普通段落全部卡片化。普通正文维持14px、首行2em；不照搬样本正文15px、强制下划线、固定品牌及点赞结尾。样本的复杂定位与页面外壳不进入公众号正文。

运行 `python3 scripts/preview_theme_components.py --output /absolute/path/主题组件对照.html` 可生成17套主题使用同一组内容的真实渲染对照；该页面用于检查组件，不是文章交付物。
