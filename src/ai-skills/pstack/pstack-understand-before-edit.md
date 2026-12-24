---
title: "改代码前，pstack 怎样靠只读调研和历史考古摸清真相？"
description: "解析 investigation、how、why、teach、recall、session-pickup 与 blast-radius 的协作。"
breadcrumb: true
article: true
editLink: false
category:
  - "Skills 与工作流"
tag:
  - "排障"
  - "项目实战"
  - "体系化"
prev:
  {
    text: "需求说不清或问得太浅？深度拆解 /reframe 与 /sharpen 的提示词升维设计",
    link: "/ai-skills/pstack/pstack-reframe-and-sharpen.html",
  }
next:
  {
    text: "设计拿不准时，architect、arena、swarm 和 interrogate 怎么选？",
    link: "/ai-skills/pstack/pstack-design-and-arbitration.html",
  }
---

# 改代码前，pstack 怎样靠只读调研和历史考古摸清真相？

> 一句话点题：AI 改代码翻车往往不是不会写语法，而是没摸清现状与历史就开始动刀；pstack 把"只读查明真相"拆成调查、追溯、讲解、召回与爆炸半径五道防线，用证据而非自信接管上下文。

## 为什么"先改一改试试"越改越烂，怎么把 Agent 锁进只读调研？

让 Agent 修 bug 时，最容易掉进的坑是直接催它动手。Agent 失败通常只有两个原因：要么误解了你想干什么，要么**压根没有足够的上下文**。在没搞清模块边界和历史约束前就让它改代码，它往往会在第一个"看起来像报错源头"的位置打补丁——表面症状暂时压下去了，更隐蔽的回归却顺手写进了系统里。

pstack 的解法很干脆：**原因不清时，只准要结论，不准要补丁**。在提示词末尾加上一句 `"don't change any code yet"`，就会把请求锁定并路由到 `Investigation` Playbook，进入严格的只读调研模式：

```text
/poteto-mode investigate why background jobs time out every few hours. give me what we know, what data you used, and your best hypotheses. don't change any code yet.
```

这句约束触发了 `Investigation` Playbook 的四条硬纪律：

1. **只产分析，不开工单**：吞吐量检查点固定压成一行 `throughput checkpoint: n/a, read-only investigation`。只读模式下不开 PR、不触发自动盯梢，也不会擅自调用 `architect` 设计代码改动；只有当调研明确指向修复方案时，才由人类确认并作为新任务重新路由给 Bug fix 或 Feature。
2. **证据和猜测必须分家**：像上面例子里刻意追问 `"what data you used"`，配合 Playbook 规则，强迫 Agent 把"代码行/日志/监控里真实看到的事实"和"基于事实做的假设"拆开汇报；排查类问题产出 `Overview / Key Concepts / How It Works / Where Things Live / Gotchas`，方案选型则输出推荐结论与 trade-offs 对比表，最后统一经过 `unslop` 挤掉空话。
3. **涉及动机必走 `/why`**：一旦排查涉及"这里当年为什么这么设"，Playbook 会自动路由到 `why` 技能去翻提交与评审记录，而不是看着当前代码硬猜动机。
4. **前提错了必须反驳**：当用户问出 `"are we sure?"` 或带着错误前提提问（例如假设某段缓存 TTL 过长导致脏数据，但代码里压根没走那层缓存）时，Agent 不能顺着错误假设往下找补，而是要直接推翻前提并给出实证依据。

```mermaid
flowchart TD
    Q["不清楚代码现状或出问题的根因"] --> Lock["提示词加 don't change any code yet"]
    Lock --> Inv["Investigation Playbook (只读)"]
    Inv --> Trace["追踪代码流 + 必要时走 /why"]
    Trace --> Check{"问题前提是否成立?"}
    Check -- "不成立" --> Push["直接反驳错误前提并给依据"]
    Check -- "成立" --> Out["产出带引用的解释 / 权衡表<br/>(证据与猜测分离)"]
    Out --> Next["人类确认后再新开 Bug fix / Feature 任务"]
```

