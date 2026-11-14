# 公众号排版组件库 —— 银蓝智识

> **使用说明**：本组件库为「银蓝智识（Silver Blue）」主题，所有组件使用**内联样式**，可直接复制粘贴到微信公众号编辑器。
>
> **设计风格**：银灰底色 + 淡蓝点缀 + 细线秩序 + 小圆角轻投影。克制的专业文档编辑气质，水印编号章节 + 淡蓝左竖条 + 浅蓝表头数据表，气质理性克制、专业可信。适合行业方法论连载、深度分析、数据复盘、专业观点与系统性说明类文章。
>
> **公众号平台限制须知**：
> - ❌ 不支持 `<style>`/`<script>`、CSS class/id/`<div>`、`position:fixed/absolute/sticky`、`float`、`@media`/`@keyframes`、`display:grid`、CSS 变量
> - ✅ 支持内联 `style`、`display:flex`（有限）、`linear-gradient`、`border-radius`、`box-shadow`、`position:relative`、`<section>/<p>/<span>/<strong>/<img>` 等基础标签
> - font-size ≤ 24px；正文强调用淡蓝下划线/左竖条/小标签，**不用四周虚线框**（dashed）
>
> **WeChat 兼容铁律**：
> - 所有"装饰性空元素"（细线分割线、END 短线、流程条装饰）**必须在内部放 `<span leaf=""><br></span>` 占位**，否则微信会剥掉样式
> - 不要把 `font-size`/`border-bottom` 打在 `<strong>` 上；一个 `<p>` 只用一个字号；高亮样式挂在外层 `<span>` 上
> - 结构化区域没有内容时整块删掉，不留空 section

---

## 设计变量速查表

```
主色（雾蓝）：     #3E6E9E（标题条 / 表头 / 药丸标签 / 强调实底）
深蓝灰（深字）：   #2B4257（标题色 / 加粗 / 深底状态条）
淡蓝强调：         #5B93C4（左竖条 / KPI 顶边 / 英文小标签 / 对比列高亮）
淡蓝浅底：         #EAF3FA（高亮标签底 / 表格高亮列 / 提示块底）
极浅蓝底：         #F3F8FC（金句块 / 引言卡 / 小结卡 / 表格偶数行）
银灰底：           #F5F6F8（内容引用 / 警示块 / 预告条 / 浅色代码块）
正文色（银灰石墨）：#454C54
辅助文字色：       #8B95A1（说明 / 编号 / 图片说明 / END）
细线色：           #DDE3E9（分割线 / 边框 / 水印编号）
水印编号色：       #EAF0F6（超大章节编号装饰字）
正文字号：         15px（不可改）
行高：             1.8
字间距：           0.3px
最大宽度：         677px
圆角：             6~10px
投影：             0 4px 14px -8px rgba(43,66,87,0.3)（极轻，克制使用）
```

字体栈：`-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif`

**正文下划线 CSS**（关键词标记单一权威来源）：`border-bottom:2px solid #A9CBE8;font-weight:600;`

---

## 组件 1 全局容器

```html
<section style="max-width:677px;margin:0 auto;background:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;color:#454C54;line-height:1.8;letter-spacing:0.3px;overflow-x:hidden;">

  <!-- 所有组件放在这里 -->

</section>
```

---

## 组件 2 封面栏目卡（连载系列头）

> 连载系列用；单篇非连载文章可省略，直接用组件 3。

```html
<section style="margin:16px 10px 30px;background:linear-gradient(135deg,#2B4257 0%,#3E6E9E 100%);border-radius:10px;padding:26px 24px 22px;box-shadow:0 6px 18px -10px rgba(43,66,87,0.5);">
  <p style="font-size:11px;color:#A9CBE8;letter-spacing:3px;margin:0 0 10px;font-weight:500;"><span leaf="">{{SERIES 期数，如 SERIES 06}}</span></p>
  <p style="font-size:20px;font-weight:800;color:#FFFFFF;margin:0 0 8px;line-height:1.5;"><span leaf="">{{系列栏目名}}</span></p>
  <p style="font-size:13px;color:#D6E4F0;margin:0;line-height:1.7;"><span leaf="">{{本期副标题一句话}}</span></p>
</section>
```

