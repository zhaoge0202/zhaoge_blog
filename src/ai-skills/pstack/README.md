---
title: "Poteto Mode（pstack）工程工作流"
description: "全量拆解 cursor/plugins/pstack 与 pstack-claude：路由机制、22 个剧本、24 条原则、形式化验证与跨宿主移植。"
article: false
breadcrumb: true
editLink: false
prev: { text: "Skills 与工作流", link: "/ai-skills/" }
next:
  {
    text: "Poteto Mode（pstack）是什么？它怎样把 AI 编程变成工程工作流？",
    link: "/ai-skills/pstack/pstack-overview.html",
  }
---

# Poteto Mode（pstack）工程工作流

> 围绕 Cursor 官方插件 `cursor/plugins/pstack` 与跨宿主移植版 `michael-denyer/pstack-claude` 两套仓库交叉验证，把“先深潜再求快”的 AI 编程工程体系拆成可落地的原理与方法。

## 为什么值得系统看一遍

很多团队用 AI 写代码卡在同一个地方：提示词越写越长，模型还是会拍脑袋改代码、跳过复现、堆注释和防御性废话，最后靠人工逐行擦屁股。`pstack` 与其总控入口 `/poteto-mode` 把资深工程师的直觉拆成了**可执行路由、22 个工程剧本（Playbook）、24 条可转向原则（Principles）、只读调研与对抗审查、项目级/形式化验证，以及 PR 交付与跨宿主适配流水线**。

## 知识主线

总览与模型配置 → 提示词与只读调研 → 设计仲裁与 24 条工程原则 → 构建/调试/取证/清理/审查 → 机器验证与 TLA+/Lean 4 兜底 → PR 盯盘、过夜审计与 Autopilot 合入 → 14 运行时跨宿主工程与双盲 Eval 演进

## 题目列表

### 模块一：总览、路由与环境配置

- [Poteto Mode（pstack）是什么？它怎样把 AI 编程变成工程工作流？](./pstack-overview.html) — 五层架构、设计哲学，以及原版 `cursor/plugins/pstack` 与 `pstack-claude` 的全貌对比。
- [pstack 怎样做模型分层预算与初始化配置？](./pstack-setup-and-models.html) — `setup-pstack` 角色模型表、推理预算、`auto` 真实语义与跨平台落盘。
- [poteto-mode 怎样路由任务，提示词该怎么写才不跑偏？](./pstack-router-and-prompting.html) — 22 剧本路由器、五要素提示词写法、`sharpen`/`reframe`/`bro` 分工与 `worker.md` 铁律。
- [需求说不清或问得太浅？深度拆解 /reframe 与 /sharpen 的提示词升维设计](./pstack-reframe-and-sharpen.html) — 术语重构与四步深化机制、提交演进踩坑史、串联打法与 `disable-model-invocation` 跨宿主差异。

### 模块二：调研、设计与 24 条工程原则

- [改代码前，pstack 怎样靠只读调研和历史考古摸清真相？](./pstack-understand-before-edit.html) — `investigation`、`how`、`why`、`teach`、`recall`、`session-pickup` 与 `blast-radius` 协作。
- [设计拿不准时，architect、arena、swarm 和 interrogate 怎么选？](./pstack-design-and-arbitration.html) — 设计阶梯、竞技场嫁接 vs 蜂群分片、对抗审查与先原型后计划原则。
- [pstack 核心与架构原则（前 16 条）：怎样从根上砍掉复杂度？](./pstack-principles-core-and-arch.html) — 10 条 Core 设计原则、6 条 Architecture 边界原则与 TypeScript 落地规则。
- [pstack 验证、委派与元原则（后 8 条）：怎样防止 Agent 自嗨？](./pstack-principles-verify-and-delegate.html) — 5 条实证验证原则、2 条上下文委派原则与 1 条结构固化元原则。

### 模块三：构建、清理与验证体系

- [从 Feature 到 Hillclimb：pstack 的构建、调试与取证 Playbook 怎么运转？](./pstack-playbooks-build-and-debug.html) — `feature`、`bug-fix`、`refactoring`、`perf-issue`、`hillclimb`、取证与 `visual-parity`。
- [提交前怎样做多层去水与审查？拆解 deslop、no-comments 与 thermos](./pstack-code-cleanup-and-review.html) — 代码去水、文风去水、`Comment Sicko` 审注释与 `thermos` 深度审计。
- [怎样用项目级验证技能与 7 问基准清单，把“我测过了”变成铁证？](./pstack-verification-and-benchmarks.html) — `create-verification-skill`、`maintain-verification-skill` 与 `benchmark-checklist`。
- [测试测不到的并发竞态与状态机死角，pstack 怎样用 TLA+ 与 Lean 4 兜底？](./pstack-formal-verification-and-statechart.html) — 形式化验证技能生成与维护、`statechart` 出图与 `PiScheduler.tla` 自验证案例。

### 模块四：PR 交付与自动驾驶

- [从开 PR 到推到可合并：opening-a-pr、babysit 与 watch-pr 怎样协同？](./pstack-pr-and-babysit.html) — 40 行 PR 契约、冲突→线程→CI 盯盘顺序、Bugbot 怀疑式分诊与云端 REST 降级。
- [怎样让 Agent 通宵干活不翻车？无人值守契约与决策审计日志](./pstack-overnight-and-audit.html) — `autonomous-run` 契约、`pause-safely`、`show-me-your-work` TSV 安全审计与 `ketchup` 同步。
- [多 PR 并行与栈式合入，autopilot、shipping 与 worktree 清理怎样不出错？](./pstack-autopilot-and-worktree.html) — `autopilot-full/stack`、`git patch-id` 合入、`figure-it-out`、`worktree-cleanup` 与 `benny`。

### 模块五：跨平台移植与持续进化

- [一套 Skill 怎样跑在 14 个 Agent 运行时？对比原版与 pstack-claude 工程设计](./pstack-multi-harness-porting.html) — 构建期转译流水线、Hooks 路由及 Claude Code / Antigravity / Pi / Copilot / Codex 适配坑。
- [怎样让工作流越用越懂你？automate-me、reflect、correct 与双盲 eval](./pstack-self-evolution-and-eval.html) — 个人模式挖掘、四级仓库防错固化、`no-prose` 裁剪与防观察者效应双盲实验。
