# 公众号排版组件库 —— 雾霭蓝灰

> **使用说明**：本组件库为「雾霭蓝灰」主题（MIST SLATE），所有组件使用**内联样式**，可直接复制粘贴到微信公众号编辑器。
>
> **设计风格**：雾霭蓝灰白皮书风。全直角、细线分层、超大编号做装饰，橙只做强调色出现；正文灰蓝、标题近黑，密度中等偏松。适合行业方法论、白皮书、B 端观点与深度复盘。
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
主色调：　　　　#4A5B6B
辅色：　　　　　#6B7C8C
强调色：　　　　#B4683C
浅底：　　　　　#F2F3EF
浅底2：　　　　#E8EAE4
卡片底：　　　　#FFFFFF
页面底色：　　　#FAFAF7
标题色：　　　　#1F2933
正文色：　　　　#4B5563
次要文字：　　　#8A94A0
分隔线：　　　　#E3E4DF
线条装饰：　　　#C9CFD6
警示底色：　　　#F7EFE7
警示文字：　　　#8A4A2B
反面色：　　　　#B04A3A（对比/否定专用）
主色文字：　　　#FFFFFF（实底上的字色）
强调色文字：　　#FFFFFF（实底上的字色）
正文字号：　　　14px
正文行高：　　　1.95
字间距：　　　　0.3px
最大宽度：　　　677px
内容边距：　　　0 20px
圆角：　　　　　2px
章节间距：　　　56px
```

字体栈：`-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif`

---

## 组件 1 全局容器

```html
<section style="max-width:677px;margin:0 auto;background:#FAFAF7;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;color:#4B5563;line-height:1.95;letter-spacing:0.3px;overflow-x:hidden;">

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
<section style="margin:0 0 36px;padding:0 0 26px;border-bottom:1px solid #C9CFD6;">
  <section style="height:3px;width:46px;background:#4A5B6B;margin-bottom:24px;"><span leaf=""><br></span></section>
  <section style="display:flex;align-items:center;justify-content:space-between;margin-bottom:26px;">
    <span style="font-size:10px;font-weight:700;letter-spacing:3px;color:#4A5B6B;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">{{顶部标签}}</span></span>
    <span style="font-size:10px;color:#8A94A0;letter-spacing:1px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">{{日期}}</span></span>
  </section>
  <p style="font-size:12px;color:#8A94A0;margin:0 0 12px;letter-spacing:1px;"><span leaf="">{{眉题}}</span></p>
  <p style="font-size:27px;font-weight:800;color:#1F2933;margin:0;line-height:1.28;letter-spacing:-0.5px;">
    <span leaf="">{{主标题行1}}</span>
  </p>
  <p style="font-size:27px;font-weight:800;color:#4A5B6B;margin:0 0 18px;line-height:1.28;letter-spacing:-0.5px;">
    <span leaf="">{{主标题行2}}</span>
  </p>
  <p style="font-size:13px;color:#4B5563;margin:0;line-height:1.8;"><span leaf="">{{副标题关键词}}</span></p>
  <section style="margin-top:22px;display:flex;align-items:center;gap:8px;">
    <span style="border:1px solid #E3E4DF;color:#8A94A0;font-size:10px;padding:2px 8px;letter-spacing:1px;"><span leaf="">{{标签1}}</span></span>
    <span style="border:1px solid #E3E4DF;color:#8A94A0;font-size:10px;padding:2px 8px;letter-spacing:1px;"><span leaf="">{{标签2}}</span></span>
    <span style="flex:1;height:1px;background:#E3E4DF;"><span leaf=""><br></span></span>
  </section>
</section>
```

---

## 组件 3 目录 toc

2 个及以上章节时生成；目录位置以本主题骨架为准（见文末「完整文章模板骨架」）。末项固定为「写在最后」，编号 `///`。