## `/how`、`/why`、`/teach`、`/recall` 四个理解技能怎么打配合？

只读调研把门守住了，接下来面对具体问题怎么问、该调哪个技能，pstack 给出了四个各司其职的入口。用白板讲清楚它们的分工，关键在于**它们看的数据源和交付目的完全不同**：

| 技能      | 核心解决的问题                   | 依赖的数据源                                 | 执行机制与交付物                                                                                     | 典型触发提示词                                          |
| :-------- | :------------------------------- | :------------------------------------------- | :--------------------------------------------------------------------------------------------------- | :------------------------------------------------------ |
| `/how`    | 现在怎么跑的、新代码该放哪一层   | 当前工作区源码                               | 启动**单个只读** `generalPurpose` 子代理，按资深工程师 onboarding 水准输出运行流、核心类型与分层边界 | `/how do we dedupe notifications?`                      |
| `/why`    | 当初为什么写成这样、阈值怎么来的 | Git commit、PR 讨论及其他历史记录            | 从记录考古而非猜代码；严格区分**作者原话**、**自主推断**与**记录缺失**                               | `/why was the retry limit set to five?`                 |
| `/teach`  | 摘要不够用，需要真正建立心智模型 | 编排 `/how` + `/why` 的结果                  | 并行调用 `/how` 与 `/why`，用渐进式图表和白板大白话编织讲解，原样保留 `/why` 的置信度措辞            | `/teach me how this PR changes retries. convince me...` |
| `/recall` | 找回自己近期在某条线上的上下文   | 本地历史对话 + 共享记录（issue/PR/报错监控） | 多路子代理扫最近对话与外部记录，用 `git`/`gh` 核验后交出四段式简报                                   | `/recall catch me up on the export work from last week` |

把这四个技能放在一起，实战里最值钱的是三种打法：

- **`/how` 不只看流程，还能问"代码归属"**。除了 `"how does X work"`，当你要动手加新模块却拿不准放哪个包、哪一层时，`/how` 同样接得住 `"where should this live"` 或 `"which package owns this"`，在只读子代理里帮你先把分层边界理顺，主线程只做轻量润色而不重写结论。
- **`do why first then how`（先考古再看实现）**。当你打开一个模块发现逻辑极其别扭、怀疑是历史补丁叠床架屋时，先跑 `/why` 摸清当初妥协的上下文，再跑 `/how` 看如今的执行链路，就能避免把"历史权宜之计"误当成"神圣不可动摇的业务规则"。以追问 `"为什么重试上限设成 5？"` 为例，`/why` 会把结论严密拆成三栏：
  - **作者原话**：引用当时提交说明或 PR 评论里的真实理由（如"下游网关冷启动最多耗时 15 秒"）；
  - **Agent 推断**：明确标明哪些是结合前后变更做出的推理，不混作事实；
  - **记录未回答的部分**：如果提交信息只有一句 `"bump retry"`，就诚实汇报"当年没人写下原因"——**记录缺失本身就是重要答案**，提醒你别对着历史偶然过度脑补。
- **`/teach` + `"convince me..."` 反向校验 Agent 自己**。`/teach` 站在 `/how` 和 `/why` 的肩膀上，刻意去掉 `"TL;DR"`、`"核心洞见"`、`"Pause"` 这类说教腔，用给同事白板讲原理的口吻从最小完整答案切入。加上 `"convince me it fixes the cause and not the symptom"`，或者直接拿来拷问 Agent 自己刚写的实现：

```text
/teach me why you implemented it this way and not with a queue. what did you trade off, and why?
```

这一下就把"走马观花"变成了"拿证据辩论"：Agent 无法靠罗列函数名蒙混过关，必须回代码找实锤自证清白。并且遇到 3 个以上移动部件时，`/teach` 禁止在文末扔一张塞满箭头的总览大图，而是坚持**渐进式画图**——先画 `A -> B`，重画时只加 `C`，下一张再补回边；流程结构用 Mermaid，空间重叠或滚动视口则用图像生成画白板草图。