## 组件 2b 栏目条（连载期数细线条）

```html
<section style="margin:0 10px 26px;display:flex;align-items:center;">
  <span style="display:inline-block;background:#3E6E9E;color:#FFFFFF;font-size:11px;font-weight:700;padding:3px 12px;border-radius:4px;letter-spacing:1px;"><span leaf="">{{第 01 期}}</span></span>
  <span style="flex:1;height:1px;background:#DDE3E9;margin-left:12px;"><span leaf=""><br></span></span>
</section>
```

---

## 组件 3 引言摘要卡（导语，100~200 字）

> 文章开头导读：概括本期要回答的问题、核心判断与阅读收获。

```html
<section style="margin:0 10px 30px;background:#F3F8FC;border-radius:10px;padding:20px 22px;border:1px solid #DDE3E9;">
  <p style="font-size:11px;color:#5B93C4;letter-spacing:2px;margin:0 0 10px;font-weight:700;"><span leaf="">导读 · INTRO</span></p>
  <p style="font-size:14px;color:#454C54;margin:0;line-height:1.9;text-align:justify;"><span leaf="">{{导语摘要正文，关键词可用淡蓝下划线内联标记}}</span></p>
</section>
```

---

## 组件 4 开篇金句卡（上下细线 + 大字金句）

> 金句与外标题视角错开：外标题卖"为什么点开"，金句卖"核心判断是什么"。右下署名按实际作者填，未知则整行删掉。

```html
<section style="margin:10px 10px 36px;padding:26px 24px 20px;border-top:2px solid #3E6E9E;border-bottom:1px solid #DDE3E9;background:#FFFFFF;">
  <p style="font-size:11px;color:#8B95A1;letter-spacing:2px;margin:0 0 14px;font-weight:500;"><span leaf="">OPENING</span></p>
  <p style="font-size:17px;font-weight:700;color:#2B4257;margin:0 0 8px;line-height:1.7;">
    <span leaf="">「{{金句前段}}</span>
    <span style="border-bottom:2px solid #A9CBE8;"><span leaf="">{{关键词}}</span></span>
    <span leaf="">{{金句收尾}}」</span>
  </p>
  <p style="text-align:right;font-size:12px;color:#8B95A1;margin:14px 0 0;letter-spacing:1px;"><span leaf="">—— {{署名，未知则删整行}}</span></p>
</section>
```

---

## 组件 5 章节标题（水印编号 + 标题 + 细线）

> 第一章 `margin-top:16px`，后续章节 `margin-top:52px`。编号大字 `#EAF0F6` 仅作装饰。

```html
<section style="margin-top:52px;margin-bottom:28px;padding:0 10px;">
  <section style="position:relative;padding-bottom:18px;border-bottom:1px solid #DDE3E9;">
    <p style="font-size:46px;font-weight:900;color:#EAF0F6;margin:0;line-height:1;letter-spacing:-2px;"><span leaf="">{{01}}</span></p>
    <section style="margin-top:-10px;">
      <p style="font-size:10px;color:#5B93C4;font-weight:700;letter-spacing:3px;margin:0 0 6px;"><span leaf="">{{CHAPTER TAG}}</span></p>
      <h3 style="font-size:20px;font-weight:800;color:#2B4257;margin:0;line-height:1.4;"><span leaf="">{{中文章节标题}}</span></h3>
    </section>
  </section>
</section>
```

**结语章节变体**：编号用 `∞`，英文标签 `THE END` / `SUMMARY`。

---

## 组件 6 章节细线分割

```html
<section style="padding:0 10px;">
  <section style="height:1px;background:#DDE3E9;margin:0;"><span leaf=""><br></span></section>
</section>
```

---

## 组件 7 正文段落（含下划线标记）

**基础段落**：

```html
<p style="margin:0 10px 22px;font-size:15px;line-height:1.8;text-align:justify;color:#454C54;">
  <span leaf="">{{正文内容}}</span>
</p>
```

**带关键词下划线（推荐默认，每段 1~3 处，4~15 字）**：

