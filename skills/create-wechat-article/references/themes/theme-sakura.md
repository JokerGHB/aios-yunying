# 公众号排版组件库 —— 樱花粉白

> **使用说明**：本组件库为「樱花粉白」主题（SAKURA），所有组件使用**内联样式**，可直接复制粘贴到微信公众号编辑器。
>
> **设计风格**：日系杂志内页风。大圆角、无硬边框、宋体标题、粉只出现在标签与单个数据点，草绿压甜。适合生活方式、女性向、教育亲子、节日营销。
>
> **公众号平台限制须知**：
> - ❌ 不支持 `<style>`/`<script>`、CSS class/id、`position:fixed/absolute`、`float`、`@media`/`@keyframes`、`display:grid`
> - ✅ 支持内联 `style`、`display:flex`（有限）、`linear-gradient`、`border-radius`、`box-shadow`、`<section>/<p>/<span>/<strong>/<img>` 等基础标签
>
> **WeChat 兼容铁律**（本主题组件全部已按此写好，改动时必须遵守）：
> - 所有"装饰性空元素"（圆点、渐变分割线、装饰短横、时间线竖线）**必须在内部放 `<span leaf=""><br></span>` 占位**，否则微信会剥掉样式
> - **不要把 `font-size`/`border-bottom` 打在 `<strong>` 上**，也不要在同一个 `<p>` 里混多个不同 `font-size`——微信编辑器会自动"纠正"导致样式被重写。正确做法：拆成多个 `<p>`，每个 `<p>` 只有一个字号；高亮样式统一挂在外层 `<span>` 上
> - 不用 `position:absolute` 做划线/高亮，删除线用 `text-decoration:line-through`
> - 结构化区域没有内容时**整块删掉**，不留空 section

---

## 设计变量速查表

```
主色调：　　　　#D96C86
辅色：　　　　　#E89AAC
强调色：　　　　#7FA88A
浅底：　　　　　#FDF2F5
浅底2：　　　　#FBE7EC
卡片底：　　　　#FFFFFF
页面底色：　　　#FFFFFF
标题色：　　　　#4A3B40
正文色：　　　　#5C4A50
次要文字：　　　#A08C92
分隔线：　　　　#F3DDE3
线条装饰：　　　#EFC9D3
警示底色：　　　#FDF3EA
警示文字：　　　#8A5A2B
反面色：　　　　#C4576E（对比/否定专用）
主色文字：　　　#FFFFFF（实底上的字色）
强调色文字：　　#FFFFFF（实底上的字色）
正文字号：　　　14px
正文行高：　　　1.9
字间距：　　　　0.5px
最大宽度：　　　677px
内容边距：　　　0 20px
圆角：　　　　　18px
章节间距：　　　44px
```

字体栈：`-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif`

---

## 组件 1 全局容器

```html
<section style="max-width:677px;margin:0 auto;background:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;color:#5C4A50;line-height:1.9;letter-spacing:0.5px;overflow-x:hidden;">

  <!-- 所有组件放在这里 -->

</section>
```

---

## 组件 2 封面 cover

> **文案策略（先读，比代码重要）**：
> - 封面标题和公众号外标题是**两层标题**，必须视角错开——外标题卖"为什么点开"，封面卖"里面讲什么"
> - 已知外标题时，主标题**禁止原样复述**其核心关键词（产品名/功能名/场景词）；未知外标题时从五个视角（**数字反差 / 角色革命 / 案例串 / 方法论 / 情绪钩子**）自选一个直出，不停下来问
> - 产品名/功能名只允许出现在**底部品牌条**或**副标题关键词条**，不出现在大字主标题
> - 仅当用户要求"帮我定封面方向"时才列 3-5 个方向让用户选

