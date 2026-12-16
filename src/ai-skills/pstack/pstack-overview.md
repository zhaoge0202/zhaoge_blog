---
title: "Poteto Mode（pstack）是什么？它怎样把 AI 编程变成工程工作流？"
description: "解析 pstack 与 poteto-mode 的核心架构、设计哲学及原版与多宿主移植版差异。"
breadcrumb: true
article: true
editLink: false
category:
  - "Skills 与工作流"
tag:
  - "体系化"
  - "进阶"
  - "原理深入"
prev: { text: "Poteto Mode（pstack）工程工作流", link: "/ai-skills/pstack/" }
next:
  {
    text: "pstack 怎样做模型分层预算与初始化配置？",
    link: "/ai-skills/pstack/pstack-setup-and-models.html",
  }
---

# Poteto Mode（pstack）是什么？它怎样把 AI 编程变成工程工作流？

> 一句话点题：pstack 不是又一套“写得更啰嗦的提示词模板”，而是一套用**任务路由、原则约束、上下文隔离与实证验收**把 AI 编程拉回资深工程师工作流的可执行技能栈。

## 为什么 AI 写代码越快，代码库反而越容易腐烂？

用过 AI 编程助手的开发者大多踩过同一个坑：丢一句模糊需求过去，几秒钟就能吐出几百行代码——看着跑通了，实际上到处是解释语法的废话注释、为了掩盖边界异常顺手加的防御性 `if`、只有“编译通过”的自我汇报，以及为了迎合当前改动破坏的隐藏契约。行业里常把这种高产低质的代码叫做 **slop code（AI 泔水代码）**。

pstack 的作者 Lauren Tan（社区 ID `@poteto`，曾长期在 Meta、Netflix、Cursor 参与大型代码库与 React Compiler 研发）对这种现象的判断很直接：**没有质量的吞吐量毫无意义；想要跑得快，必须先潜得深（if you want to go fast, go deep first）。**

这个判断直接决定了 pstack 的两条反直觉设计哲学：

1. **目标不是多写代码，而是用更少、更稳的代码解决问题**：改代码前先删掉死代码和多余兼容层，拒绝一次性单调用方包装器（one-caller wrapper），先敲定核心数据结构与不变量再写业务逻辑。
2. **先深潜再并行（Fearless Parallelism）**：当你能信任单个 Agent 严格按工程纪律查清调用链、做好工作树隔离并拿出真实运行时证据，才敢同时开多个 Agent 并行推进不同 PR 或切片，而不是开二十个“并发制造技术债”的进程给自己埋雷。

也正因如此，pstack 里**没有专门的“长篇规划技能”**。作者的观点是“最好的设计文档就是代码本身（the best spec is code）”——真遇到拿不准的分支或跨模块重构，直接用原型验证（`prototype`）跑出实测结果，或用 `/architect` 把调用签名与类型形状定死，比写一份 AI 自己执行两轮就会遗忘的 Markdown 计划书更可靠。

## pstack 的整体架构长什么样？

可以把 pstack 理解成一支按分工运转的工程团队，核心由**“1 个总控路由 + 22 个工程剧本 + 24 条可转向原则 + 数十个专项技能 + 专用子代理”**五层组成。日常使用时，开发者不需要记住所有技能名字，只需要把目标和验收标准交给入口 `/poteto-mode`。

```mermaid
flowchart TD
    U[用户输入目标与验收条件] --> PM["/poteto-mode 总控路由"]
    PM --> P["加载 24 条原则索引与模型预算表"]
    P --> PB{"匹配 22 个工程剧本 Playbook"}
    PB -->|只读与取证| PB1["investigation / runtime-forensics / trace-forensics"]
    PB -->|缺陷与性能| PB2["bug-fix / perf-issue / hillclimb"]
    PB -->|构建与演进| PB3["feature / refactoring / prototype / visual-parity"]
    PB -->|交付与并发| PB4["babysit / shipping / autopilot-full / autopilot-stack"]
    PB -->|未命中场景| PB5["/figure-it-out 动态编排剧本"]
    PB1 & PB2 & PB3 & PB4 & PB5 --> TD["写入 Todo 列表，按步触发专项技能"]
    TD --> S1["调研：/how /why /teach /recall /blast-radius"]
    TD --> S2["设计：/architect /arena /swarm /interrogate"]
    TD --> S3["收尾：/tdd /no-comments /unslop /create-verification-skill"]
    S1 & S2 & S3 --> SUB["派发子代理（poteto-agent / comment-sicko）"]
    SUB --> V["真实运行取证 → 去 AI 味总结 → 交付"]
```

