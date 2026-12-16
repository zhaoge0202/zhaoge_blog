---
title: "Agent Swarm 是什么？怎样在多智能体协作中用好蜂群模式？"
description: "对比 Subagent、pstack /swarm、Antigravity /swarm 与 /teamwork 的协作机制与选型边界。"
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
    text: "从文件目录树到重要度排序：PR Review Canvas 怎样重构 AI 代码审阅？",
    link: "/ai-skills/ai-skills-pr-review-canvas.html",
  }
next:
  {
    text: "设计稿到代码怎样做成可验证的 Agent Skills 闭环？拆解 Google Stitch Skills",
    link: "/ai-skills/ai-skills-stitch-skills.html",
  }
---

# Agent Swarm 是什么？怎样在多智能体协作中用好蜂群模式？

> 一句话点题：Agent Swarm（智能体蜂群）不是简单地“同时多开几个后台子代理”，而是由协调者把可独立切分的任务分发给一组具名 Worker、通过共享工作板或汇总协议协同推进，并引入独立验证者与防卡死机制完成闭环的多智能体组织方式。

## 为什么“多开几个 Subagent”，还算不上真正的 Swarm？

前面在[多 Agent 任务编排](../ai/ai-agent-coordination.html)和[多 Agent 配合 git worktree 协作](../ai-coding/ai-coding-worktree-collaboration.html)里讲过，当主控需要顺手查两份资料或跑一组独立检查时，拉起一两个后台 Subagent 就能搞定。

但如果任务继续扩大，比如“同时为三个 API 路由处理器补输入校验与单测，并统一验证整仓测试”，或者“按模块并行排查 CLI 冷启动耗时 4 秒的根因再合并结论”，普通星型委派很快就会碰到三个瓶颈：

1. **信息黑盒**：Subagent 之间看不见彼此在干什么，所有中间发现、冲突和返工都要靠主控一段段复制转述，主控上下文迅速膨胀。
2. **缺少独立验收闭环**：写代码的 Worker 顺手跑两句局部单测就报“已完成”，主控如果没精力逐个复核 diff，错误就会混进整合分支。
3. **静默掉队难察觉**：并发拉起五六个分支后，某几个 Worker 卡在提问、配额或依赖上，整体进度就容易悄悄停摆。

**Swarm（蜂群模式）**要解决的正是“广度任务”的协同效率问题：把大任务切分成互不碰撞的切片，让一组角色明确、可彼此对齐状态、且配备独立验证方的 Worker 同步推进。

## 同样叫 `/swarm`，`pstack` 技能版和 Antigravity 原生版怎么运转？

在当前的 AI 编程工具生态里，同名的 `/swarm` 其实有两类典型落地形态：一类是以工程工作流技能库 `pstack` 为代表的**编排协议型 `/swarm`**，另一类是以 Google Antigravity（App / CLI）为代表的**运行时原生 `/swarm`**。

```mermaid
flowchart TD
    subgraph P["pstack /swarm（编排技能协议）"]
        P1["Phase A Frame：定完成谓词、切片/赛马规则与隔离输出"] --> P2["Phase B Fan out：同轮次并发派发 N 个独立后台 Worker"]
        P2 --> P3["Phase C Aggregate：核对 SHA 与方法，缺项重派一次否则记 gap"]
        P3 --> P4["Phase D Report：输出 PASS / ISSUES / BLOCKED 汇总表"]
    end

    subgraph A["Antigravity 原生 /swarm（共享消息板协作）"]
        A1["Coordinator：拆解任务、发布公开 Brief 到共享 Board"] --> A2["Workers（@parser/@tests 或 @fix-1..N）：独立对话并行推进"]
        A2 -->|"@mention 提交 diff 摘要与测试结果"| A3["@verifier：独立审 diff 跑测试，不通过直接 @ 打回返工"]
        A3 -.->|"有缺陷退回修改"| A2
        A2 -.->|"全体静默卡顿时"| A4["@monitor：唤醒卡点成员继续推进"]
        A3 -->|"全部验收通过"| A5["Coordinator 汇总交付，空闲成员 Waiting 零 Token 休眠"]
    end
```

### 1. `pstack` 的 `/swarm` 技能：把并发压缩成四段式确定报告

在 `pstack` 体系里，`/swarm`（`skills/swarm/SKILL.md`）是一条严格遵循 **Frame → Fan out → Aggregate → Report** 的分发汇总技能，重点服务两类任务：

- **分片覆盖（Partition）**：把测试套件、Feature Map 条目或跨包审计任务切成互不重叠的切片，每个 Worker 独立负责一片，统一汇报 `PASS`、`ISSUES`（证明缺陷后必须列出所有能证明的问题，不止报第一个）或 `BLOCKED`。
- **多路赛马（Race）**：让 N 个 Worker（或不同模型家族）领同一份任务书同时冲刺，但**必须在派发前先宣布裁决规则**——`first pass`（先过者胜）、`rank all`（全量排序）或 `best-of`（择优）。

