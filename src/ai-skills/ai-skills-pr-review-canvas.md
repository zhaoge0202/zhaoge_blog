---
title: "从文件目录树到重要度排序：PR Review Canvas 怎样重构 AI 代码审阅？"
description: "解析 pr-review-canvas（双版本对比）与 docs-canvas 如何按认知重要度重组代码与文档审阅界面。"
breadcrumb: true
article: true
editLink: false
category:
  - "Skills 与工作流"
tag:
  - "进阶"
  - "项目实战"
  - "细节题"
prev:
  {
    text: "另一个团队怎么用 pstack？拆解 dyl-stack 与 cursor-team-kit 工具链",
    link: "/ai-skills/ai-skills-dyl-stack-and-team-kit.html",
  }
next:
  {
    text: "Agent Swarm 是什么？怎样在多智能体协作中用好蜂群模式？",
    link: "/ai-skills/ai-skills-agent-swarm.html",
  }
---

# 从文件目录树到重要度排序：PR Review Canvas 怎样重构 AI 代码审阅？

> 一句话点题：AI 时代 PR 审阅的瓶颈不是“看不懂语法”，而是按字母序平铺的文件树把核心逻辑淹没在机械改动里；`pr-review-canvas` 与 `docs-canvas` 的本质，是按审阅者的认知重要度重组展示界面。

## 为什么传统的 Files Changed 在 AI 时代容易失灵？

打开 GitHub 的 `Files changed` 页面时，变更文件默认按路径字母序从上往下排。手写代码时代，一个 PR 通常只改三五个文件，按目录浏览影响不大；但 AI 辅助编码普及后，一次需求改动很容易同时产出十几甚至几十个文件的变化。

假设你让 AI 给系统加一个“带熔断的异步重试客户端”，按目录树排出来的 `Files changed` 往往长这样：

```text
src/config/retryConfig.ts        (+18, -2)   # 环境变量与默认值
src/di/container.ts              (+12, -0)   # 依赖注入注册
src/dto/ClientOptions.ts         (+25, -4)   # 类型定义与导出
src/routes/webhookRoutes.ts      (+14, -3)   # 路由接入新客户端
src/services/retryClient.ts      (+173, -11) # 真正的熔断与重试核心逻辑
src/utils/logger.ts              (+6, -6)    # import 顺序调整与格式化
tests/retryClient.test.ts        (+95, -0)   # 单元测试样板
```

这种展示方式有两个硬伤：

- **上下文被目录结构撕碎**：调用入口在 `routes/`，装配在 `di/`，核心逻辑在 `services/`，审阅者必须上下反复跳转，才能在脑海里还原一条完整调用链。
- **注意力在最清醒时被噪音消耗**：审阅者刚打开 PR 的前 10 分钟专注度最高，却被迫先读配置、类型透传和依赖注册；等真正滚动到第 5 个文件 `retryClient.ts` 的并发状态流转时，认知预算已经消耗大半，最容易漏掉边界 Bug。

## PR Review Canvas 怎样按认知重要度重组 Diff？

`pr-review-canvas` 的核心设计原则只有一句话：**不要按文件树顺序展示 diff，而要按“审阅价值”从高到低分层，让审阅者最清醒的注意力落在风险最高的代码上**。

```mermaid
flowchart TD
    A["原始 PR Diff（按路径字母序平铺）"] --> B{"按审阅者认知价值重分类"}
    B --> C["顶层：Core Logic（核心逻辑与关键决策）"]
    B --> D["中层：Wiring & Integration（接线与集成）"]
    B --> E["底层：Boilerplate & Mechanical（机械样板）"]
    C --> C1["保留完整上下文 Diff"]
    C --> C2["高密度逻辑配伪代码提炼"]
    C --> C3["边界反转配前后输入输出 Trace"]
    C --> C4["高风险块挂稀疏风险标签"]
    D --> D1["浓缩展示，说明如何接到核心链路"]
    E --> E1["默认折叠，仅汇总文件名与增删行数"]
```

