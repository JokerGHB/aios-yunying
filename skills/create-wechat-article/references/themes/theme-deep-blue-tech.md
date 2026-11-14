# 深蓝科技（theme-deep-blue-tech）

深蓝白科技风主题：白底为主，深海军蓝为骨架色，亮蓝点睛，浅蓝做衬底与分隔。编号章节 + 深色金句卡 + 终端查询卡是本主题的标志性组件，整体气质理性、克制、系统感强，适合 B 端产品方案、行业方法论与深度分析类文章。

## 一、设计变量速查表

| 变量 | 值 |
|------|------|
| 主色 PRIMARY | `#0B3D91` |
| 深色底 NAVY（深色卡） | `#082A5E` |
| 渐变（深色卡/刊头/CTA） | `linear-gradient(135deg,#082A5E 0%,#0B3D91 55%,#1E5FD0 100%)` |
| 亮蓝强调 ACCENT | `#2563EB` |
| 浅蓝衬底 TINT | `#EEF4FF` |
| 浅蓝边框 BORDER | `#C9DBF7` |
| 装饰浅蓝 LIGHT | `#9DC1F5` |
| 辅助浅蓝（深色卡内文字） | `#7FA3E8` / `#C9DBF7` |
| 标题色 TITLE | `#122B5C` |
| 正文色 TEXT | `#3A4356` |
| 辅灰 MUTED | `#8A94A6` |
| 分割线 | `#E3EAF5` |
| 圆角 | 卡片 `10~14px`，药丸 `999px`，小方标 `4~6px` |
| 阴影 | 轻阴影 `0 2px 8px rgba(11,61,145,0.06)`；深色卡 `0 4px 16px rgba(11,61,145,0.2)` |
| 字体偏好 | `system` |
| 正文下划线 CSS | `border-bottom:2px solid #9DC1F5;font-weight:600;color:#122B5C;` |
| 正文字号 | 15px，行高 1.9，两端对齐 |

## 二、各组件完整 HTML

### 刊头组

<!-- 组件：刊头主视觉卡 -->
<section style="margin:0 0 20px 0;background:linear-gradient(135deg,#082A5E 0%,#0B3D91 55%,#1E5FD0 100%);border-radius:14px;padding:30px 24px 26px;box-shadow:0 4px 16px rgba(11,61,145,0.2);">
<p style="margin:0 0 12px 0;font-size:12px;color:#9DC1F5;letter-spacing:3px;text-align:center;"><span leaf="">栏目英文标签占位</span></p>
<p style="margin:0 0 12px 0;font-size:20px;font-weight:700;color:#FFFFFF;line-height:1.6;text-align:center;"><span leaf="">文章主标题占位</span></p>
<section style="margin:0 auto 12px;width:36px;height:2px;background:#5B8BF0;"><span leaf=""><br></span></section>
<p style="margin:0;font-size:13px;color:#C9DBF7;line-height:1.7;text-align:center;"><span leaf="">副标题说明占位：一句话讲清主题定位</span></p>
</section>

<!-- 组件：标签信息条 -->
<section style="margin:0 0 20px 0;padding:0 4px;text-align:center;">
<p style="margin:0;"><span style="display:inline-block;margin:0 4px 8px;padding:4px 14px;background:#EEF4FF;border:1px solid #C9DBF7;border-radius:999px;font-size:12px;color:#0B3D91;"><span leaf="">标签占位一</span></span><span style="display:inline-block;margin:0 4px 8px;padding:4px 14px;background:#EEF4FF;border:1px solid #C9DBF7;border-radius:999px;font-size:12px;color:#0B3D91;"><span leaf="">标签占位二</span></span><span style="display:inline-block;margin:0 4px 8px;padding:4px 14px;background:#EEF4FF;border:1px solid #C9DBF7;border-radius:999px;font-size:12px;color:#0B3D91;"><span leaf="">标签占位三</span></span></p>
</section>