```html
<section style="margin:0 0 34px;">
  <p style="font-size:9px;color:#8A94A0;margin:0 0 10px;letter-spacing:2px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">CONTENTS</span></p>
  <section style="display:flex;align-items:baseline;gap:12px;padding:9px 0;border-bottom:1px solid #E3E4DF;">
    <span style="font-size:10px;font-weight:700;color:#4A5B6B;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;width:16px;"><span leaf="">01</span></span>
    <span style="font-size:14px;font-weight:700;color:#1F2933;"><span leaf="">{{章节名}}</span></span>
    <span style="flex:1;"></span>
    <span style="font-size:10px;color:#8A94A0;letter-spacing:1px;"><span leaf="">{{副标题}}</span></span>
  </section>
  <section style="display:flex;align-items:baseline;gap:12px;padding:9px 0;border-bottom:1px solid #E3E4DF;">
    <span style="font-size:10px;font-weight:700;color:#8A94A0;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;width:16px;"><span leaf="">02</span></span>
    <span style="font-size:14px;color:#1F2933;"><span leaf="">{{章节名}}</span></span>
    <span style="flex:1;"></span>
    <span style="font-size:10px;color:#8A94A0;letter-spacing:1px;"><span leaf="">{{副标题}}</span></span>
  </section>
  <section style="display:flex;align-items:baseline;gap:12px;padding:9px 0;">
    <span style="font-size:10px;font-weight:700;color:#8A94A0;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;width:16px;"><span leaf="">///</span></span>
    <span style="font-size:14px;color:#1F2933;"><span leaf="">写在最后</span></span>
    <span style="flex:1;"></span>
    <span style="font-size:10px;color:#8A94A0;letter-spacing:1px;"><span leaf="">{{副标题}}</span></span>
  </section>
</section>
```

---

## 组件 4 章节标题 chapter-title

首章用 `margin-top:16px`，后续章节用本主题默认 `@gap`（当前 56px）。末章编号改 `///`、`PART` 改 `LAST`。

```html
<section style="margin-top:56px;margin-bottom:30px;padding:0 20px;">
  <section style="display:flex;align-items:flex-end;gap:14px;padding-bottom:10px;border-bottom:2px solid #C9CFD6;margin-bottom:22px;">
    <p style="margin:0;font-size:44px;font-weight:300;color:#C9CFD6;line-height:0.8;letter-spacing:-2px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;">
      <span leaf="">{{01}}</span>
    </p>
    <section style="flex:1;padding-bottom:2px;">
      <p style="margin:0 0 2px;font-size:18px;font-weight:800;color:#1F2933;letter-spacing:0.5px;">
        <span leaf="">{{中文标题}}</span>
      </p>
      <p style="margin:0;font-size:10px;color:#8A94A0;letter-spacing:2px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;">
        <span leaf="">{{ENGLISH}}</span>
      </p>
    </section>
    <p style="margin:0;font-size:9px;color:#8A94A0;letter-spacing:1px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;padding-bottom:4px;">
      <span leaf="">PART</span>
    </p>
  </section>

  <!-- 本章节正文内容放在这里 -->

</section>
```

---

## 组件 5 正文段落 paragraph

段间距较大时把 `margin-bottom` 改为 24px。

```html
<p style="margin:0 0 18px;font-size:14px;line-height:1.95;text-align:justify;">
  <span leaf="">{{正文内容}}</span>
</p>
```

---

## 组件 6 行内样式（9 种 + 使用原则）

### 6a. 主色加粗（核心概念、关键结论、品牌名）

```html
<strong style="color:#4A5B6B;font-weight:700;"><span leaf="">文字</span></strong>
```

### 6b. 主色浅底标签

```html
<span style="color:#4A5B6B;background:#F2F3EF;padding:1px 6px;border-radius:2px;font-weight:600;"><span leaf="">文字</span></span>
```

### 6c. 强调色渐变高亮（每段不超过 1–2 处）

```html
<span style="background:linear-gradient(120deg,#E8EAE4 0%,rgba(255,255,255,0) 100%);padding:0 4px;font-weight:600;color:#1F2933;"><span leaf="">文字</span></span>
```

### 6d. 强调色底边（下划线效果）

```html
<span style="color:#1F2933;font-weight:bold;border-bottom:3px solid #B4683C;"><span leaf="">文字</span></span>
```