```html
<p style="margin:0 10px 22px;font-size:15px;line-height:1.8;text-align:justify;color:#454C54;">
  <span leaf="">{{前半句}}</span>
  <span style="border-bottom:2px solid #A9CBE8;font-weight:600;color:#2B4257;"><span leaf="">{{关键短语}}</span></span>
  <span leaf="">{{后半句}}</span>
</p>
```

**子标题（左竖条，`###` 用）**：

```html
<p style="margin:26px 0 14px;font-size:16px;font-weight:800;color:#2B4257;line-height:1.5;border-left:4px solid #5B93C4;padding-left:12px;">
  <span leaf="">{{小节标题}}</span>
</p>
```

**药丸标签小标题（醒目强调）**：

```html
<p style="margin:26px 0 14px;">
  <span style="display:inline-block;background:#3E6E9E;color:#FFFFFF;font-size:14px;font-weight:700;padding:5px 16px;border-radius:6px;"><span leaf="">{{强调小标题}}</span></span>
</p>
```

---

## 组件 8 行内强调（4 种变体 + 使用策略）

> 优先级：① 淡蓝下划线（正文默认，每段 1~3 处）→ ② 深蓝灰加粗 → ③ 淡蓝浅底标签（每篇 2~4 个）→ ④ 荧光笔（偶尔长句）。

**8a. 深蓝灰加粗**：

```html
<strong style="color:#2B4257;"><span leaf="">{{加粗强调}}</span></strong>
```

**8b. 淡蓝浅底核心概念标签**：

```html
<span style="background:#EAF3FA;color:#2B4257;padding:2px 8px;border-radius:4px;font-weight:700;font-size:14px;"><span leaf="">{{核心概念}}</span></span>
```

**8c. 淡蓝下划线**：

```html
<span style="border-bottom:2px solid #A9CBE8;font-weight:600;color:#2B4257;"><span leaf="">{{关键词}}</span></span>
```

**8d. 荧光笔（底部 40% 高亮）**：

```html
<span style="background:linear-gradient(180deg,transparent 60%,#D6E4F0 60%);font-weight:700;color:#2B4257;"><span leaf="">{{重要长句}}</span></span>
```

**8e. 行内代码**：

```html
<span style="background:#F5F6F8;color:#3E6E9E;padding:2px 6px;border-radius:4px;font-family:'SF Mono',Consolas,Monaco,monospace;font-size:14px;"><span leaf="">{{code}}</span></span>
```

---

## 组件 9 引用块（3 种变体）

**9a. 金句引用（淡蓝左竖条 + 极浅蓝底，核心金句）**：

```html
<section style="margin:0 10px 26px;background:#F3F8FC;border-radius:0 10px 10px 0;border-left:4px solid #3E6E9E;padding:16px 20px;">
  <p style="font-size:16px;font-weight:700;color:#2B4257;margin:0;line-height:1.8;">
    <span leaf="">「{{核心金句}}」</span>
  </p>
</section>
```

**9b. 银灰底内容引用块（引用材料 / 较长辅助内容）**：

```html
<section style="margin:0 10px 26px;background:#F5F6F8;border:1px solid #DDE3E9;border-radius:8px;padding:18px 22px;">
  <p style="font-size:11px;color:#8B95A1;margin:0 0 8px;letter-spacing:2px;font-weight:600;"><span leaf="">REFERENCE</span></p>
  <p style="font-size:14px;color:#454C54;margin:0;line-height:1.8;text-align:justify;"><span leaf="">{{引用内容}}</span></p>
</section>
```

**9c. 居中金句分隔（章节过渡）**：

```html
<p style="font-size:15px;margin:0 10px 24px;text-align:center;color:#2B4257;font-weight:700;letter-spacing:1px;border-top:1px solid #DDE3E9;border-bottom:1px solid #DDE3E9;padding:14px 10px;">
  <span leaf="">{{过渡金句}}</span>
</p>
```

---

## 组件 10 提示 / 警示条（2 种变体）

**10a. 提示块（淡蓝底左竖条 + 类型标签，合规提示 / 注意事项）**：