### 1. 三层结构各自承载什么信息？

1. **顶层——核心逻辑（Core logic）**：新增业务行为、核心算法修改、状态机流转、对外 API 契约变化。这一层永远排在画布最上方，展示完整上下文 diff，并附上跨文件联动批注（例如说明 `core.ts` 新增的校验器由 `routes.ts` 哪条路由触发）。
2. **中层——接线与集成（Wiring & integration）**：路由注册、依赖注入（DI）、配置透传与开关绑定。这一层的作用是帮审阅者确认“新逻辑确实接进了主链路且参数没传反”，展示以浓缩片段和简短说明为主。
3. **底层——机械样板（Boilerplate & mechanical）**：import 重排、纯变量重命名、代码格式化、自动生成产物、类型再导出。这一层只给文件名列表与增删统计，默认折叠，不抢占首屏视线。

### 2. 伪代码、Trace 与风险标签怎样配合？

把核心文件提上来之后，如果单个函数仍有上百行（比如嵌套分支、重试循环或状态切换），直接看红绿 diff 依然很吃力。插件为此叠加了三种按需启用的脚手架：

**第一层脚手架是伪代码提炼（Pseudocode）**。剥离语言语法糖、日志和局部异常处理，用 5～8 行逻辑把真实意图拎出来。例如面对上文 `retryClient.ts` 的 `+173` 行变更，审阅者先看到的是：

```text
fetch(url):
  if 熔断器处于 open 状态 -> 直接快速失败
  循环最多尝试 N 次:
    带超时发起请求
    若成功 -> 关闭熔断器并返回结果
    若为可重试错误 -> 按「指数退避 + 随机抖动」等待
    若为不可重试错误 -> 立即抛出异常
  记录熔断失败计数
```

先确认主干算法对不对，再决定是否点开下面的完整实现，审阅速度会快很多。

**第二层脚手架是具体输入输出轨迹（Example trace）**。伪代码只能看清结构，遇到“调整了执行顺序”“新增短路条件”或“改写边界判定”时，必须用一条最小但真实的输入，对照跑一遍旧路径和新路径：

| 推演维度       | 修改前路径                                 | 修改后路径                          | 审阅关注点                                       |
| -------------- | ------------------------------------------ | ----------------------------------- | ------------------------------------------------ |
| **具体输入**   | 连续 2 次请求返回 `503`，第 3 次返回 `400` | 同左                                | 不可重试状态码是否会误计数                       |
| **执行分叉**   | 第 3 次 `400` 仍触发剩余退避等待           | 第 3 次识别为非可重试错误，立即抛出 | 是否符合“客户端错误不重试”契约                   |
| **副作用差异** | 3 次全部计入熔断失败窗口                   | 仅前 2 次超时/`503` 或按新规则记账  | **高危核对点**：`400` 抛异常前是否绕过了预期记账 |

**第三层脚手架是稀疏行内警示（Inline callouts）**。对真正反直觉或危险的 hunk，在代码块旁挂上简短标签和一句话解释；插件强调必须极度克制——一旦每段都打标签，信号密度就会塌缩：

| 标签             | 适用场景                       | 一句话提示示例                                     |
| ---------------- | ------------------------------ | -------------------------------------------------- |
| `Subtle`         | 不细看极易漏掉的语义变化       | 变更 `filter` 顺序后，空数组分支不再触发下游初始化 |
| `Breaking`       | 接口契约、字段或默认值不兼容   | 超时默认值从 30s 缩到 5s，未显式传参的慢接口将报错 |
| `Race condition` | 并发读写、锁范围或状态竞态     | 熔断状态读取与失败计数更新之间缺少原子性保护       |
| `Perf`           | 复杂度、循环调用或内存分配突变 | 在热路径循环内新建正则或触发同步磁盘 I/O           |