### 6e. 正文关键词下划线（**正文默认标记，逐段使用**）

```html
<span style="border-bottom:2px solid #C9CFD6;font-weight:600;"><span leaf="">文字</span></span>
```

### 6f. 反面色下划线（对比、否定、风险）

```html
<span style="border-bottom:2px solid #B04A3A;"><span leaf="">文字</span></span>
```

### 6g. 行内代码

```html
<span style="background:#F2F3EF;color:#1F2933;padding:2px 6px;border-radius:2px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;font-size:13px;font-weight:600;"><span leaf="">code</span></span>
```

### 6h. 获取方式标签

```html
<span style="background:#B4683C;color:#FFFFFF;padding:2px 6px;border-radius:2px;font-size:13px;font-weight:700;"><span leaf="">「关键词」</span></span>
```

### 6i. 删除线（被淘汰的概念）

```html
<span style="background:#F2F3EF;color:#8A94A0;padding:2px 6px;border-radius:2px;font-size:13px;text-decoration:line-through;font-weight:600;"><span leaf="">旧词</span></span>
```

---

## 组件 7 内容标签组（STEP / CASE / TOOL）

### 7a. step-label（步骤标签）

```html
<section style="margin-bottom:24px;">
  <section style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
    <span style="display:inline-block;background:#4A5B6B;color:#FFFFFF;font-size:10px;font-weight:700;padding:2px 8px;border-radius:2px;letter-spacing:1px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">STEP 01</span></span>
    <p style="font-size:15px;font-weight:800;color:#1F2933;margin:0;"><span leaf="">{{步骤标题}}</span></p>
  </section>
  <p style="font-size:14px;margin:0 0 16px;color:#4B5563;line-height:1.95;text-align:justify;"><span leaf="">{{步骤内容}}</span></p>
</section>
```

### 7b. case-label（案例标签）

```html
<section style="margin-bottom:28px;">
  <section style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
    <span style="display:inline-block;background:#E8EAE4;color:#4A5B6B;font-size:10px;font-weight:700;padding:2px 8px;border-radius:2px;letter-spacing:1px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">CASE 01</span></span>
    <p style="font-size:15px;font-weight:800;color:#1F2933;margin:0;"><span leaf="">{{案例标题}}</span></p>
  </section>
  <!-- 案例内容 -->
</section>
```

### 7c. skill / tool-label（编号标签，可改 TOOL / SKILL / CASE）

```html
<section style="margin-bottom:28px;">
  <section style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
    <span style="display:inline-block;background:#E8EAE4;color:#1F2933;font-size:10px;font-weight:700;padding:2px 8px;border-radius:2px;letter-spacing:1px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">TOOL 1</span></span>
    <p style="font-size:15px;font-weight:800;color:#1F2933;margin:0;"><span leaf="">{{名称}}</span></p>
  </section>
</section>
```

---

## 组件 8 代码 / 命令 / Prompt

多行代码块不设主题专属组件，统一用 `common-components.md` 的 1a 深色代码块（每行一个 `<p style="margin:0">`，禁用 `white-space:pre`）。

### 8a. prompt-block（提示词展示）

```html
<p style="font-size:13px;color:#4B5563;margin:0 0 16px;line-height:1.8;">
  <span style="display:inline-block;background:#4A5B6B;color:#FFFFFF;font-size:11px;font-weight:700;padding:1px 7px;border-radius:2px;margin-right:6px;vertical-align:middle;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">PROMPT</span></span>
  <span style="font-size:12px;color:#8A94A0;font-weight:600;"><span leaf="">{{提示词内容}}</span></span>
</p>
```

### 8b. cmd-block（单行命令）

```html
<p style="font-size:13px;color:#4B5563;margin:0 0 24px;line-height:1.8;">
  <span style="display:inline-block;background:#1F2933;color:#FAFAF7;font-size:11px;font-weight:700;padding:1px 7px;border-radius:2px;margin-right:6px;vertical-align:middle;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">CMD</span></span>
  <span style="background:#F2F3EF;color:#1F2933;padding:2px 6px;border-radius:2px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;font-size:13px;font-weight:600;"><span leaf="">{{命令内容}}</span></span>
</p>
```