<!-- 组件：导读卡 -->
<section style="margin:0 0 24px 0;background:#FFFFFF;border:1px solid #C9DBF7;border-radius:12px;padding:18px 18px 8px;box-shadow:0 2px 8px rgba(11,61,145,0.06);">
<p style="margin:0 0 12px 0;"><span leaf="" style="display:inline-block;background:#0B3D91;color:#FFFFFF;font-size:12px;padding:3px 12px;border-radius:999px;letter-spacing:2px;">本期看点</span></p>
<p style="margin:0 0 10px 0;font-size:14px;color:#3A4356;line-height:1.8;"><span leaf="" style="color:#2563EB;font-weight:700;margin-right:8px;">01</span><span leaf="">核心看点占位：三款产品如何分工协作</span></p>
<p style="margin:0 0 10px 0;font-size:14px;color:#3A4356;line-height:1.8;"><span leaf="" style="color:#2563EB;font-weight:700;margin-right:8px;">02</span><span leaf="">核心看点占位：一个完整场景的全链路演示</span></p>
<p style="margin:0 0 10px 0;font-size:14px;color:#3A4356;line-height:1.8;"><span leaf="" style="color:#2563EB;font-weight:700;margin-right:8px;">03</span><span leaf="">核心看点占位：不同层级能拿到的价值</span></p>
</section>

### 章节标题组

<!-- 组件：编号章节标题 -->
<section style="margin:28px 0 18px 0;">
<p style="margin:0 0 6px 0;font-size:12px;color:#9DC1F5;letter-spacing:3px;"><span leaf="">章节英文标签占位</span></p>
<p style="margin:0;font-size:18px;font-weight:700;color:#122B5C;line-height:1.5;"><span leaf="" style="color:#0B3D91;font-size:22px;font-weight:800;margin-right:10px;">01</span><span leaf="">章节标题占位</span></p>
<section style="margin:12px 0 0 0;height:3px;background:linear-gradient(90deg,#0B3D91 0%,#9DC1F5 55%,rgba(255,255,255,0) 100%);border-radius:2px;"><span leaf=""><br></span></section>
</section>

<!-- 组件：结语章节标题 -->
<section style="margin:28px 0 18px 0;">
<p style="margin:0 0 6px 0;font-size:12px;color:#9DC1F5;letter-spacing:3px;"><span leaf="">章节英文标签占位</span></p>
<p style="margin:0;font-size:18px;font-weight:700;color:#122B5C;line-height:1.5;"><span leaf="" style="color:#2563EB;font-size:22px;font-weight:800;margin-right:10px;">∞</span><span leaf="">结语章节标题占位</span></p>
<section style="margin:12px 0 0 0;height:3px;background:linear-gradient(90deg,#2563EB 0%,#9DC1F5 55%,rgba(255,255,255,0) 100%);border-radius:2px;"><span leaf=""><br></span></section>
</section>

<!-- 组件：左竖条小节标题 -->
<section style="margin:22px 0 14px 0;padding:0 0 0 12px;border-left:4px solid #2563EB;">
<p style="margin:0;font-size:16px;font-weight:700;color:#122B5C;line-height:1.6;"><span leaf="">小节标题占位</span></p>
</section>

<!-- 组件：药丸小节标题 -->
<p style="margin:20px 0 14px 0;"><span leaf="" style="display:inline-block;background:linear-gradient(90deg,#0B3D91,#1E5FD0);color:#FFFFFF;font-size:14px;font-weight:600;padding:6px 18px;border-radius:999px;">小节标题占位</span></p>

### 正文组

<!-- 组件：正文段落 -->
<p style="margin:0 0 16px 0;font-size:15px;color:#3A4356;line-height:1.9;letter-spacing:0.5px;text-align:justify;"><span leaf="">正文段落占位，每段挑选一到三个最重要的短语做下划线标记，优先标核心观点、结论、关键数据与专有名词。</span></p>

<!-- 组件：关键词下划线 -->
<span leaf="" style="border-bottom:2px solid #9DC1F5;font-weight:600;color:#122B5C;">关键词占位</span>