```html
<section style="margin:0 0 32px;background:#FDF2F5;border-radius:24px;padding:34px 26px 26px;">
  <section style="display:flex;align-items:center;gap:8px;margin-bottom:22px;">
    <span style="background:#D96C86;color:#FFFFFF;font-size:10px;font-weight:700;padding:3px 10px;border-radius:999px;letter-spacing:1px;"><span leaf="">{{顶部标签}}</span></span>
    <span style="flex:1;height:1px;background:#F3DDE3;"><span leaf=""><br></span></span>
    <span style="font-size:10px;color:#A08C92;letter-spacing:1px;"><span leaf="">{{日期}}</span></span>
  </section>
  <p style="font-size:12px;color:#A08C92;margin:0 0 10px;letter-spacing:1px;"><span leaf="">{{眉题}}</span></p>
  <p style="font-size:25px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;font-weight:700;color:#4A3B40;margin:0;line-height:1.4;letter-spacing:1px;">
    <span leaf="">{{主标题行1}}</span>
  </p>
  <p style="font-size:25px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;font-weight:700;color:#D96C86;margin:0 0 16px;line-height:1.4;letter-spacing:1px;">
    <span leaf="">{{主标题行2}}</span>
  </p>
  <section style="width:36px;height:3px;background:#D96C86;border-radius:2px;margin-bottom:14px;"><span leaf=""><br></span></section>
  <p style="font-size:12.5px;color:#5C4A50;margin:0;line-height:1.85;"><span leaf="">{{副标题关键词}}</span></p>
  <section style="display:flex;gap:6px;margin-top:18px;">
    <span style="background:#FFFFFF;color:#D96C86;font-size:10px;padding:3px 10px;border-radius:999px;"><span leaf="">{{标签1}}</span></span>
    <span style="background:#FFFFFF;color:#A08C92;font-size:10px;padding:3px 10px;border-radius:999px;"><span leaf="">{{标签2}}</span></span>
  </section>
</section>
```

---

## 组件 3 目录 toc

2 个及以上章节时生成；目录位置以本主题骨架为准（见文末「完整文章模板骨架」）。末项固定为「写在最后」，编号 `///`。

```html
<section style="margin:0 0 30px;">
  <p style="font-size:10px;color:#A08C92;margin:0 0 10px;letter-spacing:1px;"><span leaf="">阅读地图</span></p>
  <section style="display:flex;flex-wrap:wrap;gap:8px;">
    <section style="width:47%;background:#FFFFFF;border:1px solid #F3DDE3;border-radius:14px;padding:12px 14px;">
      <p style="font-size:10px;color:#D96C86;font-weight:700;margin:0 0 4px;"><span leaf="">01</span></p>
      <p style="font-size:13px;font-weight:700;color:#4A3B40;margin:0 0 2px;"><span leaf="">{{章节名}}</span></p>
      <p style="font-size:10px;color:#A08C92;margin:0;"><span leaf="">{{副标题}}</span></p>
    </section>
    <section style="width:47%;background:#FFFFFF;border:1px solid #F3DDE3;border-radius:14px;padding:12px 14px;">
      <p style="font-size:10px;color:#D96C86;font-weight:700;margin:0 0 4px;"><span leaf="">02</span></p>
      <p style="font-size:13px;font-weight:700;color:#4A3B40;margin:0 0 2px;"><span leaf="">{{章节名}}</span></p>
      <p style="font-size:10px;color:#A08C92;margin:0;"><span leaf="">{{副标题}}</span></p>
    </section>
    <section style="width:47%;background:#FFFFFF;border:1px solid #F3DDE3;border-radius:14px;padding:12px 14px;">
      <p style="font-size:10px;color:#D96C86;font-weight:700;margin:0 0 4px;"><span leaf="">///</span></p>
      <p style="font-size:13px;font-weight:700;color:#4A3B40;margin:0 0 2px;"><span leaf="">写在最后</span></p>
      <p style="font-size:10px;color:#A08C92;margin:0;"><span leaf="">{{副标题}}</span></p>
    </section>
  </section>
</section>
```

---

## 组件 4 章节标题 chapter-title

首章用 `margin-top:16px`，后续章节用本主题默认 `@gap`（当前 44px）。末章编号改 `///`、`PART` 改 `LAST`。

```html
<section style="margin-top:44px;margin-bottom:26px;padding:0 20px;">
  <section style="display:flex;align-items:center;gap:12px;margin-bottom:20px;">
    <span style="width:40px;height:40px;background:#FFFFFF;border:1px solid #F3DDE3;border-radius:50%;color:#D96C86;font-size:14px;font-weight:800;text-align:center;line-height:38px;flex-shrink:0;"><span leaf="">{{01}}</span></span>
    <section style="flex:1;">
      <p style="margin:0 0 2px;font-size:18px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;font-weight:700;color:#4A3B40;letter-spacing:0.5px;"><span leaf="">{{中文标题}}</span></p>
      <p style="margin:0;font-size:10px;color:#A08C92;letter-spacing:1.5px;"><span leaf="">{{ENGLISH}}</span></p>
    </section>
    <span style="width:6px;height:6px;background:#7FA88A;border-radius:50%;"><span leaf=""><br></span></span>
  </section>

  <!-- 本章节正文内容放在这里 -->

</section>
```