```html
<section style="margin:0 10px 26px;background:#EAF3FA;border-radius:0 8px 8px 0;border-left:4px solid #5B93C4;padding:14px 18px;">
  <p style="margin:0 0 6px;">
    <span style="display:inline-block;background:#3E6E9E;color:#FFFFFF;font-size:11px;font-weight:700;padding:2px 10px;border-radius:4px;letter-spacing:1px;"><span leaf="">{{提示}}</span></span>
  </p>
  <p style="font-size:14px;color:#454C54;margin:0;line-height:1.8;"><span leaf="">{{提示正文}}</span></p>
</section>
```

**10b. 警示块（深蓝灰，边界条件 / 禁止事项）**：

```html
<section style="margin:0 10px 26px;background:#F5F6F8;border-radius:0 8px 8px 0;border-left:4px solid #2B4257;padding:14px 18px;">
  <p style="margin:0 0 6px;">
    <span style="display:inline-block;background:#2B4257;color:#FFFFFF;font-size:11px;font-weight:700;padding:2px 10px;border-radius:4px;letter-spacing:1px;"><span leaf="">{{注意}}</span></span>
  </p>
  <p style="font-size:14px;color:#454C54;margin:0;line-height:1.8;"><span leaf="">{{警示正文}}</span></p>
</section>
```

---

## 组件 11 数据表格（淡蓝表头）

> 真实数据表用 `table`；偶数行用 `#F3F8FC`。多列表可加 `overflow-x:auto`。

```html
<section style="margin:0 10px 24px;overflow-x:auto;">
  <table style="width:100%;border-collapse:collapse;font-size:13px;">
    <thead>
      <tr>
        <th style="background:#3E6E9E;color:#FFFFFF;font-weight:700;padding:9px 12px;text-align:left;"><span leaf="">{{列标题}}</span></th>
        <th style="background:#3E6E9E;color:#FFFFFF;font-weight:700;padding:9px 12px;text-align:left;"><span leaf="">{{列标题}}</span></th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #DDE3E9;color:#454C54;"><span leaf="">{{内容}}</span></td>
        <td style="padding:8px 12px;border-bottom:1px solid #DDE3E9;color:#454C54;"><span leaf="">{{内容}}</span></td>
      </tr>
      <tr>
        <td style="padding:8px 12px;border-bottom:1px solid #DDE3E9;color:#454C54;background:#F3F8FC;"><span leaf="">{{内容}}</span></td>
        <td style="padding:8px 12px;border-bottom:1px solid #DDE3E9;color:#454C54;background:#F3F8FC;"><span leaf="">{{内容}}</span></td>
      </tr>
    </tbody>
  </table>
</section>
```

**仿真对比表格变体**：数据列用淡蓝强调——"优化后"列的表头底色换 `#5B93C4`，单元格加 `background:#EAF3FA;color:#3E6E9E;font-weight:700;`；首列加 `color:#2B4257;font-weight:600;`。

---

## 组件 12 指标 / 数据卡

**三列指标卡（淡蓝顶边线框版）**：

```html
<section style="display:flex;margin:0 10px 26px;">
  <section style="flex:1;border:1px solid #DDE3E9;border-top:3px solid #5B93C4;border-radius:8px;padding:16px 12px;margin-right:8px;text-align:center;background:#FFFFFF;">
    <p style="font-size:26px;font-weight:900;color:#2B4257;margin:0 0 4px;line-height:1.1;"><span leaf="">{{数字}}</span></p>
    <p style="font-size:11px;color:#8B95A1;margin:0;letter-spacing:1px;"><span leaf="">{{说明}}</span></p>
  </section>
  <section style="flex:1;border:1px solid #DDE3E9;border-top:3px solid #5B93C4;border-radius:8px;padding:16px 12px;margin-right:8px;text-align:center;background:#FFFFFF;">
    <p style="font-size:26px;font-weight:900;color:#2B4257;margin:0 0 4px;line-height:1.1;"><span leaf="">{{数字}}</span></p>
    <p style="font-size:11px;color:#8B95A1;margin:0;letter-spacing:1px;"><span leaf="">{{说明}}</span></p>
  </section>
  <section style="flex:1;border:1px solid #DDE3E9;border-top:3px solid #5B93C4;border-radius:8px;padding:16px 12px;text-align:center;background:#FFFFFF;">
    <p style="font-size:26px;font-weight:900;color:#2B4257;margin:0 0 4px;line-height:1.1;"><span leaf="">{{数字}}</span></p>
    <p style="font-size:11px;color:#8B95A1;margin:0;letter-spacing:1px;"><span leaf="">{{说明}}</span></p>
  </section>
</section>
```