---

## 组件 9 引用与亮点

### 9a. quote-box（引用框）

```html
<section style="background:#F2F3EF;border-left:3px solid #4A5B6B;padding:14px 18px;margin-bottom:24px;text-align:justify;">
  <p style="font-size:13px;color:#4B5563;margin:0;line-height:1.8;">
    <span leaf="">{{引用内容，可嵌入主色加粗}}</span>
  </p>
</section>
```

### 9b. oneliner（一句话金句）

```html
<section style="border-top:1px solid #C9CFD6;border-bottom:1px solid #C9CFD6;padding:18px 10px;margin-bottom:28px;text-align:center;">
  <p style="margin:0;line-height:1.7;">
    <span style="font-size:18px;color:#4A5B6B;font-weight:700;letter-spacing:0.5px;"><span leaf="">{{亮点内容}}</span></span>
  </p>
</section>
```

### 9c. subtitle-highlight（小节标题）

```html
<p style="font-size:15px;font-weight:800;color:#1F2933;margin:0 0 16px;padding-bottom:6px;border-bottom:1px solid #C9CFD6;">
  <span leaf="">{{小节标题}}</span>
</p>
```

### 9d. center-divider（分隔）

```html
<section style="margin:0 0 22px;display:flex;align-items:center;justify-content:center;gap:10px;">
  <span style="width:28px;height:1px;background:#C9CFD6;"><span leaf=""><br></span></span>
  <span style="font-size:9px;color:#4A5B6B;"><span leaf="">◆</span></span>
  <span style="width:28px;height:1px;background:#C9CFD6;"><span leaf=""><br></span></span>
</section>
```

---

## 组件 10 提示与信息

### 10a. warn-tip（踩坑提示，无框）

```html
<section style="margin-bottom:18px;">
  <p style="font-size:11px;font-weight:700;color:#B04A3A;margin:0 0 5px;letter-spacing:1px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">！踩坑提示</span></p>
  <p style="font-size:13px;color:#4B5563;margin:0;line-height:1.8;"><span leaf="">{{提示内容}}</span></p>
</section>
```

### 10b. accent-tip（正向提示，无框）

```html
<section style="margin-bottom:18px;">
  <p style="font-size:11px;font-weight:700;color:#4A5B6B;margin:0 0 5px;letter-spacing:1px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">✦ {{提示标题}}</span></p>
  <p style="font-size:13px;color:#4B5563;margin:0;line-height:1.8;"><span leaf="">{{提示内容}}</span></p>
</section>
```

### 10c. warning-box（风险框）

```html
<section style="background:#F7EFE7;border-left:3px solid #8A4A2B;border-radius:2px;padding:12px 16px;margin-bottom:20px;">
  <p style="font-size:13px;color:#8A4A2B;margin:0;font-weight:700;line-height:1.8;"><span leaf="">{{警告内容}}</span></p>
</section>
```

### 10d. info-box（信息框）

```html
<section style="background:#F2F3EF;border-radius:2px;padding:14px 16px;margin-bottom:20px;">
  <p style="font-size:13px;color:#4B5563;margin:0;line-height:1.85;text-align:justify;"><span leaf="">{{信息内容}}</span></p>
</section>
```

---

## 组件 11 布局组件

### 11a. pill-list（并列要点）

```html
<section style="margin-bottom:14px;">
  <p style="margin:0 0 6px;">
    <span style="border-left:2px solid #4A5B6B;padding-left:8px;font-size:13px;font-weight:700;color:#1F2933;"><span leaf="">{{列表项文字}}</span></span>
  </p>
</section>
```

### 11b. flow-cards（三步流程）