---

## 组件 5 正文段落 paragraph

段间距较大时把 `margin-bottom` 改为 24px。

```html
<p style="margin:0 0 18px;font-size:14px;line-height:1.9;text-align:justify;">
  <span leaf="">{{正文内容}}</span>
</p>
```

---

## 组件 6 行内样式（9 种 + 使用原则）

### 6a. 主色加粗（核心概念、关键结论、品牌名）

```html
<strong style="color:#D96C86;font-weight:700;"><span leaf="">文字</span></strong>
```

### 6b. 主色浅底标签

```html
<span style="color:#D96C86;background:#FDF2F5;padding:1px 6px;border-radius:999px;font-weight:600;"><span leaf="">文字</span></span>
```

### 6c. 强调色渐变高亮（每段不超过 1–2 处）

```html
<span style="background:linear-gradient(120deg,#FBE7EC 0%,rgba(255,255,255,0) 100%);padding:0 4px;font-weight:600;color:#4A3B40;"><span leaf="">文字</span></span>
```

### 6d. 强调色底边（下划线效果）

```html
<span style="color:#4A3B40;font-weight:bold;border-bottom:3px solid #7FA88A;"><span leaf="">文字</span></span>
```

### 6e. 正文关键词下划线（**正文默认标记，逐段使用**）

```html
<span style="border-bottom:2px solid #F4C2CF;font-weight:600;"><span leaf="">文字</span></span>
```

### 6f. 反面色下划线（对比、否定、风险）

```html
<span style="border-bottom:2px solid #C4576E;"><span leaf="">文字</span></span>
```

### 6g. 行内代码

```html
<span style="background:#FDF2F5;color:#4A3B40;padding:2px 6px;border-radius:18px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;font-size:13px;font-weight:600;"><span leaf="">code</span></span>
```

### 6h. 获取方式标签

```html
<span style="background:#7FA88A;color:#FFFFFF;padding:2px 6px;border-radius:999px;font-size:13px;font-weight:700;"><span leaf="">「关键词」</span></span>
```

### 6i. 删除线（被淘汰的概念）

```html
<span style="background:#FDF2F5;color:#A08C92;padding:2px 6px;border-radius:999px;font-size:13px;text-decoration:line-through;font-weight:600;"><span leaf="">旧词</span></span>
```

---

## 组件 7 内容标签组（STEP / CASE / TOOL）

### 7a. step-label（步骤标签）

```html
<section style="margin-bottom:24px;">
  <section style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
    <span style="display:inline-block;background:#D96C86;color:#FFFFFF;font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;letter-spacing:1px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;"><span leaf="">STEP 01</span></span>
    <p style="font-size:15px;font-weight:800;color:#4A3B40;margin:0;"><span leaf="">{{步骤标题}}</span></p>
  </section>
  <p style="font-size:14px;margin:0 0 16px;color:#5C4A50;line-height:1.9;text-align:justify;"><span leaf="">{{步骤内容}}</span></p>
</section>
```

### 7b. case-label（案例标签）

```html
<section style="margin-bottom:28px;">
  <section style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
    <span style="display:inline-block;background:#FBE7EC;color:#D96C86;font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;letter-spacing:1px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;"><span leaf="">CASE 01</span></span>
    <p style="font-size:15px;font-weight:800;color:#4A3B40;margin:0;"><span leaf="">{{案例标题}}</span></p>
  </section>
  <!-- 案例内容 -->
</section>
```

### 7c. skill / tool-label（编号标签，可改 TOOL / SKILL / CASE）

```html
<section style="margin-bottom:28px;">
  <section style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
    <span style="display:inline-block;background:#FBE7EC;color:#4A3B40;font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;letter-spacing:1px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;"><span leaf="">TOOL 1</span></span>
    <p style="font-size:15px;font-weight:800;color:#4A3B40;margin:0;"><span leaf="">{{名称}}</span></p>
  </section>
</section>
```

---

## 组件 8 代码 / 命令 / Prompt

多行代码块不设主题专属组件，统一用 `common-components.md` 的 1a 深色代码块（每行一个 `<p style="margin:0">`，禁用 `white-space:pre`）。

### 8a. prompt-block（提示词展示）