## 两个版本实现对比：独立 Canvas 插件 vs cursor-team-kit

仓库里的 `pr-review-canvas` 实际上有两套并存实现：一套是面向 Cursor 原生 Canvas 运行时的独立插件 `pr-review-canvas/`，另一套是团队工具箱 `cursor-team-kit/skills/pr-review-canvas/` 下自带的离线 HTML 生成器。

| 对比维度       | 独立插件 `pr-review-canvas`                                                                         | `cursor-team-kit` 团队版                                        |
| -------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| **渲染宿主**   | Cursor 原生 Canvas SDK（内置卡片、表格、DAG、Diff 组件）                                            | 本地生成单文件静态 HTML，通过 `http.server` 在浏览器查看        |
| **触发控制**   | 模型按 skill 描述自动匹配触发                                                                       | 配置 `disable-model-invocation: true`，需人工贴 PR 链接显式触发 |
| **数据采集**   | `gh pr diff <pr>` 获取文件路径与 hunk                                                               | 3 路并行 `gh api` 拉取 PR 元信息、分页文件 patch 与已有评论     |
| **Diff 降噪**  | 依赖 AI 在组件层面裁剪、折叠与绘制关系图                                                            | `renderer.js` 客户端脚本自动过滤 import、折叠纯空白、标注搬移块 |
| **数据源边界** | `README.md` 提到支持本地 `git diff` / PR / `gt`；但 `SKILL.md` 严禁回退猜本地分支，必须拿到 PR 链接 | 严格围绕 GitHub `repos/{owner}/{repo}/pulls/{number}` API 展开  |

> 这里顺带能看出交叉核对文档的价值：独立插件的 `README.md` 把本地 `git diff` 和 Graphite 栈都列成了可用数据源，但真正约束 Agent 行为的 `SKILL.md` 却明确写着“未提供 PR 链接就停下来追问，不准猜当前分支或回退到本地 `git diff`”。读配置时不能只看外层简介。

### `cursor-team-kit` 是怎样用原生 HTML 安全渲染 Diff 的？

不依赖任何前端框架，`cursor-team-kit` 靠 `template.html`、`styles.css` 和 `renderer.js` 三个文件解决了一个工程上很实际的问题：**怎样把任意复杂的真实 diff 安全地塞进单页 HTML？**

1. **安全注入 JSON（防 `</script>` 截断）**：如果某次 PR 恰好修改了前端模板，patch 字符串里就会出现字面量 `</script>`。直接拼进 `<script>` 会导致浏览器提前闭合标签并报错。它的解法是先用 `jq` 把文件名转成安全 key（`gsub("[^a-zA-Z0-9]"; "_")`）存入临时 JSON，再把数据放进 `<script id="pr-diffs-json" type="application/json">`，并在 Python 拼装脚本里把 `<`、`>`、`&` 转义成 `\u003c`、`\u003e`、`\u0026`。
2. **客户端三段式 Diff 清洗（`renderer.js`）**：页面加载后自动扫描 `[data-diff]` 占位节点并运行 `renderDiff`：
   - **过滤 import**：`isImport` 直接跳过以 `import`、`import{`、`} from` 开头的行；
   - **折叠纯空白改动**：`isWhitespaceOnly` 遇到连续删除行与新增行数相等、且去掉全部空白字符后完全一致时，自动降级为普通上下文行；
   - **识别代码搬移（`detectMoves`）**：扫描连续至少 3 行（单块最多 40 行）的删除块与新增块，经 `normWs` 规范化空白后若匹配度 ≥ 70%，就不再用刺眼的红删绿增渲染，而是用蓝紫色（`.diff-moved-del` / `.diff-moved-add`）标记“纯搬移”，用深紫色（`*-edited`）标记“搬移顺带微调”。