它有两个很容易被忽略的硬机制：第一，凡涉及写文件，Phase A 就必须为每个 Worker 分配独立可写目录或 `git worktree`，如果基准不是默认分支还要先在对应 worktree 检出目标分支；第二，Phase C 对结果有**反偷懒校验**——任务书里要求记录的精确 commit SHA 和测量方法（样本数、单样本定义、执行顺序），只要 Worker 的汇报漏了，主控立刻丢弃该结果并重派一次，连续两次缺失则记为 `gap`，且 **`gap` 绝不视作通过**。

另外在[设计阶梯与仲裁](./pstack/pstack-design-and-arbitration.html)中也对比过，`/swarm` 和 `/arena` 经常被用混：**`/arena` 是同题多解后选底稿并嫁接落选者的优点，适合设计决策；`/swarm` 不做嫁接，专管分片覆盖或按预设规则赛马。**

### 2. Antigravity 原生 `/swarm`：共享消息板 + 零成本休眠 + 监工

Antigravity（App、CLI 与 Web 均支持）把 Swarm 做成了底层原生命令 `/swarm <task>`。启动后当前会话自动成为 **Coordinator（协调者）**——它本身不直接做具体编码和调研，只负责拆任务、派工、裁决和向用户汇报，从而保持主线程随时可响应你的追问或插队调整。

这套原生机制在工程上有四个非常鲜明的设计：

| 机制维度           | `pstack /swarm` 技能                                    | Antigravity 原生 `/swarm`                                                                                                                                   |
| ------------------ | ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **通信方式**       | 星型汇报：Worker 完成后把结果单向交回主控聚合           | **共享消息板（Board）**：全员通过 `@name`、`@group`、`@all` 公开讨论，不做私下传话，决策轨迹按时间顺序全部留痕                                              |
| **等待与开销**     | 主控等待后台子代理返回后再进入 Aggregate 阶段           | 空闲成员进入 **`Waiting` 休眠态不消耗 Token**，直到被其他成员在 Board 上 `@` 才自动唤醒                                                                     |
| **验证角色**       | 常在外部流程（如 `autopilot-full`）由主控另拉验证 Swarm | 协调者通常每 **2–4 个 Worker** 搭配一个 `@verifier`，在面板上直接审 diff、跑测试并打回问题                                                                  |
| **防卡死与状态机** | 单个 Worker 掉队时以 `N-1` 继续推进并在报告注明缺失     | 默认挂载 **`@monitor`**，正常推进时静默休眠，一旦全员停摆未完工就自动发帖点名卡点成员；成员分为 `Active`、`Waiting`、`Killed`（彻底移除不可复活，只能新建） |

在日常操控上，Antigravity CLI 可以用 `/swarm board`（或 `Alt+S`）打开全屏实时面板查看 **Roster（成员表）/ Posts（消息流）/ Message（详情）**，App 侧还多了一个按 `@mention` 次数加权绘制的 **Graph（通信拓扑回放图）**。如果你只想单独指导某个 Worker 或帮它做工具审批，直接用 `@worker-name` 发送私信（不进入公共消息板），或者用 `Alt+J` / `Ctrl+K` 跳去审批即可。

> 跨宿主实践补充：当通过 `pstack-claude` 在 Antigravity 上跑 `pstack` 的 `/swarm` 技能时（见 `agy-tools.md`），因为自定义插件代理会触发 4 倍配额计费，适配层会把它映射到内置的 `invoke_subagent`（写入型配 `Workspace: "share"` 或手动 `git worktree add`），同时需要留意 `Model` 参数只支持 `inherit` / `flash_lite` / `flash` / `pro` 档位，无法靠子代理参数直接拼出跨厂商多模型赛马。

## 横向选型：Subagent、Boost、Swarm、Teamwork 和 Arena 怎么挑？

多智能体模式并不是“越重越好”。拿 Antigravity 官方矩阵和 `pstack` 工具链放在一起对照，选型边界其实非常清楚：