```html
<p style="font-size:13px;color:#5C4A50;margin:0 0 16px;line-height:1.8;">
  <span style="display:inline-block;background:#D96C86;color:#FFFFFF;font-size:11px;font-weight:700;padding:1px 7px;border-radius:999px;margin-right:6px;vertical-align:middle;font-family:'Songti SC','SimSun','Noto Serif SC',serif;"><span leaf="">PROMPT</span></span>
  <span style="font-size:12px;color:#A08C92;font-weight:600;"><span leaf="">{{提示词内容}}</span></span>
</p>
```

### 8b. cmd-block（单行命令）

```html
<p style="font-size:13px;color:#5C4A50;margin:0 0 24px;line-height:1.8;">
  <span style="display:inline-block;background:#4A3B40;color:#FFFFFF;font-size:11px;font-weight:700;padding:1px 7px;border-radius:999px;margin-right:6px;vertical-align:middle;font-family:'Songti SC','SimSun','Noto Serif SC',serif;"><span leaf="">CMD</span></span>
  <span style="background:#FDF2F5;color:#4A3B40;padding:2px 6px;border-radius:18px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;font-size:13px;font-weight:600;"><span leaf="">{{命令内容}}</span></span>
</p>
```

---

## 组件 9 引用与亮点

### 9a. quote-box（引用框）

```html
<section style="background:#FDF2F5;border-radius:18px;padding:18px 20px;margin-bottom:24px;">
  <p style="font-size:24px;color:#E89AAC;margin:0 0 2px;line-height:1;font-family:'Songti SC','SimSun','Noto Serif SC',serif;"><span leaf="">“</span></p>
  <p style="font-size:13px;color:#5C4A50;margin:0;line-height:1.9;text-align:justify;">
    <span leaf="">{{引用内容，可嵌入主色加粗}}</span>
  </p>
</section>
```

### 9b. oneliner（一句话金句）

```html
<section style="background:#FFFFFF;border-radius:18px;padding:20px 18px;margin-bottom:26px;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,0.05);">
  <p style="margin:0;line-height:1.7;">
    <span style="font-size:17px;color:#D96C86;font-weight:700;letter-spacing:0.5px;"><span leaf="">{{亮点内容}}</span></span>
  </p>
</section>
```

### 9c. subtitle-highlight（小节标题）

```html
<p style="margin:0 0 16px;">
  <span style="background:#FDF2F5;color:#D96C86;font-size:14px;font-weight:700;padding:4px 12px;border-radius:999px;"><span leaf="">{{小节标题}}</span></span>
</p>
```

### 9d. center-divider（分隔）

```html
<section style="margin:0 0 22px;text-align:center;">
  <span style="display:inline-block;width:5px;height:5px;background:#E89AAC;border-radius:50%;margin:0 4px;"><span leaf=""><br></span></span>
  <span style="display:inline-block;width:5px;height:5px;background:#E89AAC;border-radius:50%;margin:0 4px;"><span leaf=""><br></span></span>
  <span style="display:inline-block;width:5px;height:5px;background:#E89AAC;border-radius:50%;margin:0 4px;"><span leaf=""><br></span></span>
</section>
```

---

## 组件 10 提示与信息

### 10a. warn-tip（踩坑提示，无框）

```html
<section style="margin-bottom:18px;">
  <p style="font-size:11px;font-weight:700;color:#C4576E;margin:0 0 5px;letter-spacing:1px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;"><span leaf="">！踩坑提示</span></p>
  <p style="font-size:13px;color:#5C4A50;margin:0;line-height:1.8;"><span leaf="">{{提示内容}}</span></p>
</section>
```

### 10b. accent-tip（正向提示，无框）

```html
<section style="margin-bottom:18px;">
  <p style="font-size:11px;font-weight:700;color:#D96C86;margin:0 0 5px;letter-spacing:1px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;"><span leaf="">✦ {{提示标题}}</span></p>
  <p style="font-size:13px;color:#5C4A50;margin:0;line-height:1.8;"><span leaf="">{{提示内容}}</span></p>
</section>
```

### 10c. warning-box（风险框）

```html
<section style="background:#FDF3EA;border-left:3px solid #8A5A2B;border-radius:18px;padding:12px 16px;margin-bottom:20px;">
  <p style="font-size:13px;color:#8A5A2B;margin:0;font-weight:700;line-height:1.8;"><span leaf="">{{警告内容}}</span></p>
</section>
```

### 10d. info-box（信息框）

```html
<section style="background:#FDF2F5;border-radius:18px;padding:14px 16px;margin-bottom:20px;">
  <p style="font-size:13px;color:#5C4A50;margin:0;line-height:1.85;text-align:justify;"><span leaf="">{{信息内容}}</span></p>
</section>
```