## 同样是"找回上下文"，`/recall` 和 `session-pickup` 怎么分工？

刚上手 pstack 的人，很容易把 `/recall` 和 `session-pickup` Playbook 混为一谈——两者都在"翻旧账"，但它们的**输入粒度**和**对历史轨迹的信任方式**截然不同：

| 对比维度           | `/recall` 技能                                           | `session-pickup` Playbook                                |
| :----------------- | :------------------------------------------------------- | :------------------------------------------------------- |
| **典型场景**       | 跨多条线索捞回忆（"上周做导出做到哪了，线上还有啥问题"） | 精准续接某一条中断的会话、分支或 worktree                |
| **数据来源**       | 近期本地对话 + 共享记录（源码、issue、PR、报错监控）     | 指定会话的本地 `agent-transcripts/`、云端 URL 或分支记录 |
| **对旧工作的态度** | 汇总进展、卡点与已回滚修复，作为新任务的背景简报         | 把既有轨迹当权威输入，**严禁推倒重算或重跑已完成步骤**   |
| **核心核验动作**   | 用 `git` / `gh` 对照实时仓状态核对 PR 与分支             | 在**真实产物**上验证继承声明是否满足原始目标             |
| **结束动作**       | 按四段式契约输出简报后结束                               | 确定断点并路由到后续执行 Playbook 后立即交棒             |

```mermaid
flowchart LR
    Start["需要找回上下文继续干活"] --> Type{"单条未完分支/会话<br/>还是跨线索回忆?"}
    Type -- "多条线索 / 线上背景" --> Rec["/recall"]
    Rec --> RecDual["并行: 本地历史对话 + 共享记录(非只读)"]
    RecDual --> RecOut["git/gh 核验 -> 四段式简报"]
    Type -- "接管指定分支 / worktree" --> SP["session-pickup Playbook"]
    SP --> SPRead["读当前工作区轨迹 + diff 差量<br/>(不重做已完成步骤)"]
    SPRead --> SPVer["在真实产物上核验关键结论 -> 交棒后续 Playbook"]
```

先看 `/recall` 怎么防止"捞偏"和"漏网之鱼"：

- **双路并行，缺一不可**：一方面，它按工作区路径转义成的 `<slug>` 定位 `~/.cursor/projects/<slug>/agent-transcripts/<uuid>/<uuid>.jsonl`，派廉价快速的并行子代理按 `ls -t` 真实修改时间排序，先 grep 主题再局部读取，主线程只收结构化摘要；另一方面，只要主题指向具体的特性、文件或 bug，就必须同步扫**共享记录**——因为"改过又被回滚的 PR"和"线上还在冒的报错"都藏在外面。注意共享记录的子代理**不能开 `readonly`**，否则会直接丧失 MCP 调用能力；只有纯粹问 `"what did I do this week"` 这类无目标活动回顾时，才豁免共享记录扫描。如果用户已在提示词里给出了完整状态胶囊（路径、分支、改动），`/recall` 则直接跳过挖掘。
- **四段式简报契约**：所有发现经 `git`/`gh` 核验后，必须压成紧凑的四块交付物：
  1. `Capsule`：最多 5 条，概括这件事是什么、整体推进到哪；
  2. `Threads`：每条线索一行，且必须带 `[merged #N]`、`[open PR #N]`、`[in flight <branch>]`、`[verified, uncommitted]`、`[reverted #N]`、`[planned, not started]` 六选一状态标签；
  3. `Problems`：最多 5 条反复出现的症状与曾经上线又被回滚的方案，防止下次从同一个坑重来；
  4. `Next move`：唯一、具体、可执行的下一步动作。

再看 `session-pickup` 怎么接管半途而废的工作。当你留下一个写了一半的分支，直接下达接管指令：