### 1. 总控与 22 个工程剧本：把流程焊死在待办清单里

`/poteto-mode`（位于 `skills/poteto-mode/SKILL.md`）是整套体系的前门。接到任务后，它先用一句话复述用户目标与最小改动边界，然后从 22 个剧本里挑出最匹配的一份，**把剧本步骤逐字写进 Todo 列表**，按步推进，防止模型写着写着跳过验证直接交差：

| 剧本分组         | 包含的 Playbook                                                                              | 典型适用场景                                                     |
| ---------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| **调研与取证**   | `investigation`、`runtime-forensics`、`trace-forensics`                                      | 只读代码问答、埋点查内存泄漏/空转、分析 CPU/Heap Profile 文件    |
| **缺陷与调优**   | `bug-fix`、`perf-issue`、`hillclimb`                                                         | 先复现再修的缺陷、基于基线的性能优化、单指标循环科学调优         |
| **开发与设计**   | `feature`、`refactoring`、`prototype`、`visual-parity`、`multi-phase-plan`                   | 新功能、保行为重构、抛弃型对比原型、像素级 UI 对齐、跨阶段 PR 栈 |
| **交付与托管**   | `opening-a-pr`、`babysit`、`shipping`、`autonomous-run`、`autopilot-full`、`autopilot-stack` | 小步提交发 PR、盯 CI 与修冲突、逐层合并绿栈、多 PR 并发自动驾驶  |
| **元能力与治理** | `authoring-a-skill`、`eval`、`session-pickup`、`pause-safely`、`worktree-cleanup`            | 编写与盲测技能、安全暂停与断点续跑、清理已合并工作树与僵尸模拟器 |

### 2. 24 条可转向原则：用一句短语把跑偏的 Agent 拽回来

pstack 把工程直觉拆成 24 个极短的独立技能（`principle-*`），分为五组：

| 原则分组                     | 数量  | 代表原则与核心约束                                                                                                                              |
| ---------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Core（核心设计）**         | 10 条 | `laziness-protocol`（倾向删代码与最小改动）、`attack-the-premise`（同前提连败两次先验证前提）、`build-the-lever`（用脚本/codemod 替代手工重复） |
| **Architecture（架构边界）** | 6 条  | `model-the-domain`（用状态机/注册表代替散落分支）、`boundary-discipline`（校验放边界、内部纯函数）、`separate-before-serializing-shared-state`  |
| **Verification（实证验收）** | 5 条  | `prove-it-works`（用真实运行结果而非“能编译”交差）、`fix-root-causes`、`test-behavior-not-implementation`、`explain-the-number`                 |
| **Delegation（委派协作）**   | 2 条  | `guard-the-context-window`（重活派给子代理，主线程只收摘要）、`never-block-on-the-human`（可逆操作先做再汇报）                                  |
| **Meta（结构固化）**         | 1 条  | `encode-lessons-in-structure`（同一纠正说两遍就写进 lint/类型/脚本，别再写更多文本）                                                            |

`/poteto-mode` 启动时只加载一份紧凑的原则索引，真正触发某条原则时再去读对应的完整 `SKILL.md`，并在回复里显式说明哪条原则改变了哪一步决策。对开发者来说，这还带来一个很好用的能力：**中途转向**——发现 Agent 越改越复杂时，只需回一句“用 `laziness-protocol` 重看这版 diff”，就能立刻收紧改动。

### 3. 专项技能矩阵：按场景随需触发的“工具箱”

除了 24 条原则，原版还包含 36 个专项技能（`pstack-claude` 合入周边工具后扩充至 45 个公开技能）。平时由剧本自动拉起，也可以直接用斜杠命令单独调用：