---

## 组件 11 布局组件

### 11a. pill-list（并列要点）

```html
<section style="margin-bottom:14px;">
  <p style="margin:0;">
    <span style="display:inline-block;font-size:13px;font-weight:700;color:#D96C86;background:#FDF2F5;padding:4px 12px;border-radius:999px;"><span leaf="">{{列表项文字}}</span></span>
  </p>
</section>
```

### 11b. flow-cards（三步流程）

```html
<section style="background:#FDF2F5;padding:16px;border-radius:24px;margin-bottom:24px;">
  <section style="display:flex;align-items:stretch;justify-content:center;gap:6px;">
    <section style="flex:1;text-align:center;padding:12px 8px;background:#D96C86;border-radius:18px;">
      <p style="font-size:13px;font-weight:800;color:#FFFFFF;margin:0 0 3px;"><span leaf="">{{步骤1标题}}</span></p>
      <p style="font-size:10px;color:#FFFFFF;margin:0;line-height:1.5;opacity:0.75;"><span leaf="">{{步骤1描述}}</span></p>
    </section>
    <section style="display:flex;align-items:center;color:#A08C92;font-size:13px;padding:0 2px;"><span leaf="">→</span></section>
    <section style="flex:1;text-align:center;padding:12px 8px;background:#FFFFFF;border:1px solid #F3DDE3;border-radius:18px;">
      <p style="font-size:13px;font-weight:800;color:#4A3B40;margin:0 0 3px;"><span leaf="">{{步骤2标题}}</span></p>
      <p style="font-size:10px;color:#A08C92;margin:0;line-height:1.5;"><span leaf="">{{步骤2描述}}</span></p>
    </section>
    <section style="display:flex;align-items:center;color:#A08C92;font-size:13px;padding:0 2px;"><span leaf="">→</span></section>
    <section style="flex:1;text-align:center;padding:12px 8px;background:#FFFFFF;border:1px solid #F3DDE3;border-radius:18px;">
      <p style="font-size:13px;font-weight:800;color:#D96C86;margin:0 0 3px;"><span leaf="">{{步骤3标题}}</span></p>
      <p style="font-size:10px;color:#A08C92;margin:0;line-height:1.5;"><span leaf="">{{步骤3描述}}</span></p>
    </section>
  </section>
  <p style="font-size:11px;color:#A08C92;text-align:center;margin:12px 0 0;"><span leaf="">{{底部说明}}</span></p>
</section>
```

### 11c. three-col-cards（三项对比）

```html
<section style="margin-bottom:28px;display:flex;align-items:stretch;gap:6px;">
  <section style="flex:1;padding:12px 8px;background:#D96C86;border-radius:18px;text-align:center;">
    <p style="font-size:13px;font-weight:800;color:#FFFFFF;margin:0 0 3px;"><span leaf="">{{卡片1标题}}</span></p>
    <p style="font-size:10px;color:#FFFFFF;margin:0;line-height:1.5;opacity:0.75;"><span leaf="">{{卡片1描述}}</span></p>
  </section>
  <section style="flex:1;padding:12px 8px;background:#FFFFFF;border:1px solid #F3DDE3;border-radius:18px;text-align:center;">
    <p style="font-size:13px;font-weight:800;color:#4A3B40;margin:0 0 3px;"><span leaf="">{{卡片2标题}}</span></p>
    <p style="font-size:10px;color:#A08C92;margin:0;line-height:1.5;"><span leaf="">{{卡片2描述}}</span></p>
  </section>
  <section style="flex:1;padding:12px 8px;background:#FFFFFF;border:1px solid #F3DDE3;border-radius:18px;text-align:center;">
    <p style="font-size:13px;font-weight:800;color:#4A3B40;margin:0 0 3px;"><span leaf="">{{卡片3标题}}</span></p>
    <p style="font-size:10px;color:#A08C92;margin:0;line-height:1.5;"><span leaf="">{{卡片3描述}}</span></p>
  </section>
</section>
```

### 11d. timeline（时间线，节点形状随族变化）