3. **粘性定位与暗色语义配色（`styles.css`）**：核心文件卡片默认展开（`.file-body.open`），`.file-hdr` 设为 `position: sticky; top: 0`，批注区 `.file-note` 设为 `top: 35px`——哪怕往下翻看几百行长 diff，当前文件名和 AI 的核心批注依然钉在屏幕顶部；页面还统一定义了 `--warning`（橙）、`--success`（绿）、`--danger`（红）、`--accent`（蓝）语义变量，组装后的静态页直接通过 `python3 -m http.server 8432 --bind 127.0.0.1` 在本地浏览器打开，机械变更和完整实现则收在 `.bp-section` 里按需点开。

## 忠实于真实 Diff：为什么可视化不能掩盖隐藏副作用？

在站内前面的 [AI 代码审查](../ai-coding/ai-coding-code-review.html) 与 [PR 复审实战](../ai-coding/ai-coding-pr-review-case.html) 中，我们反复强调过：**AI 的自然语言总结不是证据，可运行的检查和真实 diff 才是**。把审阅界面改成 Canvas 之后，这条原则不仅没有过时，反而需要额外警惕画布机制本身引入的三个盲区：

- **`import` 自动过滤会漏掉模块副作用**：`renderer.js` 的 `isImport` 只看语法前缀。但在 JavaScript/TypeScript 或 Python 里，新增一行 `import "./polyfill"` 或调整两个模块的 import 顺序，就可能改变全局注册、环境变量读取甚至触发循环依赖报错。
- **伪代码与折叠卡片可能制造“摘要幻觉”**：把 170 行实现折叠进 `Show full implementation`，只看上面 7 行伪代码时，如果 AI 概括时漏掉了一个隐式的状态写入、吞掉异常的 `catch` 块，或者真实实现里多了一条降级开关，审阅者很容易在“看起来逻辑很对”的错觉里点下 Approve。
- **70% 相似度的搬移检测可能掩护偷改逻辑**：`detectMoves` 允许搬移块有 30% 的行差异。假如重构时把一段 10 行的权限校验函数搬到新文件，顺手把其中 1 行的 `>=` 改成 `>` 或删掉租户过滤条件，整块在视觉上依然偏“搬移色”，扫读时极易漏网。

因此，Review Canvas 的定位永远是**优化阅读顺序与信噪比，而不是免检通道**。核心边界条件、被折叠的机械重命名文件、被标为搬移的代码块，高风险场景下仍然必须展开真实 patch 并配合自动化测试核验。

## Docs Canvas：把画布思维迁移到架构与文档

把“别让读者从第一行硬啃到最后一行”的思路从 PR diff 迁移到技术文档，就是同目录下的 `docs-canvas`。它针对架构设计文档、RFC、API 参考、Runbook 和代码库导读，提出了四段式画布骨架：

| 对比项         | `pr-review-canvas`                              | `docs-canvas`                                                                    |
| -------------- | ----------------------------------------------- | -------------------------------------------------------------------------------- |
| **核心输入**   | PR diff、文件变更统计、行内评论                 | Markdown 目录、单篇文档 URL、代码库问答                                          |
| **信息结构**   | 核心逻辑 → 接线集成 → 机械样板                  | Overview 概览 → 粘性 TOC → 多模态正文 → References 索引                          |
| **核心组件**   | Diff 视图、伪代码、Trace 表、Callout            | 卡片、语法高亮代码块、DAG/Mermaid 图、API 参数表、Callout                        |
| **当前成熟度** | 已有独立插件 + `cursor-team-kit` 完整 HTML 实现 | `README.md` 与 `SKILL.md` 均明确标注处于 **initial scaffold / placeholder** 阶段 |

也就是说，`docs-canvas` 目前更像一份确立了方向与结构原语的脚手架，离完整打磨好的工程剧本还有距离，但它的四段式组织方式（先给范围和结论概览，再固定可跳转目录，正文按逻辑单元混排图表与源码引用 `code references`）已经足够直接指导日常文档编写。