```html
<section style="background:#F2F3EF;padding:16px;border-radius:4px;margin-bottom:24px;">
  <section style="display:flex;align-items:stretch;justify-content:center;gap:6px;">
    <section style="flex:1;text-align:center;padding:12px 8px;background:#4A5B6B;border-radius:2px;">
      <p style="font-size:13px;font-weight:800;color:#FFFFFF;margin:0 0 3px;"><span leaf="">{{步骤1标题}}</span></p>
      <p style="font-size:10px;color:#FFFFFF;margin:0;line-height:1.5;opacity:0.75;"><span leaf="">{{步骤1描述}}</span></p>
    </section>
    <section style="display:flex;align-items:center;color:#8A94A0;font-size:13px;padding:0 2px;"><span leaf="">→</span></section>
    <section style="flex:1;text-align:center;padding:12px 8px;background:#FFFFFF;border:1px solid #E3E4DF;border-radius:2px;">
      <p style="font-size:13px;font-weight:800;color:#1F2933;margin:0 0 3px;"><span leaf="">{{步骤2标题}}</span></p>
      <p style="font-size:10px;color:#8A94A0;margin:0;line-height:1.5;"><span leaf="">{{步骤2描述}}</span></p>
    </section>
    <section style="display:flex;align-items:center;color:#8A94A0;font-size:13px;padding:0 2px;"><span leaf="">→</span></section>
    <section style="flex:1;text-align:center;padding:12px 8px;background:#FFFFFF;border:1px solid #E3E4DF;border-radius:2px;">
      <p style="font-size:13px;font-weight:800;color:#4A5B6B;margin:0 0 3px;"><span leaf="">{{步骤3标题}}</span></p>
      <p style="font-size:10px;color:#8A94A0;margin:0;line-height:1.5;"><span leaf="">{{步骤3描述}}</span></p>
    </section>
  </section>
  <p style="font-size:11px;color:#8A94A0;text-align:center;margin:12px 0 0;"><span leaf="">{{底部说明}}</span></p>
</section>
```

### 11c. three-col-cards（三项对比）

```html
<section style="margin-bottom:28px;display:flex;align-items:stretch;gap:6px;">
  <section style="flex:1;padding:12px 8px;background:#4A5B6B;border-radius:2px;text-align:center;">
    <p style="font-size:13px;font-weight:800;color:#FFFFFF;margin:0 0 3px;"><span leaf="">{{卡片1标题}}</span></p>
    <p style="font-size:10px;color:#FFFFFF;margin:0;line-height:1.5;opacity:0.75;"><span leaf="">{{卡片1描述}}</span></p>
  </section>
  <section style="flex:1;padding:12px 8px;background:#FFFFFF;border:1px solid #E3E4DF;border-radius:2px;text-align:center;">
    <p style="font-size:13px;font-weight:800;color:#1F2933;margin:0 0 3px;"><span leaf="">{{卡片2标题}}</span></p>
    <p style="font-size:10px;color:#8A94A0;margin:0;line-height:1.5;"><span leaf="">{{卡片2描述}}</span></p>
  </section>
  <section style="flex:1;padding:12px 8px;background:#FFFFFF;border:1px solid #E3E4DF;border-radius:2px;text-align:center;">
    <p style="font-size:13px;font-weight:800;color:#1F2933;margin:0 0 3px;"><span leaf="">{{卡片3标题}}</span></p>
    <p style="font-size:10px;color:#8A94A0;margin:0;line-height:1.5;"><span leaf="">{{卡片3描述}}</span></p>
  </section>
</section>
```

### 11d. timeline（时间线，节点形状随族变化）

```html
<section style="display:flex;margin-bottom:26px;">
  <section style="display:flex;flex-direction:column;align-items:center;margin-right:14px;flex-shrink:0;">
    <section style="width:11px;height:11px;border-radius:0;background:#4A5B6B;margin-top:5px;"><span leaf=""><br></span></section>
    <section style="width:1px;background:#E3E4DF;flex:1;margin-top:4px;min-height:46px;"><span leaf=""><br></span></section>
  </section>
  <section style="flex:1;padding-bottom:10px;">
    <section style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
      <span style="background:#E8EAE4;color:#4A5B6B;font-size:10px;font-weight:700;padding:2px 8px;border-radius:2px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">{{CASE 01}}</span></span>
      <p style="font-size:15px;font-weight:800;color:#1F2933;margin:0;"><span leaf="">{{标题}}</span></p>
    </section>
    <p style="font-size:10px;color:#8A94A0;letter-spacing:1px;margin:0 0 10px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">{{日期 / 英文副标题}}</span></p>
    <p style="font-size:14px;color:#4B5563;margin:0;line-height:1.95;text-align:justify;"><span leaf="">{{内容}}</span></p>
  </section>
</section>
```