| 技能分组             | 代表技能                                                                                                         | 解决什么具体问题                                                               |
| -------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| **需求澄清与改写**   | `/poteto-help`、`/in-your-own-words`、`/sharpen`、`/reframe`                                                     | 动手前复述意图、把模糊需求打磨深、借用跨领域专业术语重构问题                   |
| **只读调研与影响面** | `/how`、`/why`、`/teach`、`/recall`、`/blast-radius`                                                             | 讲清系统怎么跑、翻 git/PR 历史解释为什么这么设计、证明小改动不会波及外部       |
| **架构与并发评审**   | `/architect`、`/arena`、`/swarm`、`/interrogate`、`/thermos`                                                     | 跨边界先定接口、多模型并发比稿或切片并行、多模型对抗挑刺与深度审计             |
| **去水与技术写作**   | `/unslop`、`/deslop`、`/no-comments`、`/no-prose`、`/technical-writing`                                          | 删 AI 腔废话与冗余注释、裁剪臃肿规则文档并做消融验证、统一文档规范             |
| **测试与形式化验证** | `/tdd`、`/benchmark-checklist`、`/create-verification-skill`、`/create-formal-verification-skill`、`/statechart` | 红绿循环修 Bug、性能数据防自欺体检、生成项目专属端到端或 TLA+/Lean4 验证技能   |
| **元进化与 PR 托管** | `/setup-pstack`、`/automate-me`、`/reflect`、`/correct`、`/figure-it-out`、`/show-me-your-work`、`/babysit`      | 配置模型预算、从历史会话提炼个人模式、把重复踩坑固化成 lint/脚本、盯 CI 与合入 |

### 4. 专用子代理与防漂移机制

主对话永远自己掌管剧本进度、Todo 清单和子代理调度权；当需要隔离上下文或并行干活时，它必须派发专用包装代理 **`poteto-agent`**，并在指令开头强制要求先完整读取 `poteto-mode` 与原则索引。原因很简单：子代理默认不继承主会话触发的 Slash Skill，一旦顺手改用通用代理 `generalPurpose`，子代理就会彻底丢失工程原则而开始自由发挥。

此外，pstack 遵循**“默认每次派发全新子代理”**的原则：修补轮次、重试或下一个队列项优先开新子代理，并把原始任务书、后续纠偏指令与上一轮报告/分支传给它，只在状态搬迁成本极高（如持有未提交工作树或后台进程）时才复用旧子代理。收尾清理注释时，还会通过 `/no-comments` 调度只读代理 **`comment-sicko`** 逐条审计新增注释的必要性。

## 它和普通 Rules、单体 Skill、裸 Vibe Coding 差在哪？

很多团队已经在仓库里写了 `AGENTS.md` 或 `.cursorrules`，再装几个零散 Skill，它们和 pstack 的本质差别在哪？看下面这张工程维度对比表：

| 对比维度       | 裸 Vibe Coding                 | 静态 Rules（`.cursorrules` 等）    | 零散单体 Skill                           | pstack / Poteto Mode                                                          |
| -------------- | ------------------------------ | ---------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------- |
| **触发方式**   | 人工每轮口头提醒               | 全量常驻上下文，易挤占窗口且被稀释 | 每次靠人记住并手动点名调用               | 自动或半自动路由：`/poteto-mode` 按任务意图自动匹配剧本与下游技能             |
| **任务流程**   | 想到哪改到哪，直接动代码       | 只有静态规范，无“先做什么后做什么” | 只管单点动作（如只管写单测或只管翻日志） | 22 个剧本固化 SOP（如修 Bug 强制先复现、跨边界强制先过 `/architect`）         |
| **上下文保护** | 主对话读满日志和源码，很快失忆 | 长规则本身就吃掉大量前置 Token     | 多数直接在主对话里执行重操作             | 贯彻 `guard-the-context-window`：脏活派给子代理，主线程只收精炼结论与待办状态 |
| **证据与验收** | 口头宣称“应该没问题/编译过了”  | 依赖模型自觉遵守“写完要测”         | 缺少跨技能的统一验收闭环                 | 贯彻 `prove-it-works`：必须拿出失败到通过的真实运行输出、数值基线或实测录像   |

这种差异在写 Prompt 的方式上体现得最直观。pstack 指南里提倡一份好 Prompt 最多只带五件事：**目标、可判成败的验收条件、想看的实证形式、已知线索、硬约束**；而把“怎么实现、该调用哪些技能、你猜的根因”刻意留白：

- **容易把路走窄的写法**：“我觉得是前端缓存没清，请用 `/how` 看一下然后用 `/architect` 改一下再 `/tdd` 修复分页重置问题。”（先入为主锁死了排查方向，还替路由器瞎点菜。）
- **符合 pstack 路由的写法**：“`/poteto-mode` 切换分页后搜索过滤条件被重置。先稳定复现再修，验收标准是翻页后保留筛选条件且原有筛选测试通过，把修复前后的测试输出贴给我。”

