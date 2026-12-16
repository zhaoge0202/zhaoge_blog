---
title: "设计稿到代码怎样做成可验证的 Agent Skills 闭环？拆解 Google Stitch Skills"
description: "拆解 Stitch Skills 的三插件架构、DESIGN.md、接力棒循环与 AST 门禁。"
breadcrumb: true
article: true
editLink: false
category:
  - "Skills 与工作流"
tag:
  - "体系化"
  - "进阶"
  - "项目实战"
prev:
  {
    text: "Agent Swarm 是什么？怎样在多智能体协作中用好蜂群模式？",
    link: "/ai-skills/ai-skills-agent-swarm.html",
  }
next: { text: "开源项目", link: "/open-source-project/" }
---

# 设计稿到代码怎样做成可验证的 Agent Skills 闭环？拆解 Google Stitch Skills

> 一句话点题：Google Labs 的 `stitch-skills` 不只是“UI 设计转前端代码”的提示词集合，而是一套遵循 Agent Skills 开放标准的双向设计-研发闭环——用 `DESIGN.md` 固化视觉语义、用接力棒循环驱动多页迭代、用本地安全脚本绕开 MCP 载荷上限，再用 SWC AST 校验器把代码规范变成硬门禁。

## 为什么“让 AI 看图写前端”经常越改越乱？

日常用 Coding Agent 做前端页面时，很多人会遇到三个反复踩的坑：

1. **视觉漂移**：第一页像极简杂志，第二页突然变成蓝紫渐变 SaaS 风，因为对话历史拉长后，模型记不住之前的圆角、留白、层级和主色调。
2. **只有单向生成，没有双向同步**：老项目已经有 React / Vue / Angular 代码，想反向抽进设计工具统一迭代再同步回代码，纯靠 Prompt 几乎做不到。
3. **代码规范全靠嘴说**：Prompt 里写了十遍“别硬编码色值、拆组件、写 Props 接口、把 `href="#"` 接成路由”，模型还是时不时把一整页塞进单文件、顺手塞几个 `#3B82F6`。