### 11e. tool-card（工具/说明卡片）

```html
<section style="background:#FFFFFF;border:1px solid #E3E4DF;border-radius:4px;padding:18px 20px;margin-bottom:24px;box-shadow:0 4px 14px rgba(0,0,0,0.04);">
  <p style="font-size:13px;color:#4B5563;margin:0;line-height:1.9;">
    <span leaf="">{{说明内容}}</span>
  </p>
</section>
```

### 11f. table（数据表，表头样式随族变化）

```html
<section style="margin-bottom:26px;">
  <table style="width:100%;border-collapse:collapse;font-size:13px;">
    <thead>
      <tr>
        <th style="border-top:2px solid #C9CFD6;border-bottom:1px solid #C9CFD6;color:#1F2933;font-weight:700;padding:10px 8px;text-align:left;"><span leaf="">{{列标题1}}</span></th>
        <th style="border-top:2px solid #C9CFD6;border-bottom:1px solid #C9CFD6;color:#1F2933;font-weight:700;padding:10px 8px;text-align:left;"><span leaf="">{{列标题2}}</span></th>
        <th style="border-top:2px solid #C9CFD6;border-bottom:1px solid #C9CFD6;color:#1F2933;font-weight:700;padding:10px 8px;text-align:left;"><span leaf="">{{列标题3}}</span></th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="border-bottom:1px solid #E3E4DF;padding:10px 8px;color:#4B5563;"><span leaf="">{{内容}}</span></td>
        <td style="border-bottom:1px solid #E3E4DF;padding:10px 8px;color:#4B5563;"><span leaf="">{{内容}}</span></td>
        <td style="border-bottom:1px solid #E3E4DF;padding:10px 8px;color:#4B5563;"><span leaf="">{{内容}}</span></td>
      </tr>
      <tr>
        <td style="border-bottom:1px solid #C9CFD6;padding:10px 8px;color:#4B5563;"><span leaf="">{{内容}}</span></td>
        <td style="border-bottom:1px solid #C9CFD6;padding:10px 8px;color:#4B5563;"><span leaf="">{{内容}}</span></td>
        <td style="border-bottom:1px solid #C9CFD6;padding:10px 8px;color:#4B5563;"><span leaf="">{{内容}}</span></td>
      </tr>
    </tbody>
  </table>
</section>
```

### 11g. ordered-list（编号列表）

```html
<section style="margin-bottom:24px;">
  <section style="display:flex;align-items:flex-start;gap:10px;margin-bottom:11px;">
    <span style="display:inline-block;width:20px;height:20px;background:#4A5B6B;color:#FFFFFF;font-size:11px;font-weight:700;text-align:center;line-height:20px;border-radius:2px;flex-shrink:0;margin-top:3px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">1</span></span>
    <p style="font-size:14px;color:#4B5563;margin:0;line-height:1.95;flex:1;"><span leaf="">{{列表项内容}}</span></p>
  </section>
  <section style="display:flex;align-items:flex-start;gap:10px;margin-bottom:11px;">
    <span style="display:inline-block;width:20px;height:20px;background:#4A5B6B;color:#FFFFFF;font-size:11px;font-weight:700;text-align:center;line-height:20px;border-radius:2px;flex-shrink:0;margin-top:3px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">2</span></span>
    <p style="font-size:14px;color:#4B5563;margin:0;line-height:1.95;flex:1;"><span leaf="">{{列表项内容}}</span></p>
  </section>
  <section style="display:flex;align-items:flex-start;gap:10px;">
    <span style="display:inline-block;width:20px;height:20px;background:#4A5B6B;color:#FFFFFF;font-size:11px;font-weight:700;text-align:center;line-height:20px;border-radius:2px;flex-shrink:0;margin-top:3px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">3</span></span>
    <p style="font-size:14px;color:#4B5563;margin:0;line-height:1.95;flex:1;"><span leaf="">{{列表项内容}}</span></p>
  </section>
</section>
```