接到后者后，`/poteto-mode` 会自动命中 `bug-fix` 剧本：先拿到失败复现输出 → 必要时调用 `/how` 与 `/why` 查清状态最初为何那样设计 → 若改动跨函数边界再拉起 `/architect` → 派 `poteto-agent` 修复并验证 → 用真实通过输出交差。

## 原版 `cursor/plugins/pstack` 和多宿主移植版 `pstack-claude` 有何不同？

学习 pstack 时最容易混淆的是两个仓库：**Cursor 官方插件库里的原版 `cursor/plugins/pstack`**，以及由社区开发者 Michael Denyer 维护的**多宿主移植版 `michael-denyer/pstack-claude`**。把两份仓库的目录、说明文档与工具链交叉核对后，差异非常清晰：

| 对比维度           | 原版 `cursor/plugins/pstack`                                                                         | 社区移植版 `michael-denyer/pstack-claude`                                                                                                                                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **技能规模**       | **60 个 Skill**（36 个功能技能 + 24 条原则）                                                         | **69 个 Skill**（45 个公开技能 + 24 条原则参考）                                                                                                                                                                                                    |
| **技能增减来源**   | 原生自成体系，含 Cursor 专属的 `make-bot-ui`                                                         | 移除 `make-bot-ui`；合入 `cursor-team-kit` **6 个技能**（`deslop`、`fix-ci`、`fix-merge-conflicts`、`get-pr-comments`、`make-pr-easy-to-review`、`what-did-i-get-done`）、`thermos` **3 个深度审查技能**（含 2 个审查子代理），并独立补齐 `babysit` |
| **跨平台机制**     | 以 Cursor 原语为主；`harness/pstack/` 让 Claude Code 运行时自己做名称映射，多烧 Token 且依赖模型自觉 | 通过 `tools/generate.mjs` 与 `tools/substitutions.json` 在**构建时转译**并校验，提供 `npx open-pstack` 一键安装                                                                                                                                     |
| **支持宿主范围**   | Cursor 为主，附带 Claude Code 适配路径                                                               | 参考文档覆盖 **16 个运行时**：Claude Code、Codex、Pi、GitHub Copilot、Antigravity（`agy`）、OpenCode 2、Vibe、Muse、OMP、Kimi Code CLI、Grok Build、MiniMax Code、DeepSeek Harness、Freehand、Prime Agent、Gemini CLI                               |
| **策略分叉与扩展** | 自带 `docs/guide/` **10 篇入门指南**；含 Cursor Automations 专属的 Slack 自动化包 `benny`            | 用 `tools/forks.json` 显式追踪非机械修改；还针对 Pi 编写扩展以补齐子代理 RPC、`/loop` 与唤醒工具                                                                                                                                                    |

这里有一个很值得注意的交叉验证细节：部分二手介绍把 `pstack-claude` 概括为“只做了工具名替换的纯翻译版”或停留在早期“40 多处分叉”的说法。实际翻看当前仓库的 `tools/forks.json` 可以看到，其中已经明确登记了 **66 处分叉**（`pstack` 本体 62 处、`cursor-team-kit` 2 处、`thermos` 2 处，包含 59 处策略分叉 `policy` 和 7 处移植特性 `port-feature`）。

它的构建与同步流水线把“上游技能内容”和“宿主适配层”严格切开：

```mermaid
flowchart LR
    UP["上游仓库（cursor/plugins + cursor-team-kit + thermos）"] --> SYNC["tools/sync.mjs（比对 upstream.json 锁定 SHA）"]
    SYNC --> FK["tools/forks.json（校验 66 处声明分叉，未声明即报错）"]
    FK --> GEN["tools/generate.mjs + substitutions.json（构建期转译与模型策略注入）"]
    GEN --> B1["原生插件包（Claude Code / Codex / Muse / Vibe / OpenCode）"]
    GEN --> B2["运行时扩展包（Pi RPC 扩展 / Antigravity 去 agents 的 pstack-agy）"]
    GEN --> B3["共享技能目录（~/.agents/skills/ 软链供 Gemini CLI 等发现）"]
```

这些分叉和分层产物大多是跨宿主跑出来的真实工程护栏：