**两列数据卡（浅蓝实底版）**：

```html
<section style="display:flex;margin:0 10px 26px;">
  <section style="flex:1;background:#F3F8FC;border-radius:10px;padding:20px 16px;margin-right:8px;text-align:center;">
    <p style="font-size:24px;font-weight:900;color:#3E6E9E;margin:0 0 4px;line-height:1.1;"><span leaf="">{{数字}}</span></p>
    <p style="font-size:11px;color:#8B95A1;margin:0;"><span leaf="">{{说明}}</span></p>
  </section>
  <section style="flex:1;background:#F3F8FC;border-radius:10px;padding:20px 16px;text-align:center;">
    <p style="font-size:24px;font-weight:900;color:#3E6E9E;margin:0 0 4px;line-height:1.1;"><span leaf="">{{数字}}</span></p>
    <p style="font-size:11px;color:#8B95A1;margin:0;"><span leaf="">{{说明}}</span></p>
  </section>
</section>
```

**状态条（深蓝灰实底，一句话结论）**：

```html
<section style="margin:0 10px 26px;display:flex;align-items:center;background:#2B4257;border-radius:8px;padding:14px 18px;">
  <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#A9CBE8;margin-right:12px;font-size:0;line-height:0;flex-shrink:0;"><span leaf="">.</span></span>
  <p style="font-size:14px;font-weight:600;color:#FFFFFF;margin:0;line-height:1.7;"><span leaf="">{{一句话结论}}</span></p>
</section>
```

---

## 组件 13 列表组件

**有序列表（雾蓝圆标数字）**：

```html
<section style="margin:0 10px 24px;">
  <section style="display:flex;align-items:flex-start;margin-bottom:12px;">
    <span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;background:#3E6E9E;color:#FFFFFF;font-size:12px;font-weight:700;border-radius:50%;flex-shrink:0;margin-right:10px;margin-top:3px;"><span leaf="">1</span></span>
    <p style="font-size:15px;color:#454C54;margin:0;line-height:1.8;flex:1;"><span leaf="">{{列表项，关键词可加淡蓝下划线}}</span></p>
  </section>
  <!-- 第 2、3 项同构 -->
</section>
```

**无序要点列表（药丸标题 + 说明）**：

```html
<section style="margin:0 10px 22px;">
  <p style="margin:0 0 6px;">
    <span style="display:inline-block;font-size:14px;font-weight:700;color:#2B4257;background:#EAF3FA;padding:3px 12px;border-radius:999px;"><span style="display:inline-block;width:6px;height:6px;background:#5B93C4;border-radius:50%;margin-right:6px;vertical-align:middle;font-size:0;line-height:0;"><span leaf="">.</span></span><span leaf="">{{要点标题}}</span></span>
  </p>
  <p style="font-size:14px;color:#454C54;margin:0 0 14px;line-height:1.7;text-align:justify;"><span leaf="">{{要点说明}}</span></p>
</section>
```

**步骤卡（STEP 编号）**：

```html
<section style="margin:0 10px 24px;">
  <section style="display:flex;align-items:center;margin-bottom:10px;">
    <span style="display:inline-block;background:#3E6E9E;color:#FFFFFF;font-size:11px;font-weight:700;padding:3px 10px;border-radius:4px;letter-spacing:1px;margin-right:10px;"><span leaf="">{{STEP 01}}</span></span>
    <span style="font-size:15px;font-weight:800;color:#2B4257;"><span leaf="">{{步骤标题}}</span></span>
  </section>
  <p style="font-size:14px;color:#454C54;margin:0 0 18px;line-height:1.8;text-align:justify;"><span leaf="">{{步骤说明}}</span></p>
</section>
```