```text
/poteto-mode take over this branch. read the decision log, figure out what's done, and continue from there. don't redo finished work.
```

它遵循四条极具工程性价比的纪律：

1. **保护主窗口并信任轨迹**：长对话记录扔给子代理提炼决策时间线（避免撑爆主线程上下文），结合 `git log` / `git diff` 盘点已落地改动，明确禁止 Agent 喊着"为了稳妥我从头复现验证一遍"把前任干过的活重做一遍。
2. **不信口头自报，只验真实产物**：不重做过程不等于轻信前任那句"测试全过"，接管者仍要对照原始目标在真实代码或产物上做一次终态核验。
3. **严守工作区安全红线**：读本地对话只准看当前工作区系统提示指明的 `agent-transcripts/`，**严禁跨工作区 glob 扫描 `~/.cursor/projects/*/`**，以免把其他无关项目的私密对话串台带入。
4. **定好断点就交棒**：理清已完成与待办的差量后，立刻路由到对应的执行 Playbook（继续开发、交付结论或做失败复盘），`session-pickup` 本身到此收工。

## 改完怕弄坏别处？`/blast-radius` 为什么要求"跑代码"而不是写报告？

看懂了现在（`/how`），查清了过去（`/why`），当你准备合并一个分支、或者审一个心里没底的小 diff 时，就需要第三个维度的武器——`/blast-radius`（爆炸半径分析）。

很多人以为影响面分析就是用 `grep` 搜出所有调用方。但在 pstack 看来，列调用方 Agent 一秒就能干完，根本算不上分析；真正把系统搞挂的，全在 `grep` 搜不到的四类暗角：

- **三方库实际实现**：不能只看类型签名，要读锁死版本的依赖库源码和本地 patch；
- **执行时机与生命周期**：例如异步微任务（microtask）顺序、组件 `unmount`/`teardown` 清理时机，以及不同前端框架（如 Solid 与 React）的响应差异；
- **跨边界隐式契约**：接口返回的 JSON 字段、数据库列约束、另一种语言共同解析的线协议（wire format）与 feature flag；
- **多跳下游效应**：直接调用方没报错，但三跳之外的消费方依赖了某个被悄悄改变的副作用。

更危险的是，Agent 写起"影响面报告"来总是文笔流畅、无懈可击，哪怕里面有一半是猜的，读起来也很像真的。所以 `/blast-radius` 要求：**别轻信自己写的报告，找出"这个改动之所以安全，全靠哪一两个核心事实"**（例如"该调用只清理已失活的缓存条目，别的一概不碰"），然后沿着五级确信度阶梯尽可能往下压，并诚实写明停在了第几级：

```mermaid
flowchart LR
    S1["1. 口头断言<br/>(毫无价值)"] --> S2["2. 指向真实源码行<br/>(file:line / 三方库源码)"]
    S2 --> S3["3. 逻辑走通排雷<br/>(证明坏路径走不到)"]
    S3 --> S4["4. 跑真实代码脚本<br/>(引入同款库直接调用，错就大声报错)"]
    S4 --> S5["5. 运行中应用复现<br/>(端到端确认)"]
```

把力气花在这一个核心事实的第 4 级验证上——写几行脚本直接引入项目打包的真实依赖并调用目标函数，比罗列二十条"可能会出事"的猜测管用得多。`/blast-radius` 的五段交付契约也完全围绕这套实证逻辑展开：

- **What it does**：改动真正做了什么，包含 diff 表面没写出来的隐式行为变化；
- **The one fact it's safe because of**：写清那条兜底的安全事实、推进到了确信度第几级以及脚本实测输出，跑不通就老实标注 `unproven`；
- **Risks**：只留经核实的风险，逐条标明破坏路径、`file:line`、真实概率与代价；
- **Cleared**：单独列出已经排查并确认安全的分支或调用点；
- **Before you merge**：合并前成本最低的复现/防线测试（直接附上刚才跑通的那段脚本）；如果改动波及面极大，还可以切进 `arena` 让多模型背靠背抓 bug 再合并结果。