```html
<section style="display:flex;margin-bottom:26px;">
  <section style="display:flex;flex-direction:column;align-items:center;margin-right:14px;flex-shrink:0;">
    <section style="width:11px;height:11px;border-radius:50%;background:#D96C86;margin-top:5px;"><span leaf=""><br></span></section>
    <section style="width:1px;background:#F3DDE3;flex:1;margin-top:4px;min-height:46px;"><span leaf=""><br></span></section>
  </section>
  <section style="flex:1;padding-bottom:10px;">
    <section style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
      <span style="background:#FBE7EC;color:#D96C86;font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;"><span leaf="">{{CASE 01}}</span></span>
      <p style="font-size:15px;font-weight:800;color:#4A3B40;margin:0;"><span leaf="">{{标题}}</span></p>
    </section>
    <p style="font-size:10px;color:#A08C92;letter-spacing:1px;margin:0 0 10px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;"><span leaf="">{{日期 / 英文副标题}}</span></p>
    <p style="font-size:14px;color:#5C4A50;margin:0;line-height:1.9;text-align:justify;"><span leaf="">{{内容}}</span></p>
  </section>
</section>
```

### 11e. tool-card（工具/说明卡片）

```html
<section style="background:#FFFFFF;border:1px solid #F3DDE3;border-radius:24px;padding:18px 20px;margin-bottom:24px;box-shadow:0 4px 14px rgba(0,0,0,0.04);">
  <p style="font-size:13px;color:#5C4A50;margin:0;line-height:1.9;">
    <span leaf="">{{说明内容}}</span>
  </p>
</section>
```

### 11f. table（数据表，表头样式随族变化）

```html
<section style="margin-bottom:26px;border-radius:18px;overflow:hidden;border:1px solid #F3DDE3;">
  <table style="width:100%;border-collapse:collapse;font-size:13px;">
    <thead>
      <tr>
        <th style="background:#FDF2F5;color:#D96C86;font-weight:700;padding:10px 12px;text-align:left;"><span leaf="">{{列标题1}}</span></th>
        <th style="background:#FDF2F5;color:#D96C86;font-weight:700;padding:10px 12px;text-align:left;"><span leaf="">{{列标题2}}</span></th>
        <th style="background:#FDF2F5;color:#D96C86;font-weight:700;padding:10px 12px;text-align:left;"><span leaf="">{{列标题3}}</span></th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="padding:10px 12px;border-top:1px solid #F3DDE3;color:#5C4A50;"><span leaf="">{{内容}}</span></td>
        <td style="padding:10px 12px;border-top:1px solid #F3DDE3;color:#5C4A50;"><span leaf="">{{内容}}</span></td>
        <td style="padding:10px 12px;border-top:1px solid #F3DDE3;color:#5C4A50;"><span leaf="">{{内容}}</span></td>
      </tr>
      <tr>
        <td style="padding:10px 12px;border-top:1px solid #F3DDE3;color:#5C4A50;"><span leaf="">{{内容}}</span></td>
        <td style="padding:10px 12px;border-top:1px solid #F3DDE3;color:#5C4A50;"><span leaf="">{{内容}}</span></td>
        <td style="padding:10px 12px;border-top:1px solid #F3DDE3;color:#5C4A50;"><span leaf="">{{内容}}</span></td>
      </tr>
    </tbody>
  </table>
</section>
```

### 11g. ordered-list（编号列表）

```html
<section style="margin-bottom:24px;">
  <section style="display:flex;align-items:flex-start;gap:10px;margin-bottom:11px;">
    <span style="display:inline-block;width:20px;height:20px;background:#D96C86;color:#FFFFFF;font-size:11px;font-weight:700;text-align:center;line-height:20px;border-radius:999px;flex-shrink:0;margin-top:3px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;"><span leaf="">1</span></span>
    <p style="font-size:14px;color:#5C4A50;margin:0;line-height:1.9;flex:1;"><span leaf="">{{列表项内容}}</span></p>
  </section>
  <section style="display:flex;align-items:flex-start;gap:10px;margin-bottom:11px;">
    <span style="display:inline-block;width:20px;height:20px;background:#D96C86;color:#FFFFFF;font-size:11px;font-weight:700;text-align:center;line-height:20px;border-radius:999px;flex-shrink:0;margin-top:3px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;"><span leaf="">2</span></span>
    <p style="font-size:14px;color:#5C4A50;margin:0;line-height:1.9;flex:1;"><span leaf="">{{列表项内容}}</span></p>
  </section>
  <section style="display:flex;align-items:flex-start;gap:10px;">
    <span style="display:inline-block;width:20px;height:20px;background:#D96C86;color:#FFFFFF;font-size:11px;font-weight:700;text-align:center;line-height:20px;border-radius:999px;flex-shrink:0;margin-top:3px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;"><span leaf="">3</span></span>
    <p style="font-size:14px;color:#5C4A50;margin:0;line-height:1.9;flex:1;"><span leaf="">{{列表项内容}}</span></p>
  </section>
</section>
```