**流程总览条（链路占位）**：

```html
<section style="margin:0 10px 26px;background:#F3F8FC;border:1px solid #DDE3E9;border-radius:10px;padding:16px 18px;text-align:center;">
  <p style="font-size:13px;font-weight:700;color:#2B4257;margin:0;line-height:1.9;letter-spacing:0.5px;"><span leaf="">{{节点一 → 节点二 → 节点三}}</span></p>
  <p style="font-size:11px;color:#8B95A1;margin:8px 0 0;"><span leaf="">{{流程说明}}</span></p>
</section>
```

**时间线**：

```html
<section style="display:flex;margin:0 10px 24px;">
  <section style="display:flex;flex-direction:column;align-items:center;margin-right:14px;flex-shrink:0;">
    <section style="width:13px;height:13px;border-radius:50%;border:3px solid #5B93C4;background:#FFFFFF;margin-top:5px;"><span leaf=""><br></span></section>
    <section style="width:2px;background:#DDE3E9;flex:1;margin-top:4px;min-height:44px;"><span leaf=""><br></span></section>
  </section>
  <section style="flex:1;padding-bottom:14px;">
    <p style="margin:0 0 6px;font-size:15px;font-weight:800;color:#2B4257;"><span leaf="">{{节点标题}}</span></p>
    <p style="font-size:14px;margin:0;color:#454C54;line-height:1.8;text-align:justify;"><span leaf="">{{节点内容}}</span></p>
  </section>
</section>
```

最后一个节点去掉竖线段。

---

## 组件 14 图片 / 待补素材

**标准图片（带说明）**：

```html
<section style="margin:0 10px 8px;">
  <section style="background:#FFFFFF;border-radius:10px;padding:6px;border:1px solid #DDE3E9;box-shadow:0 4px 14px -8px rgba(43,66,87,0.3);">
    <span leaf=""><img src="{{图片URL}}" alt="{{图片说明}}" style="max-width:100%;height:auto;display:block;margin:0 auto;border-radius:6px;"></span>
  </section>
</section>
<p style="font-size:12px;color:#8B95A1;text-align:center;margin:0 10px 26px;">
  <span leaf="">— {{图片说明}}</span>
</p>
```

无说明文字时删掉下方 `<p>`，容器 `margin-bottom` 改 `26px`。`<img>` 一律 `max-width:100%;height:auto;display:block;margin:0 auto`，不用 `width:100%`。

**待补素材占位（居中板块，唯一允许 dashed 的场景）**：

```html
<section style="margin:0 10px 26px;padding:30px 20px;border:1.5px dashed #DDE3E9;border-radius:14px;background:#F5F6F8;text-align:center;">
  <p style="margin:0 0 10px;font-size:26px;line-height:1;"><span leaf="">🖼</span></p>
  <p style="margin:0;font-size:14px;font-weight:700;color:#8B95A1;letter-spacing:1px;"><span leaf="">待补素材</span></p>
  <p style="margin:8px 0 0;font-size:13px;color:#AAB3BD;line-height:1.7;"><span leaf="">此处插入：{{素材说明}}</span></p>
</section>
```

---

## 组件 15 代码块

多行代码块用通用增量库 `common-components.md` 1a 深色 / 1b 浅色；浅色版左竖条换 `#3E6E9E`，底色 `#F5F6F8`，边框 `#DDE3E9`，代码字色 `#2B4257`。每行一个 `<p style="margin:0">`，不用 `white-space:pre`，缩进用全角空格 `　`。

---

## 组件 16 结尾总结卡（本篇小结）

```html
<section style="margin:0 10px 24px;background:#F3F8FC;border:1px solid #DDE3E9;border-top:3px solid #3E6E9E;border-radius:10px;padding:18px 22px;">
  <p style="margin:0 0 8px;">
    <span style="display:inline-block;background:#3E6E9E;color:#FFFFFF;font-size:11px;font-weight:700;padding:2px 12px;border-radius:4px;letter-spacing:2px;"><span leaf="">本篇小结</span></span>
  </p>
  <p style="font-size:14px;color:#2B4257;margin:0;line-height:1.85;text-align:justify;font-weight:500;"><span leaf="">{{小结正文，两三句收束}}</span></p>
</section>
```