---

## 组件 12 媒体组件

### 12a. image（图片容器）

```html
<section style="text-align:center;margin-bottom:24px;border-radius:2px;overflow:hidden;">
  <!-- 保留原始图片代码不修改 -->
</section>
```

### 12b. video-card（视频容器）

```html
<section style="background:#FFFFFF;border-radius:4px;padding:12px;margin-bottom:30px;border:1px solid #E3E4DF;">
  <section style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
    <span style="width:6px;height:6px;background:#4A5B6B;border-radius:50%;"><span leaf=""><br></span></span>
    <span style="font-size:10px;color:#4A5B6B;font-weight:700;letter-spacing:1px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;"><span leaf="">VIDEO 01</span></span>
    <span style="flex:1;height:1px;background:#E3E4DF;"><span leaf=""><br></span></span>
    <span style="font-size:11px;color:#8A94A0;"><span leaf="">{{视频说明}}</span></span>
  </section>
  <section style="border-radius:2px;overflow:hidden;">
    <!-- 保留原始视频代码不修改 -->
  </section>
</section>
```

---

## 组件 13 结尾组件

**签名文案适配**：作者签名（"我是 {{作者名}}…"两段，默认占位、由用户替换）以正文段落（组件 5）形式放在三连区**之前**；三连区内部文案保持固定句式。

### 13a. footer-cta（互动三连区）

```html
<section style="border-top:2px solid #C9CFD6;border-bottom:1px solid #E3E4DF;padding:26px 0 22px;text-align:center;margin:36px 0 24px;">
  <p style="font-size:13px;font-weight:700;color:#1F2933;margin:0 0 14px;line-height:1.7;">
    <span leaf="">既然看到这里了，如果觉得有用，随手点个赞、在看、转发三连吧。</span>
  </p>
  <section style="display:flex;align-items:center;justify-content:center;gap:0;">
    <span style="font-size:11px;color:#4B5563;padding:0 14px;"><span leaf="">点赞</span></span>
    <span style="width:1px;height:10px;background:#E3E4DF;"><span leaf=""><br></span></span>
    <span style="font-size:11px;color:#4B5563;padding:0 14px;"><span leaf="">在看</span></span>
    <span style="width:1px;height:10px;background:#E3E4DF;"><span leaf=""><br></span></span>
    <span style="font-size:11px;color:#4A5B6B;font-weight:700;padding:0 14px;"><span leaf="">转发</span></span>
  </section>
  <p style="font-size:9px;color:#8A94A0;letter-spacing:2px;margin:14px 0 0;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;">
    <span leaf="">THANKS FOR READING</span>
  </p>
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
<section style="max-width:677px;margin:0 auto;background:#FAFAF7;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;color:#4B5563;line-height:1.95;letter-spacing:0.3px;overflow-x:hidden;">

  <!-- 1. 封面（组件2，顶部主色短线 + 底部细线收口，无整块底色） -->

  <!-- 2. 目录（组件3，纵向编号列表，紧跟封面之下） -->

  <!-- 3. 开头金句（组件9b，上下细线、居中） -->

  <!-- 4. 前言正文（组件5 × N，放 0 20px 的 section 内） -->

  <!-- 5. 第一章（组件4，margin-top:16px） -->
  <!--    章内：5 正文 + 6 行内 + 7 标签 + 8 代码 + 9 引用 + 10 提示 + 11 布局 + 12 媒体 -->

  <!-- 6. 第二章…第 N 章（组件4，margin-top:56px） -->

  <!-- 7. 结语章（组件4 变体：编号 ///，PART 改 LAST，章名"写在最后"） -->

  <!-- 8. 签名段落（组件5，一段） -->

  <!-- 9. 互动三连（组件13a） -->

  <!-- 10. 品牌尾图（组件13b，有素材才加） -->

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

## Markdown → 雾霭蓝灰排版 映射规则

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