交叉对比 `cursor-plugins/pstack` 与 `pstack-claude` 两套仓库时，还能发现一条关键的**触发时机演进**：

| 仓库实现                | 主要触发时机                             | 解决的核心痛点                                                                                                                                                  |
| :---------------------- | :--------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cursor-plugins/pstack` | **发布/合并前（before it ships）**       | 审查令人心里没底的小 diff，或回答 `"what could this break"`，防线设在合入前                                                                                     |
| `pstack-claude`         | **发布前 + 设计开始前（before design）** | 当需求文档断言了现有代码行为（如 `"make endpoint X public"` 或 `"X already handles Y"`），先将其视为待证假设跑**消费方普查（consumer census）**，再决定怎么设计 |

这一前移非常犀利：很多需求文档里的"顺手把接口 X 改成公开"其实暗含了对现状的错误假设，把 `blast-radius` 提到架构设计之前，就能在画图前先摸清消费方底数，省去整套方案推翻重来的返工。

## 容易踩的坑

- **只问原因却忘了锁定只读**：只说 `"investigate why X happens"` 而不加 `"don't change any code yet"`，部分模型会在定位到疑点后顺手改文件；一旦不需要立刻动代码，务必把只读约束放在提示词末尾。
- **拿 `/recall` 替代 `session-pickup`**：前者用于跨多条聊天和外部工单捞取本周上下文，后者用于精准续接某一条未完成的分支或 worktree；提示词里若已经给了清晰分支和文件路径，直接走 `session-pickup` 或开干即可，强行 `/recall` 只会空耗时间和上下文。
- **拿 `grep` 结果当爆炸半径报告交差**：只列出直接调用方而不去核对三方库源码、跨进程数据契约、生命周期时序，且不运行第 4 级验证脚本，得到的只是一份让人安心的"幻觉报告"。
- **在 `/recall` 或 `session-pickup` 中越界扫描目录**：为了图省事全局扫描 `~/.cursor/projects/*/`，极易把其他项目的私密对话拖进当前工作区上下文，破坏工作区隔离边界。

## 小结

- 根因不明时先用 `"don't change any code yet"` 锁死只读模式走 `Investigation` Playbook，把数据证据与主观猜测拆开，并在前提错误时直接反驳。
- `/how` 讲当下代码运行流与模块分层，`/why` 查 commit 与 PR 记录并允许给出"没人写原因"，`/teach` 并行调动两者配合 `"convince me..."` 和渐进式图表输出可检验的心智模型。
- `/recall` 聚合跨多条对话与外部共享记录（需非只读权限以调用 MCP）的工作全貌；`session-pickup` 专攻单分支冷启动续接，信任既有轨迹不做重复劳动，只核验真实产物且严禁跨工作区扫描记录。
- `/blast-radius` 不靠写报告说服人，而是找出核心安全假设并用跑真代码（至少推进到第 4 级脚本验证）去证伪风险；在 `pstack-claude` 中，当需求断言了现有代码行为时，它还被前移到了设计开始之前。

## 参考

- `docs/cursor-plugins/pstack/docs/guide/03-understand.md`（理解代码阶段的总体指南与提示词范式）
- `docs/cursor-plugins/pstack/skills/poteto-mode/playbooks/investigation.md` 与 `session-pickup.md`（只读调查与会话接管 Playbook）
- `docs/cursor-plugins/pstack/skills/how/SKILL.md`、`why/SKILL.md`、`teach/SKILL.md`、`recall/SKILL.md`（四大理解技能定义）
- `docs/cursor-plugins/pstack/skills/blast-radius/SKILL.md` 与 `docs/pstack-claude/plugins/pstack/skills/blast-radius/SKILL.md`（爆炸半径分析流程及设计前触发策略差异对照）