---

## 组件 17 下期预告条

```html
<section style="margin:0 10px 30px;display:flex;align-items:center;background:#F5F6F8;border-radius:10px;padding:16px 20px;">
  <span style="display:inline-block;background:#2B4257;color:#FFFFFF;font-size:11px;font-weight:700;padding:3px 12px;border-radius:4px;letter-spacing:2px;margin-right:14px;flex-shrink:0;"><span leaf="">下期预告</span></span>
  <p style="font-size:13px;color:#454C54;margin:0;line-height:1.7;"><span leaf="">{{预告一句话}}</span></p>
</section>
```

---

## 组件 18 END 分割线

```html
<section style="padding:0 10px;">
  <section style="text-align:center;margin:0 0 32px;">
    <section style="display:flex;align-items:center;justify-content:center;">
      <span style="height:1px;width:48px;background:#DDE3E9;margin-right:16px;"><span leaf=""><br></span></span>
      <span style="font-size:10px;color:#8B95A1;letter-spacing:4px;font-weight:600;"><span leaf="">END</span></span>
      <span style="height:1px;width:48px;background:#DDE3E9;margin-left:16px;"><span leaf=""><br></span></span>
    </section>
  </section>
</section>
```

---

## 组件 19 尾部作者签名区（仅末尾一处）

> 有名片 / 引导图素材才放图，无素材整块删。

```html
<section style="padding:0 10px 28px;">
  <section style="border-top:1px solid #DDE3E9;padding-top:26px;">
    <p style="margin-bottom:14px;font-size:15px;line-height:1.8;color:#454C54;text-align:justify;">
      <span leaf="">我是 {{作者名}}，{{一句话简介}}。</span>
    </p>
    <p style="margin-bottom:0;font-size:15px;line-height:1.8;color:#454C54;text-align:justify;">
      <span leaf="">如果你觉得今天这篇有收获，欢迎</span>
      <strong style="color:#2B4257;"><span leaf="">点赞、在看、转发</span></strong>
      <span leaf="">三连，我们下篇见。</span>
    </p>
  </section>
</section>
```

---

## 组件 20 标签胶囊

描边（默认）：

```html
<span style="display:inline-block;border:1px solid #A9CBE8;color:#3E6E9E;font-size:11px;font-weight:600;padding:2px 10px;border-radius:999px;margin-right:8px;letter-spacing:0.5px;"><span leaf="">{{标签}}</span></span>
```

实底（重点标签）：

```html
<span style="display:inline-block;background:#3E6E9E;color:#FFFFFF;font-size:11px;font-weight:600;padding:2px 10px;border-radius:999px;letter-spacing:0.5px;"><span leaf="">{{重点标签}}</span></span>
```

---

## 完整文章模板骨架

```html
<section style="max-width:677px;margin:0 auto;background:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;color:#454C54;line-height:1.8;letter-spacing:0.3px;overflow-x:hidden;">

  <!-- 1. 封面栏目卡（组件2，连载用）+ 栏目条（组件2b） -->
  <!-- 2. 引言摘要卡（组件3，导语 100~200 字） -->
  <!-- 3. 开篇金句卡（组件4） -->
  <!-- 4. 前言正文（组件7 段落 × N） -->
  <!-- 5. 第一章（组件5，margin-top:16px） -->
  <!--    章内：组件7 段落/子标题 + 组件8 行内强调 + 组件9 引用 + 组件10 提示 + 组件11 表格 + 组件12 卡片 + 组件13 列表 + 组件14 图片 -->
  <!-- 6. 组件6 细线分割 + 第二章…第N章（组件5，margin-top:52px） -->
  <!-- 7. 结语章（组件5 变体 ∞ + THE END）或 结尾总结卡（组件16） -->
  <!-- 8. 下期预告条（组件17） -->
  <!-- 9. END 分割线（组件18） -->
  <!-- 10. 尾部签名（组件19） -->

</section>
```

**骨架铁律**：封面栏目卡最前 → 导语 → 金句卡 → 编号章节 → 小结/预告 → END → 签名。一篇只有一个 END + 一个签名区 + 一个小结卡。