## 没有 Cursor Canvas 的团队，怎么借用这套思路？

即使团队没有安装 Cursor Canvas，日常只用 GitHub / GitLab 网页端加上普通编码助手，也可以低成本复用这套工作流：

1. **要求 AI 按“三层顺序”输出 PR 导读**：在团队 PR Review Prompt 里规定输出顺序——先列核心逻辑与状态流转（附具体 `文件路径:行号`），再一句话交代接线与配置，最后打包统计重命名/格式化/测试样板文件，禁止按字母序逐个文件写流水账。
2. **核心改动强制配“伪代码 + 1 组对比 Trace”**：只要单个函数变动超过 50 行，就要求先给出 5～10 行伪代码主干，并举一条能体现新旧行为分叉的具体输入，再进原生 `git diff` 逐行核对。
3. **养成对“折叠区”反向抽检的习惯**：看完 AI 生成的导读后，专门在 `git diff` 里抽查被归为“机械调整、代码搬移或仅改 import/配置”的那部分文件，确认没有夹带隐藏副作用，再结合单测与构建结果拍板合并。

你可以直接在命令行或 PR 描述模板里复用下面这段提示词，把任意 `git diff` 变成三层结构化导读：

```text
请基于本次 git diff 生成一份 PR 审阅导读，严格禁止按文件目录树或字母序罗列：
1. 【核心逻辑】按调用链路列出算法、状态流转或 API 契约变化，附上 file:line 锚点；超过 50 行的函数先给 5 行伪代码，对边界反转补一条「具体输入 -> 旧行为 vs 新行为」对照；仅对真正高危处标注 [Subtle/Breaking/Race/Perf]。
2. 【接线与配置】用 1-2 句话说明路由、DI 或配置是如何把变更接入核心链路的。
3. 【机械样板清单】汇总纯重命名、import 调整、格式化与生成文件，仅列文件名与增删行数，并明确指出哪些“看似搬移或 import 的改动”需要人工抽检副作用。
```

## 小结

1. 传统 `Files changed` 按路径字母序平铺，在 AI 批量生成代码的时代会把核心业务逻辑淹没在机械样板与接线改动中，过早耗尽审阅者注意力。
2. `pr-review-canvas` 按“核心逻辑 → 接线集成 → 机械样板”重组展示顺序，并在顶层叠加伪代码提炼、具体输入输出 Trace 与稀疏风险标注，最大化单位时间的风险发现效率。
3. 独立版面向 Cursor Canvas SDK，而 `cursor-team-kit` 版则示范了用 `gh api` + `jq` + 防 `</script>` 转义注入 + `renderer.js` 自动降噪构建离线交互审阅页的工程细节。
4. 可视化重构的是阅读顺序而不是信任边界：import 过滤、折叠样板与 70% 模糊搬移高亮都可能隐藏副作用，最终仍须回到真实 `git diff` 与测试验证；`docs-canvas` 则将这套结构化思维延伸至架构与文档导读（目前仍处于 initial scaffold 阶段）。

## 参考

- 仓库内部资料：`docs/cursor-plugins/pr-review-canvas/README.md`、`docs/cursor-plugins/pr-review-canvas/skills/pr-review-canvas/SKILL.md`
- 仓库内部资料：`docs/cursor-plugins/cursor-team-kit/skills/pr-review-canvas/`（`SKILL.md`、`template.html`、`renderer.js`、`styles.css`）
- 仓库内部资料：`docs/cursor-plugins/docs-canvas/README.md`、`docs/cursor-plugins/docs-canvas/skills/docs-canvas/SKILL.md`
- 站内关联阅读：[如何用 AI 做代码审查但不放弃工程判断？](../ai-coding/ai-coding-code-review.html) · [怎样用 AI 审查一个真实 PR，并用测试核对结论？](../ai-coding/ai-coding-pr-review-case.html)