<!-- 组件：深蓝加粗 -->
<strong style="color:#0B3D91;"><span leaf="">重点文字占位</span></strong>

<!-- 组件：高亮标记 -->
<span leaf="" style="background:linear-gradient(180deg,rgba(0,0,0,0) 55%,#C9DBF7 55%);color:#122B5C;font-weight:600;">高亮文字占位</span>

<!-- 组件：行内代码 -->
<span leaf="" style="background:#EEF4FF;border:1px solid #C9DBF7;border-radius:4px;padding:1px 6px;color:#0B3D91;font-size:13px;">code占位</span>

<!-- 组件：强调段落卡 -->
<section style="margin:0 0 16px 0;background:#EEF4FF;border-left:4px solid #0B3D91;border-radius:0 10px 10px 0;padding:14px 16px;">
<p style="margin:0;font-size:14px;color:#122B5C;line-height:1.9;text-align:justify;"><span leaf="">重点说明占位：这里放需要突出强调的结论句、阶段小结或转折句。</span></p>
</section>

### 引用与提示组

<!-- 组件：深色金句卡 -->
<section style="margin:20px 0;background:linear-gradient(135deg,#082A5E,#0B3D91);border-radius:12px;padding:20px 20px 18px;box-shadow:0 4px 14px rgba(11,61,145,0.2);">
<p style="margin:0 0 6px 0;font-size:22px;color:#5B8BF0;line-height:1;font-weight:700;"><span leaf="">“</span></p>
<p style="margin:0;font-size:15px;color:#FFFFFF;line-height:1.9;text-align:justify;"><span leaf="">金句内容占位：把全文最核心的一句话放在这里，作最强锚点。</span></p>
</section>

<!-- 组件：浅蓝提示卡 -->
<section style="margin:0 0 16px 0;background:#F5F9FF;border:1px solid #C9DBF7;border-radius:10px;padding:12px 14px;">
<p style="margin:0;font-size:13px;color:#3A4356;line-height:1.8;"><span leaf="" style="color:#2563EB;font-weight:700;">提示标签：</span><span leaf="">提示内容占位，用于旁注、补充说明或注意事项。</span></p>
</section>

<!-- 组件：终端查询卡 -->
<section style="margin:0 0 16px 0;background:#082A5E;border-radius:10px;padding:14px 16px;">
<p style="margin:0 0 8px 0;"><span leaf="" style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#5B8BF0;font-size:8px;">&nbsp;</span><span leaf="" style="margin-left:8px;font-size:11px;color:#7FA3E8;letter-spacing:2px;">终端标签占位</span></p>
<p style="margin:0;font-size:14px;color:#FFFFFF;line-height:1.7;"><span leaf="" style="color:#9DC1F5;">›&nbsp;</span><span leaf="">查询或指令内容占位</span></p>
</section>

<!-- 组件：协作关系卡 -->
<section style="margin:18px 0;background:#FFFFFF;border:1px solid #C9DBF7;border-radius:12px;padding:16px;box-shadow:0 2px 8px rgba(11,61,145,0.06);">
<p style="margin:0 0 10px 0;font-size:14px;color:#3A4356;line-height:1.7;"><span leaf="" style="display:inline-block;background:#0B3D91;color:#FFFFFF;font-size:12px;font-weight:600;padding:2px 10px;border-radius:6px;margin-right:8px;">主体一</span><span leaf="">职责说明占位：这一层负责什么。</span></p>
<p style="margin:0 0 10px 0;font-size:14px;color:#3A4356;line-height:1.7;"><span leaf="" style="display:inline-block;background:#1E5FD0;color:#FFFFFF;font-size:12px;font-weight:600;padding:2px 10px;border-radius:6px;margin-right:8px;">主体二</span><span leaf="">职责说明占位：这一层负责什么。</span></p>
<p style="margin:0;font-size:14px;color:#3A4356;line-height:1.7;"><span leaf="" style="display:inline-block;background:#2563EB;color:#FFFFFF;font-size:12px;font-weight:600;padding:2px 10px;border-radius:6px;margin-right:8px;">主体三</span><span leaf="">职责说明占位：这一层负责什么。</span></p>
</section>