---

## 视觉层级（3 层递进）

| 层级 | 样式 | 用途 | 频率 |
|------|------|------|------|
| **锚点层** | 雾蓝实底药丸/状态条/封面深底渐变（`#3E6E9E`/`#2B4257`） | 全文最强锚点 | 全篇 ≤5 处 |
| **标记层** | 淡蓝下划线 8c + 深蓝灰加粗 8a | 正文关键词强调 | 每段 1~3 处 |
| **容器层** | 金句块 9a / 提示 10a / 表格 11 / 卡片 12 / 列表 13 | 引用、提示、结构化信息 | 按需 |

**克制原则**：
- 雾蓝实底与深蓝灰实底是最强强调，全篇合计 ≤5 处
- 淡蓝下划线是默认正文标记，高频使用
- 浅蓝/银灰底仅在卡片、引用、提示、表格内使用，正文底色保持纯白
- 投影只用在封面卡与图片容器，正文区块不加投影

---

## 文章类型 → 组件组合配方

| 文章类型 | 核心组件组合 | 点缀组件 |
|---|---|---|
| 深度分析/行业观点 | 正文7 + 金句引用9a + 状态条12 | 银灰引用9b、居中金句9c |
| 方法论/系统性说明 | 编号章节5 + 有序列表13 + 流程条13 | 步骤卡13、提示10a |
| 数据复盘/仿真报告 | 表格11（含仿真对比表）+ 三列指标卡12 + 两列数据卡12 | 进度条、荧光笔8d |
| 案例/场景叙事 | 时间线13 + 步骤卡13 + 金句9a | 提示10a、状态条12 |

所有类型共用固定结构：封面栏目卡 2 + 导语 3 + 金句卡 4 + 水印编号章节 5 + 小结 16 + 预告 17 + END 18 + 签名 19。

---

## Markdown → 银蓝智识 排版 映射规则

| Markdown 元素 | 对应组件 | 说明 |
|---|---|---|
| `# 标题` | 不使用 | 公众号文章标题在平台设置 |
| 连载系列头 | 组件 2 封面栏目卡 + 2b 栏目条 | 建立连续识别 |
| 开头导语/摘要 | 组件 3 引言摘要卡 | 100~200 字导读 |
| 文章开头 `> 金句` | 组件 4 开篇金句卡 | 与外标题视角错开 |
| `## 章节标题` | 组件 5 水印编号章节 | 自动编号 01/02…，结语 ∞ |
| `### 子标题` | 组件 7 左竖条子标题 | 不套水印编号样式 |
| 普通段落 | 组件 7 正文段落 | 每段标 1~3 处淡蓝下划线 |
| `**加粗**` | 组件 8a 深蓝灰加粗 | |
| `==高亮==` | 组件 8b 淡蓝浅底标签 | 核心概念 |
| `> 引用`（金句） | 组件 9a 金句引用 / 9c 居中金句 | |
| `> 引用`（内容块） | 组件 9b 银灰底引用块 | |
| 提示/合规提醒 | 组件 10a 提示块 / 10b 警示块 | |
| Markdown 表格 | 组件 11 数据表格 | 仿真对比用变体高亮列 |
| 数据展示 | 组件 12 指标卡 / 状态条 | |
| `1. 2. 3.` 列表 | 组件 13 有序列表 | 雾蓝圆标 |
| `- 要点` | 组件 13 无序要点列表 | |
| 步骤 / 流程 / 时间线 | 组件 13 步骤卡 / 流程条 / 时间线 | |
| 行内 `` `code` `` | 组件 8e 行内代码 | |
| ` ``` 代码块 ``` ` | 通用库 1a/1b（左竖条 #3E6E9E） | |
| `![](图片)` | 组件 14 图片容器 | |
| 【插入待补】 | 组件 14 待补素材占位 | |
| 本篇小结 | 组件 16 结尾总结卡 | |
| 下期预告 | 组件 17 下期预告条 | |
| `---` | 组件 6 章节细线分割 | |
| 文末 | 组件 18 END + 组件 19 签名 | 仅一处 |