Google Labs 开源的 [`google-labs-code/stitch-skills`](https://github.com/google-labs-code/stitch-skills) 围绕 **Google Stitch** 与 **Stitch MCP**（`https://stitch.googleapis.com/mcp`），把 16 个 Skills 按职责打成 3 个 skill-only Plugin，给前端设计-开发协作提供了一套工程化样板。

| 插件包             | 定位                                      | 包含的核心 Skills（共 16 个）                                                                                                                                               |
| ------------------ | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stitch-design`    | 双向设计流（逆向抽代码 + 生成与主题管理） | `stitch::code-to-design`、`stitch::generate-design`、`stitch::manage-design-system`、`stitch::extract-design-md`、`stitch::extract-static-html`、`stitch::upload-to-stitch` |
| `stitch-build`     | 正向工程交付（多端代码与视频编译）        | `stitch::react-components`、`stitch::react-native`、`react-vite-dashboard`、`shadcn-ui`、`remotion`                                                                         |
| `stitch-utilities` | 自治建站与规范辅助工具                    | `design-md`、`site-md`、`stitch-loop`、`enhance-prompt`、`taste-design`                                                                                                     |

## 双向闭环怎么串起来？Code → Design 与 Design → Build

把这 16 个 Skills 放到同一张图里，能清楚看到它如何打通“已有代码入库”和“设计稿持续出码”两条链路：

```mermaid
flowchart LR
    subgraph Reverse["逆向链路：Code -> Design（stitch::code-to-design）"]
        App["运行中的 Web 应用 / 前端源码"] --> HTML["extract-static-html<br/>(内联 CSS 与图片)"]
        App --> ExtDM["extract-design-md<br/>(扫源码生成 .stitch/DESIGN.md)"]
        HTML --> Up["upload-to-stitch<br/>(脚本直传大文件 / MCP V2 file_save)"]
        ExtDM --> MDS["manage-design-system<br/>(注册设计系统并应用主题)"]
    end

    subgraph Hub["Stitch Canvas + Stitch MCP（V1 / V2 兼容）"]
        Proj["Stitch Project<br/>(Screens / DESIGN.md / metadata.json)"]
    end

    subgraph Forward["正向链路：Design -> Build"]
        Loop["stitch-loop<br/>(SITE.md + next-prompt.md 接力棒循环)"]
        Gen["generate-design / enhance-prompt"]
        Build["react-components / react-native<br/>shadcn-ui / react-vite-dashboard / remotion"]
        AST["SWC AST 校验器 + 视觉审计"]
    end

    Up --> Proj
    MDS --> Proj
    Loop <--> Proj
    Gen --> Proj
    Proj --> Build
    Build --> AST
```

这里面有五个特别值得借鉴的 Agent 工程设计，哪怕你不用 Google Stitch，也能直接复用到自己的 Skills 仓库里。

## 一、用语义化 `DESIGN.md` 做视觉真理源，而不是只扔 CSS Token

普通设计系统文档往往只列一堆 Tailwind 类名或十六进制色表，但生成式设计模型读到 `rounded-xl`、`#294056` 时，很难凭干瘪的符号推断整体气质和层级关系。

`design-md` 和 `extract-design-md` 提出的解法是把 `.stitch/DESIGN.md` 写成**“自然语言视觉描述 + 括号内精确值 + 功能角色”**的三段式语义设计系统：

- **写氛围与物理形态**：把 `rounded-full` 翻译成 `Pill-shaped`，把 `rounded-lg` 翻译成 `Subtly rounded corners`，明确描述阴影是 `Flat` 还是 `Whisper-soft diffused shadows`。
- **色值绑定角色**：不写泛泛的 `blue`，而是写 `Deep Muted Teal-Navy (#294056) — Used for primary actions`，兼顾模型的语义理解与像素级还原精度。
- **支持从源码多框架反抽**：`extract-design-md` 针对 React+Tailwind、Vue、Angular、Svelte、Plain CSS 分别准备了 `references/` 提取指南，还配了 `scripts/extract-live-url.mjs` 支持直接从线上页面抽取。

这样 `DESIGN.md` 就成了整个仓库的**视觉 Constitution（宪法）**——新生成页面、变体探索、多页循环和前端组件化全部对齐同一份文档。

## 二、多页自治建站的“接力棒模式（Baton Pattern）”

在[主流 Agent 编排模式](./ai-skills-agent-orchestration-patterns.html)里讲过，长任务最怕单会话上下文膨胀。`stitch-loop` 采用了一套非常干净的**文件系统状态外置 + 接力棒交接（Baton Passing）**机制，通过 `.stitch/` 下四个文件实现跨会话持续迭代：

| 状态文件                 | 职责                                                                | 防跑偏规则                                                 |
| ------------------------ | ------------------------------------------------------------------- | ---------------------------------------------------------- |
| `.stitch/SITE.md`        | 站点宪法：愿景、Project ID、已建 Sitemap、待办 Roadmap、创意池      | 查 Sitemap 禁止重复建已有页面；建完勾选 `[x]` 并消耗创意池 |
| `.stitch/DESIGN.md`      | 视觉设计系统真理源                                                  | 每一棒生成指令必须嵌入其 Section 6 视觉约束块              |
| `.stitch/metadata.json`  | 持久化 Project ID、Screen ID、`sourceUri`、尺寸与 `Last Sync Time`  | 后续编辑/同步不必反复猜测 ID                               |
| `.stitch/next-prompt.md` | **接力棒**：YAML frontmatter 指定 `page` 文件名，正文放本轮页面需求 | 本轮结束前**必须**选出下一页并覆写此文件，否则循环断链     |

每跑完一棒，Agent 依次完成：**读接力棒 → 调 Stitch MCP 生成页面 → 接入 `site/public` 并把占位 `href="#"` 接成真实导航 →（可选）用 Chrome DevTools MCP 截屏对照设计稿做视觉校验 → 更新 `SITE.md` → 调 `enhance-prompt` 写好下一棒的 `next-prompt.md`**。

源码里还写了一条非常老道的**分布式超时防重规则**：在 Stitch MCP V2 调用 `conversation_send_message` 生成页面时，如果发生超时，**禁止直接重试**，必须先查 `conversation_list` / `canvas_list` 确认服务端是否已经生成了节点——和后端防重复下单的“超时先查证再决策”完全同源。

## 三、为什么大文件上传必须用脚本绕开 MCP，且做严格安全收口？

读 `plugins/stitch-design/skills/upload-to-stitch/scripts/upload_to_stitch.py` 的头部注释，能看到一条非常一针见血的工程结论：

> **MCP 工具调用参数本质上是模型的“输出 Token”。** 一张 53KB 的 PNG 转成 Base64 就有约 71K 字符，远超模型单次输出上限（如 16K Token），强行让模型通过 MCP 吐出完整 Base64 必然在中途被截断，导致载荷损坏、API 拒收。

因此 `stitch-skills` 明确区分了**控制面**与**数据面**：

- **控制面与小文本 HTML**：优先走 Stitch MCP（V2 的 `file_save` / `file_get` 批量读写，支持一次 1–50 个文件）。
- **图片与大体积 HTML**：交由本地 Python 脚本 `upload_to_stitch.py` 在进程内读取、Base64 编码并通过 HTTP 直传，完全不经过模型输出窗口。

更值得学习的是，仓库对**会被 Agent 执行的辅助脚本**全部做了防提示注入与安全边界测试：

1. **防 API Key 窃取（`upload_to_stitch.py`）**：用白名单正则 `_ALLOWED_API_HOSTS_RE` 锁死只允许 `https://` 且域名必须是 `*.stitch.googleapis.com`（或对应沙箱域），禁止 URL 携带凭据、Query 和 Fragment；同时用 `_PROJECT_ID_RE` 严查 `--project-id`，挡住 `/`、`?`、`#`、`..`、`%` 等路径穿越字符，防止模型被注入诱导把 `X-Goog-Api-Key` 发到攻击者服务器。
2. **防无头浏览器偷读本机文件（`extract-static-html/scripts/snapshot_security.ts`）**：`validateSnapshotUrl` 仅允许 `http:` 和 `https:`，直接拒绝 `file://` 等本地协议；`launchBrowserWithSandboxFallback` 默认开启 Chromium 沙箱，只有在容器无 user namespace 等特定沙箱报错时才降级到 `--no-sandbox`。
3. **企业内网 CA 兼容**：脚本中 `SSL_CERT_FILE` 显式优先于 `certifi.where()`，避免在公司代理/自签证书环境下失效。

## 四、把“口头规范”做成四段式门禁 + SWC AST 校验 + CI 回归

前端生成类 Skill 最容易流于“写一堆温柔建议，模型听一半忘一半”。`stitch::react-components`（和 `stitch::react-native`）的写法非常硬核：

1. **四阶段显式 GATE + Anti-patterns**：
   - **Phase 1（拉取与视觉审计）**：禁止绕过 MCP 直接读本地旧缓存；下载后**必须查看 PNG 截图**核对设计意图，更新 `.stitch/metadata.json`；发现本地已有设计文件时必须先询问用户“刷新还是复用”。
   - **Phase 2（样式令牌同步）**：从当前 HTML `<head>`（或 V2 外部 `tailwind.config.js`）提取颜色、字体、间距、圆角覆盖 `resources/style-guide.json`，禁止沿用上一个项目的旧 token。
   - **Phase 3（架构硬规则）**：禁止单文件堆砌；逻辑进 `src/hooks/`；文案与图片 URL 抽到 `src/data/mockData.ts`；补齐 `dark:` 变体；把所有 `href="#"` 换成 React Router `<Link>`，并且**强制把 TopAppBar 的 Logo 做成 `<Link to="/">`**（因为 Stitch 底部导航栏带 `md:hidden`，桌面端隐藏后如果没有可点击 Logo 用户根本回不了首页）。
   - **Phase 4（受控执行与验证）**：在启动本地 dev server 或跑自动化浏览器审计前，必须先征得用户许可。
2. **基于 `@swc/core` 的 AST 硬校验器（`scripts/validate.js`）**：
   - 不靠正则硬扫代码（正则容易被注释和字符串误伤），直接用 SWC 把 `.tsx` 解析成 AST 递归遍历（还专门处理了 SWC 中不带 `type` 字段的参数包装对象）：
     - 检查是否声明了以 `Props` 结尾的 `TsInterfaceDeclaration` 或 `TsTypeAliasDeclaration`；
     - 深入扫描每个 JSX `className` 中的字符串与模板字面量，只要发现硬编码十六进制色值（`/#[0-9A-Fa-f]{3,8}\b/`）直接报错退出。
3. **把 Skills 当正式软件跑 CI（`.github/workflows/validate-skills.yml`）**：
   - 每次 push / PR 都在 GitHub Actions 里自动跑三组检查：全仓库辅助脚本的 `*.test.mjs`（含安全边界回归测试）、用 `validate.js` 校验 `examples/gold-standard-card.tsx` 黄金样例、以及运行 AST 校验器自身的单元测试。

## 五、跨 Agent 宿主的打包分发与兼容坑

`stitch-skills` 完全按照 [Agent Skills](https://agentskills.io) 开放标准组织每个技能的四件套目录：

```text
skills/<skill-name>/
├── SKILL.md       # 门禁、协议步骤与反模式（Mission Control）
├── scripts/       # 可执行校验器与数据面传输脚本
├── resources/     # 清单、模板、Schema 与样式表
└── examples/      # 可通过校验的黄金样例（Gold Standard）
```

在分发层面，它同时照顾了主流 Coding Agent，也暴露出当前多宿主生态的真实碎片化问题：

- **统一插件清单**：在 `.agents/plugins/marketplace.json` 声明三大插件，支持 `npx skills add google-labs-code/stitch-skills --skill '*'`、`npx plugins add ...`、Antigravity 的 `agy plugin install`，以及 Codex 原生 Plugin Marketplace（支持 `--sparse` 稀疏检出只拉必要路径）。
- **MCP V1 / V2 运行时自适应**：每个依赖 Stitch MCP 的 Skill 都要求先 `list_tools` 探测工具前缀与接口版本——有 `canvas_list` / `file_get` 走 V2，有 `list_screens` / `download_file` 走 V1；遇到非 `DESIGN_V2` 旧项目被拒时给出明确的 Canvas 升级指引。
- **跨宿主坑的坦诚标注**：README 明确提醒了两类常见坑——① Skills 之间存在强依赖链（例如 `stitch::code-to-design` 串联了 `extract-static-html`、`extract-design-md`、`manage-design-system` 和 `upload-to-stitch`），挑着装会缺环；② OpenCode 要求 skill `name` 必须小写 kebab-case 且与目录名一致，而仓库里 8 个带 `stitch::` 命名空间的 Skill 需要手动改名并调整内置工具名（如 `webfetch`/`bash` 对应 `web_fetch`/`run_command`）。

## 容易踩的坑

1. **直接用 `curl` 或 `web_fetch` 去拉 Stitch 的 `downloadUrl`**：V1 的下载链接需要凭据且返回的是 JSON 包装体而非原始 HTML/PNG，必须走 MCP 的 `file_get`（V2）或 `download_file`（V1），或使用自带鉴权与解包的 `scripts/fetch-stitch.sh`。
2. **只装单个 Skill 导致工作流断裂**：比如只装 `stitch::code-to-design` 却没装下游提取和上传 Skill，或者只装 `stitch-loop` 却没准备 `.stitch/DESIGN.md` 与 `.stitch/SITE.md`，执行到一半就会卡壳。
3. **把 API Key 写进项目级 MCP 配置并提交到 Git**：仓库特别强调应把 `X-Goog-Api-Key` 存在用户全局配置或环境变量（如 Codex 的 `env_http_headers`、Cursor 的 `${env:STITCH_API_KEY}`、VS Code 的 `promptString` 输入框）。
4. **把 `stitch-skills` 当成“后端也一并生成”的全栈神器**：它的强项是“设计系统抽取 → 视觉稿生成与迭代 → 组件化前端与校验闭环”，真实后端接口契约、鉴权与状态一致性仍需配合[Spec 驱动编程](../ai-coding/ai-coding-spec-coding.html)与人工验收完成。

## 小结

1. **双向闭环**：`stitch-skills` 通过 `stitch-design`、`stitch-build`、`stitch-utilities` 三个插件打通了“现有代码抽设计稿（Code → Design）”与“设计稿转多端组件（Design → Build）”的双向链路。
2. **语义化真理源 + 接力棒循环**：用 `DESIGN.md` 把 CSS Token 翻译成模型易懂的视觉语义，用 `SITE.md` + `next-prompt.md` + `metadata.json` 把多页建站状态外置到文件系统，解决长会话漂移。
3. **控制面走 MCP、数据面走安全脚本**：针对 MCP 参数受限于模型输出 Token 导致大文件 Base64 截断的问题，用本地脚本直传大文件，并用域名白名单、路径参数正则与 URL 协议校验守住安全边界。
4. **可执行门禁取代口头约束**：在 `SKILL.md` 写入分阶段 GATE 与 Anti-patterns，用 `@swc/core` AST 脚本硬检 `Props` 接口和硬编码 hex 色值，再放进 GitHub Actions 对黄金样例与安全脚本持续跑回归。

## 参考

本文基于拉取至本地 `docs/stitch-skills/` 的仓库源码与规范文档（2026-12-16 核对）整理撰写，并与本站[Agent Skills 按需加载与执行约束](../ai/ai-agent-skills-harness.html)、[主流 Agent 编排模式](./ai-skills-agent-orchestration-patterns.html)及[跨宿主 Skill 移植设计](./pstack/pstack-multi-harness-porting.html)相互呼应。

- [google-labs-code/stitch-skills（GitHub 仓库）](https://github.com/google-labs-code/stitch-skills)
- 核心核对文件：`docs/stitch-skills/README.md`、`.agents/plugins/marketplace.json`、`.github/workflows/validate-skills.yml`、`plugins/stitch-design/skills/code-to-design/SKILL.md`、`plugins/stitch-design/skills/upload-to-stitch/scripts/upload_to_stitch.py`、`plugins/stitch-design/skills/extract-static-html/scripts/snapshot_security.ts`、`plugins/stitch-build/skills/react-components/SKILL.md` & `scripts/validate.js`、`plugins/stitch-utilities/skills/design-md/SKILL.md`、`plugins/stitch-utilities/skills/stitch-loop/SKILL.md`