---

## 组件 12 媒体组件

### 12a. image（图片容器）

```html
<section style="text-align:center;margin-bottom:24px;border-radius:18px;overflow:hidden;">
  <!-- 保留原始图片代码不修改 -->
</section>
```

### 12b. video-card（视频容器）

```html
<section style="background:#FFFFFF;border-radius:24px;padding:12px;margin-bottom:30px;border:1px solid #F3DDE3;">
  <section style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
    <span style="width:6px;height:6px;background:#D96C86;border-radius:50%;"><span leaf=""><br></span></span>
    <span style="font-size:10px;color:#D96C86;font-weight:700;letter-spacing:1px;font-family:'Songti SC','SimSun','Noto Serif SC',serif;"><span leaf="">VIDEO 01</span></span>
    <span style="flex:1;height:1px;background:#F3DDE3;"><span leaf=""><br></span></span>
    <span style="font-size:11px;color:#A08C92;"><span leaf="">{{视频说明}}</span></span>
  </section>
  <section style="border-radius:18px;overflow:hidden;">
    <!-- 保留原始视频代码不修改 -->
  </section>
</section>
```

---

## 组件 13 结尾组件

**签名文案适配**：作者签名（"我是 {{作者名}}…"两段，默认占位、由用户替换）以正文段落（组件 5）形式放在三连区**之前**；三连区内部文案保持固定句式。

### 13a. footer-cta（互动三连区）

```html
<section style="background:#FDF2F5;border-radius:24px;padding:28px 20px 22px;text-align:center;margin:34px 0 24px;">
  <p style="font-size:13px;font-weight:700;color:#4A3B40;margin:0 0 16px;line-height:1.7;">
    <span leaf="">既然看到这里了，如果觉得有用，随手点个赞、在看、转发三连吧。</span>
  </p>
  <section style="display:flex;justify-content:center;gap:10px;">
    <span style="background:#FFFFFF;color:#5C4A50;font-size:11px;padding:6px 14px;border-radius:999px;"><span leaf="">点赞</span></span>
    <span style="background:#FFFFFF;color:#5C4A50;font-size:11px;padding:6px 14px;border-radius:999px;"><span leaf="">在看</span></span>
    <span style="background:#D96C86;color:#FFFFFF;font-size:11px;padding:6px 14px;border-radius:999px;font-weight:700;"><span leaf="">转发</span></span>
  </section>
  <p style="font-size:9px;color:#A08C92;letter-spacing:2px;margin:16px 0 0;"><span leaf="">THANKS FOR READING</span></p>
</section>
```

### 13b. brand-card（品牌尾图）

```html
<section style="text-align:center;" nodeleaf="">
  <!-- 保留原始品牌尾图代码不修改 -->
</section>
```

---

## 完整文章模板骨架

```html
<section style="max-width:677px;margin:0 auto;background:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;color:#5C4A50;line-height:1.9;letter-spacing:0.5px;overflow-x:hidden;">

  <!-- 1. 封面（组件2，浅底大圆角卡，无边框） -->

  <!-- 2. 目录（组件3，两列圆角卡片，紧跟封面） -->

  <!-- 3. 前言正文（组件5 × N，放 0 20px 的 section 内） -->

  <!-- 4. 第一章（组件4，圆形编号 + 宋体标题） -->

  <!-- 5. 第二章…第 N 章（组件4，margin-top:44px） -->

  <!-- 6. 结语章（组件4 变体：编号 ///，章名"写在最后"） -->

  <!-- 7. 签名段落（组件5） -->

  <!-- 8. 互动三连（组件13a，浅底圆角卡） -->

  <!-- 9. 品牌尾图（组件13b，有素材才加） -->

</section>
```

**骨架顺序铁律**：目录的插入位置以本骨架为准，不要套用其它主题的位置；换主题等于全篇重排。

---

## 视觉层级（3 层递进）

| 层级 | 样式 | 用途 | 频率 |
|------|------|------|------|
| **锚点层** | 主色加粗 6a / 强调色底边 6d / 金句 9b | 核心概念、产品名、关键结论 | 全文 ≤5 处 |
| **标记层** | 正文下划线 6e（默认）/ 渐变高亮 6c | 正文关键词强调 | 每段 1~3 处 |
| **容器层** | 引用 9a / 提示 10x / 要点 11a / 卡片 11x | 引用、旁注、提示、结构化信息 | 按需 |