### 列表组

<!-- 组件：方块勾选列表 -->
<section style="margin:0 0 16px 0;">
<p style="margin:0 0 10px 0;font-size:15px;color:#3A4356;line-height:1.8;"><span leaf="" style="display:inline-block;width:16px;height:16px;line-height:16px;text-align:center;background:#0B3D91;color:#FFFFFF;border-radius:4px;font-size:11px;margin-right:8px;">✓</span><span leaf="">列表项文字占位，关键短语做下划线标记。</span></p>
<p style="margin:0 0 10px 0;font-size:15px;color:#3A4356;line-height:1.8;"><span leaf="" style="display:inline-block;width:16px;height:16px;line-height:16px;text-align:center;background:#0B3D91;color:#FFFFFF;border-radius:4px;font-size:11px;margin-right:8px;">✓</span><span leaf="">列表项文字占位。</span></p>
<p style="margin:0;font-size:15px;color:#3A4356;line-height:1.8;"><span leaf="" style="display:inline-block;width:16px;height:16px;line-height:16px;text-align:center;background:#0B3D91;color:#FFFFFF;border-radius:4px;font-size:11px;margin-right:8px;">✓</span><span leaf="">列表项文字占位。</span></p>
</section>

<!-- 组件：编号步骤列表 -->
<section style="margin:0 0 16px 0;">
<p style="margin:0 0 10px 0;font-size:15px;color:#3A4356;line-height:1.8;"><span leaf="" style="display:inline-block;width:18px;height:18px;line-height:18px;text-align:center;background:#1E5FD0;color:#FFFFFF;border-radius:50%;font-size:11px;margin-right:8px;">1</span><span leaf="">步骤说明占位，关键短语做下划线标记。</span></p>
<p style="margin:0 0 10px 0;font-size:15px;color:#3A4356;line-height:1.8;"><span leaf="" style="display:inline-block;width:18px;height:18px;line-height:18px;text-align:center;background:#1E5FD0;color:#FFFFFF;border-radius:50%;font-size:11px;margin-right:8px;">2</span><span leaf="">步骤说明占位。</span></p>
<p style="margin:0;font-size:15px;color:#3A4356;line-height:1.8;"><span leaf="" style="display:inline-block;width:18px;height:18px;line-height:18px;text-align:center;background:#1E5FD0;color:#FFFFFF;border-radius:50%;font-size:11px;margin-right:8px;">3</span><span leaf="">步骤说明占位。</span></p>
</section>

### 流程与数据组

<!-- 组件：横向流程条 -->
<section style="margin:18px 0;background:#EEF4FF;border-radius:12px;padding:16px 12px;">
<p style="margin:0;text-align:center;font-size:14px;font-weight:600;color:#0B3D91;line-height:1.8;"><span leaf="">节点一</span><span leaf="" style="color:#9DC1F5;margin:0 6px;font-weight:400;">→</span><span leaf="">节点二</span><span leaf="" style="color:#9DC1F5;margin:0 6px;font-weight:400;">→</span><span leaf="">节点三</span><span leaf="" style="color:#9DC1F5;margin:0 6px;font-weight:400;">→</span><span leaf="">节点四</span></p>
</section>

<!-- 组件：数据指标条 -->
<section style="margin:0 0 16px 0;background:#FFFFFF;border:1px solid #C9DBF7;border-radius:12px;padding:14px 8px;box-shadow:0 2px 8px rgba(11,61,145,0.06);">
<p style="margin:0 0 6px 0;text-align:center;"><span leaf="" style="font-size:18px;font-weight:800;color:#0B3D91;">数字占位</span><span leaf="" style="font-size:12px;color:#8A94A6;margin-left:4px;">单位占位</span></p>
<p style="margin:0;text-align:center;font-size:12px;color:#8A94A6;"><span leaf="">指标说明占位</span></p>
</section>