1. **并发与工作树安全**：强制写入型子代理各自持有独立 `worktree`，提交或合并前必须先停掉占用工作树的代理，避免多代理踩在同一份本地文件上。
2. **受限环境降级**：在云端受限会话遭遇 GraphQL 拒绝时，自动降级走 REST 读取 PR；在无法自唤醒的 CLI 宿主里主动禁止开启无人值守循环，而不是空等超时。
3. **宿主账单与能力适配**：针对 Antigravity（`agy`）会专门生成剔除顶层 `agents/` 的 `pstack-agy` 副本，把子代理路由到内置的 `self` 与 `research`，避开自定义插件代理的 4 倍配额计费问题；针对 Pi 则是通过扩展脚本补齐它原生缺少的后台子代理 RPC、问答工具与 `/loop` 能力。
4. **自动路由机制差异**：Claude Code、Codex、Copilot、Muse、Antigravity 等通过 `SessionStart` 钩子在会话启动时注入短路由指令；OpenCode 在根会话每步注入；Pi 与 OMP 在每轮主代理启动前写入系统提示；而仅挂载 `~/.agents/skills/` 的宿主没有钩子，需要手动点名触发 `poteto-mode`。

## 想用好这套体系，该按什么路线读？

原版 `docs/guide/` 提供了 10 篇循序渐进的实战指南，而本系列笔记会把这些机制拆透。你可以按当前最想解决的问题切入：

- **只想先治“AI 拍脑袋盲改、改完一堆废话”**：重点看下一篇的模型分层预算与初始化配置（`/setup-pstack`），再结合只读调研技能（`/how`、`/why`、`/blast-radius`）与 `laziness-protocol`、`attack-the-premise`、`/no-comments`、`/unslop`。
- **想练“多 Agent 无畏并行与过夜自动化”**：重点看 `/architect` 边界定型、`/arena` 与 `/swarm` 并发模式、`worktree` 隔离机制，以及 `babysit`、`shipping`、`autopilot-full` 等交付剧本。
- **想在非 Cursor 宿主落地，或改造成团队专属工作流**：重点关注 `pstack-claude` 的多宿主映射与转译机制、`/automate-me` 从历史会话提炼个人模式，以及 `/reflect`、`/correct` 如何把团队踩坑沉淀为硬检查。

## 容易踩的坑

- **手痒在 Prompt 里替 Agent 指定步骤和技能**：只要写明“目标、验收标准、想要的证据、硬约束”即可；提前列出技能调用链反而会绕过 `/poteto-mode` 的正常路由判断。
- **用通用代理替代 `poteto-agent`**：省掉这一个代理名，子代理就会在没有原则索引和模型预算约束的裸环境下写代码，主线程随后要花双倍时间擦屁股。
- **跨平台混装导致技能重复加载**：在 `pstack-claude` 中，`~/.agents/skills/` 共享目录如果与 Codex 或 OpenCode 原生插件同时启用，同一份技能会被读取两次；安装前应按目标宿主选择单一入口。

## 小结

1. **设计哲学**：pstack 瞄准 AI 编程高产低质的“slop code”痛点，坚持“想快先深”和“用更少、有实证的代码交付”，靠深度与纪律换取多 Agent 并行信心。
2. **五层架构**：以 `/poteto-mode` 为总控，路由 22 个工程剧本、24 条可转向原则、数十个专项技能与 `poteto-agent` / `comment-sicko` 子代理，把 SOP 焊进待办清单并隔离上下文。
3. **工程化差异**：相比静态 Rules 和零散 Skill，pstack 把“约束”升级成了带状态流转、子代理隔离与真实运行取证的闭环工作流。
4. **双仓库脉络**：原版 `cursor/plugins/pstack`（60 技能）深度利用 Cursor 原生能力并自带 `docs/guide/` 与 `benny`；社区移植版 `pstack-claude`（69 技能）通过构建期转译覆盖 16 个运行时，并用 `tools/forks.json` 沉淀了 66 处跨宿主工程护栏。

## 参考

- 综合自原版仓库 [cursor/plugins/pstack](https://github.com/cursor/plugins/tree/main/pstack) 的 `README.md`、`docs/guide/README.md`、`docs/guide/02-poteto-mode.md` 及 `skills/poteto-mode/SKILL.md`。
- 交叉验证自多宿主移植版 [michael-denyer/pstack-claude](https://github.com/michael-denyer/pstack-claude) 的 `README.md`、`CONTEXT.md`、`NOTICE.md`、`docs/reference.md` 与 `tools/forks.json`，核对了技能目录增减来源（60 vs 69）、16 个运行时支持清单及 66 处策略与特性分叉记录。