**克制原则**：
- 强调色每段不超过 1–2 处；一段内不超过 2 种高亮效果
- 反面色下划线只用于对比/否定，不做普通强调
- 主色实底只出现在封面、章节条、首卡等结构位，正文内不铺色块

---

## 文章类型 → 组件组合配方

按 SKILL.md 第 3 步判定的文章类型选配方；核心组件构成本篇的排版主旋律，点缀组件一篇文章不超过 3 种。

| 文章类型 | 核心组件组合 | 点缀组件 |
|---|---|---|
| 教程/操作指南 | step-label 7a + prompt/cmd 8a/8b + 代码块（通用库1a） | warn-tip 10a、accent-tip 10b、flow-cards 11b |
| 盘点/工具清单 | tool-label 7c + tool-card 11e + pill-list 11a | table 11f、oneliner 9b |
| 观点/深度分析 | paragraph 5 + quote-box 9a + oneliner 9b | center-divider 9d、subtitle 9c |
| 访谈/人物特稿 | paragraph 5 + quote-box 9a（引语）+ timeline 11d | oneliner 9b、center-divider 9d |
| 数据复盘/报告 | three-col-cards 11c + table 11f + ordered-list 11g | info-box 10d、渐变高亮 6c |
| 生活/情感随笔 | paragraph 5 + oneliner 9b + center-divider 9d | quote-box 9a（少量） |
| 案例实战 | case-label 7b / timeline 11d + step-label 7a | prompt-block 8a、warning-box 10c |

所有类型共用固定结构：封面 2 + 目录 3 + 章节标题 4 + 签名/三连 13。

---

## Markdown → 樱花粉白排版 映射规则

| Markdown 元素 | 对应组件 | 说明 |
|---|---|---|
| `# 标题` | 不使用 | 公众号标题在平台设置；封面主标题从中提炼（视角错开） |
| 文章开头 `> 引言` | 组件 9b oneliner 或并入封面副标题 | 开头金句 |
| `## 章节标题` | 组件 4 chapter-title | 01/02/03…，末章 `///` |
| `### 子标题` | 组件 9c subtitle-highlight | 小节标题 |
| 普通段落 | 组件 5 paragraph | 每段主动标 1~3 处下划线 6e |
| `**加粗文字**` | 组件 6a 主色加粗 | 核心概念/品牌名 |
| `==高亮文字==` | 组件 6c 渐变高亮 | 每段 ≤2 处 |
| `<u>下划线</u>` / `++文字++` | 组件 6e 正文下划线 | 次要强调 |
| `~~删除线~~` | 组件 6i 删除线 | 被淘汰的概念 |
| `> 引用段落`（非开头） | 组件 9a quote-box | 本主题引用样式 |
| 核心金句 | 组件 9b / 9d | 视觉焦点 |
| 操作步骤 | 组件 7a step-label（+ 8a/8b） | STEP 01/02… |
| 案例/场景 | 组件 7b case-label 或 11d timeline | CASE 01/02… |
| 技能/工具清单 | 组件 7c + 11e tool-card | |
| Prompt 提示词 | 组件 8a（短）/ 通用库 1a（长） | |
| 单行命令 | 组件 8b cmd-block | |
| ` ``` 多行代码块 ``` ` | 通用库 1a 深色（默认）/ 1b 浅色 | 每行一个 `<p style="margin:0">` |
| 行内 `` `code` `` | 组件 6g 代码标签 | |
| 并列要点 | 组件 11a pill-list | |
| 流程（3 步） | 组件 11b flow-cards | 箭头可换 × 做对比 |
| 三项对比 | 组件 11c three-col-cards | |
| 递进/时间脉络 | 组件 11d timeline | |
| Markdown 表格 | 组件 11f table | 表头样式随族不同 |
| `1. 2. 3.` 编号列表 | 组件 11g ordered-list | |
| 注意/警告 | 组件 10a warn-tip / 10c warning-box | |
| 亮点提示 | 组件 10b accent-tip / 10d info-box | |
| `![](图片)` | 组件 12a image | 原图代码保留 |
| 视频 | 组件 12b video-card | 原视频代码保留 |
| 文末 | 组件 13a footer-cta（+ 13b brand-card） | 签名段落放三连前 |