### 结尾组

<!-- 组件：渐变分割线 -->
<section style="margin:26px auto;width:60%;height:2px;background:linear-gradient(90deg,rgba(255,255,255,0),#9DC1F5,rgba(255,255,255,0));"><span leaf=""><br></span></section>

<!-- 组件：CTA 深蓝卡 -->
<section style="margin:24px 0;background:linear-gradient(135deg,#082A5E 0%,#0B3D91 60%,#1E5FD0 100%);border-radius:14px;padding:26px 22px;text-align:center;box-shadow:0 4px 16px rgba(11,61,145,0.2);">
<p style="margin:0 0 12px 0;font-size:17px;font-weight:700;color:#FFFFFF;letter-spacing:1px;line-height:1.6;"><span leaf="">主文案占位，可用「主体一 × 主体二 × 主体三」形式</span></p>
<section style="margin:0 auto 12px;width:36px;height:2px;background:#5B8BF0;"><span leaf=""><br></span></section>
<p style="margin:0;font-size:13px;color:#C9DBF7;line-height:1.9;"><span leaf="">收束引导占位：一句话讲清联合主张与行动召唤。</span></p>
</section>

<!-- 组件：作者签名卡 -->
<section style="margin:24px 0 0 0;background:#F5F9FF;border:1px solid #C9DBF7;border-radius:12px;padding:18px;">
<p style="margin:0 0 8px 0;font-size:14px;color:#3A4356;line-height:1.8;"><span leaf="">我是 </span><span leaf="" style="color:#0B3D91;font-weight:700;">{{作者名}}</span><span leaf="">，{{简介占位：一句话介绍自己}}</span></p>
<p style="margin:0;font-size:14px;color:#3A4356;line-height:1.8;"><span leaf="">如果你觉得今天这篇有收获，欢迎</span><strong style="color:#0B3D91;"><span leaf="">点赞、在看、转发</span></strong><span leaf="">三连，我们下篇见</span></p>
</section>

### 通用组（代码与图片，主题色化）

<!-- 组件：深色代码块 -->
<section style="margin:0 0 16px 0;background:#082A5E;border-radius:10px;padding:14px 16px;">
<p style="margin:0 0 10px 0;"><span leaf="" style="font-size:11px;color:#7FA3E8;letter-spacing:2px;">CODE</span></p>
<p style="margin:0;font-size:13px;color:#DCE7FB;line-height:1.7;"><span leaf="">代码第一行占位</span></p>
<p style="margin:0;font-size:13px;color:#DCE7FB;line-height:1.7;"><span leaf="">代码第二行占位，缩进用全角空格</span></p>
</section>

<!-- 组件：浅色代码块 -->
<section style="margin:0 0 16px 0;background:#F5F9FF;border:1px solid #C9DBF7;border-radius:10px;padding:14px 16px;">
<p style="margin:0 0 10px 0;"><span leaf="" style="font-size:11px;color:#8A94A6;letter-spacing:2px;">CODE</span></p>
<p style="margin:0;font-size:13px;color:#122B5C;line-height:1.7;"><span leaf="">代码第一行占位</span></p>
<p style="margin:0;font-size:13px;color:#122B5C;line-height:1.7;"><span leaf="">代码第二行占位，缩进用全角空格</span></p>
</section>

<!-- 组件：图片卡 -->
<figure style="margin:0 0 6px 0;">
<img src="https://placehold.orence.net/600x360/082A5E/FFFFFF?text=IMAGE" alt="图片说明占位" style="max-width:100%;height:auto;display:block;margin:0 auto;border-radius:10px;"/>
</figure>

<!-- 组件：图片说明 -->
<p style="margin:0 0 16px 0;text-align:center;font-size:12px;color:#8A94A6;"><span leaf="">▲ 图片说明占位</span></p>