| 协作模式          | 最适合的任务特征                                                             | 协作与验证机制                                                                                                                                                                   | 工作区隔离                                                         | 典型耗时 / 成本                       |
| ----------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------- |
| **普通 Subagent** | 单点支线任务（查一处代码、跑浏览器校验、读长日志）                           | 后台单向汇报给父代理，父代理自行核对回复                                                                                                                                         | 默认共享当前工作区，按需配独立副本                                 | 秒级～分钟级 / 低                     |
| **`/boost`**      | **难而不宽**的任务：深层根因排查、并发竞态、算法优化、紧耦合重构             | 迭代式挑战-修复-重验流水线，多轮攻破同一难点                                                                                                                                     | 隔离上下文共享当前工作区                                           | 秒级～小时级 / 中高（付费版）         |
| **`/swarm`**      | **宽且可干净切分**的任务：多文件并行开发、多包修单测、多路只读调研、赛马比对 | Coordinator + 具名 Workers + `@verifier`（或 `pstack` 汇总表）                                                                                                                   | 默认共享；并发编辑或构建时按 Worker 分配独立工作副本               | 分钟级～小时级 / 中高（所有版本可用） |
| **`/arena`**      | **同题多方案博弈**：命名、核心接口形状、底层数据结构等高返工成本决策         | 多路同题并行 + 跨厂商只读裁判打分 + 选底稿并嫁接优胜局部                                                                                                                         | 每路独立分支或输出目录                                             | 分钟级 / 较高                         |
| **`/teamwork`**   | **跨里程碑大工程**：整仓框架迁移、CPU/分布式系统仿真、数学/形式化证明        | 先做 Phase 1 需求访谈出 Prompt 工件，再由 `Sentinel` + `Project Orchestrator` + `Explorers`/`Workers` 配合 `Critic`、`Challenger`、`Auditor`、`Success Auditor` 四道独立对抗门禁 | 专属项目目录（`~/teamwork_projects/{PROJECT_NAME}`）独占文件所有权 | 小时级～数天 / 极高（付费版）         |

可以用一句话快速决定：**小支线用 Subagent，单点硬骨头用 `/boost`，单题比稿嫁接用 `/arena`，广度分片并行用 `/swarm`，跨天多里程碑长征用 `/teamwork`。**

## 落地 Swarm 时最容易踩的坑

- **多个写入型 Worker 挤在同一个工作区**：不管是在 `pstack` 还是 Antigravity 里，一旦两个 Worker 同时改同一个文件或同时跑会改写构建产物的命令，就会出现静默覆盖与状态污染。只要涉及并行修改或构建，必须给写入型 Worker 开独立工作副本（`worktree` / `share` / `branch`），并在移除 Worker 前确认改动已经合并落地（因为移除 Worker 会一并销毁其工作副本）。
- **只派 Worker 不配 Verifier，或者让 Worker 自测过关**：没有独立验证者审 diff 和重跑全量测试，Swarm 只是把“生成未经验证代码”的速度放大了 N 倍；就像在 `pstack` 里如果只删断言让测试变绿，没人拦得住。
- **忽略配额倍增与耗尽暂停行为**：Swarm 中每个具名 Worker 都是独立运行的智能体会话，配额消耗速度远高于单对话；而且在 Antigravity 中如果某个成员耗尽配额，它会停在暂停状态，**不会在配额恢复后自动重启**，必须由协调者为等待中的成员切换模型、发新帖或由用户发消息唤醒。
- **把强耦合任务硬塞给 `/swarm`**：如果任务前后强依赖、无法在不碰撞的情况下按文件或模块切开，强行拆给多个 Worker 只会把时间浪费在等待和解决集成冲突上，这类问题应该交给单路深度推理或 `/boost`。

## 小结

1. **核心定义**：Swarm 是把广度任务切分为互不碰撞的切片，交由具名 Workers 并行推进、通过共享机制协调并配独立验证闭环的多智能体模式。
2. **两套落地**：`pstack /swarm` 用 Frame/Fan out/Aggregate/Report 四步强制证据（SHA 与方法）与缺口记 `gap`；Antigravity `/swarm` 用共享消息板、`@verifier` 审退、`Waiting` 零 Token 休眠与 `@monitor` 防卡死实现实时协作。
3. **选型边界**：单点支线用 Subagent，单点难题用 `/boost`，同题嫁接用 `/arena`，可切分广度并行用 `/swarm`，跨里程碑工程用 `/teamwork`。
4. **安全前提**：并发写入必做工作区物理隔离，且销毁 Worker 前必须先合并改动；独立验证者与配额监控缺一不可。

## 参考

- `docs/cursor-plugins/pstack/skills/swarm/SKILL.md` 与 `docs/pstack-claude/plugins/pstack/skills/swarm/SKILL.md`
- `docs/pstack-claude/plugins/pstack/skills/poteto-mode/references/agy-tools.md`
- Google Antigravity 官方文档：`https://antigravity.google/docs/swarm.md`、`https://antigravity.google/docs/teamwork.md` 与 `https://antigravity.google/docs/cli/reference.md`
- 站内关联阅读：[多 Agent 任务编排](../ai/ai-agent-coordination.html)、[多 Agent 配合 git worktree 协作](../ai-coding/ai-coding-worktree-collaboration.html)、[设计拿不准时，architect、arena、swarm 和 interrogate 怎么选？](./pstack/pstack-design-and-arbitration.html)