## 三、完整文章模板骨架

装配顺序（从上到下）：

1. 刊头主视觉卡（文章主标题 + 副标题 + 栏目英文标签）
2. 标签信息条（2~3 个内容标签）
3. 导读卡（精选 3 个核心看点；章节多于 3 个时挑最重要的 3 个）
4. 编号章节标题（01/02/03…，末章结语用「结语章节标题 ∞」变体）
5. 正文段落（每段 1~3 处关键词下划线；段间穿插强调段落卡 / 深色金句卡 / 终端查询卡 / 协作关系卡 / 列表 / 流程条）
6. 子章节用左竖条小节标题，小节级强调可用药丸小节标题
7. CTA 深蓝卡（全文收束主张，置于签名前）
8. 作者签名卡（全文有且仅有一处，位于最末）

锚点层预算：深色金句卡（渐变底白字）≤ 2 处、CTA 深蓝卡（渐变底）1 处、深蓝加粗 ≤ 5 处；标记层下划线少量使用（全文 ≤ 8 处，只标最关键概念），不要每段都加。

## 四、文章类型 → 组件组合配方表

| 文章类型 | 核心组件组合 | 点缀组件 |
|------|------|------|
| 观点 / 深度分析 | 编号章节标题 + 正文段落 + 深色金句卡 + 强调段落卡 | 浅蓝提示卡、渐变分割线 |
| 产品 / 联合方案介绍 | 编号章节标题 + 正文段落 + 协作关系卡 + 强调段落卡 + CTA 深蓝卡 | 终端查询卡、横向流程条、标签信息条、导读卡 |
| 场景实战 / 案例复盘 | 编号章节标题 + 正文段落 + 终端查询卡 + 横向流程条 + 强调段落卡 | 浅蓝提示卡、方块勾选列表 |
| 教程 / 操作指南 | 编号章节标题 + 编号步骤列表 + 深色/浅色代码块 + 提示卡 | 方块勾选列表、图片卡 |
| 数据复盘 / 报告 | 编号章节标题 + 正文段落 + 数据指标条 + 强调段落卡 | 浅蓝提示卡、渐变分割线 |

## 五、Markdown → 组件映射规则表

| Markdown 元素 | 映射组件 |
|------|------|
| `# 标题` / frontmatter title | 刊头主视觉卡（主标题 + 副标题拆分） |
| 开头 `> 引用` 引言 | 深色金句卡 |
| `## 标题`（顺序章节） | 编号章节标题（01/02/03…） |
| `## 标题`（末章结语/总结类） | 结语章节标题（∞ 变体） |
| `### 标题` | 左竖条小节标题（并列小节可用药丸小节标题） |
| 普通段落 | 正文段落 + 每段 1~3 处关键词下划线 |
| `**加粗**` | 深蓝加粗 |
| `==高亮==` | 高亮标记 |
| `<u>` / `++文字++` | 关键词下划线 |
| `` `code` `` | 行内代码 |
| `> 引用`（非开头，金句） | 深色金句卡 |
| `> 引用`（非开头，旁注/补充） | 浅蓝提示卡 |
| `> 引用`（查询语句/指令示例） | 终端查询卡 |
| 多条并列的产品/主体职责句 | 协作关系卡 |
| ```` ```代码块```` | 深色代码块（浅色可选） |
| `- 无序列表` | 方块勾选列表 |
| `1. 有序列表` | 编号步骤列表 |
| `![说明](url)` / `![](url.gif)` | 图片卡（+ 图片说明，仅当说明文字存在） |
| 流程性短语链（A—B—C—D） | 横向流程条 |
| 关键数字/指标 | 数据指标条 |
| `---` / `***` | 渐变分割线 |
| Markdown 表格 | 上下堆叠的强调段落卡 / 协作关系卡（不用 table 布局；真数据表可用数据指标条变体） |
| 末尾作者签名 / 「点赞在看转发」段 | 并入唯一的作者签名卡（末尾一处） |
