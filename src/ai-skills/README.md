---
title: "Skills 与工作流"
description: "系统拆解主流开源 Agent Skills、Plugin 生态与工程工作流体系。"
article: false
breadcrumb: true
editLink: false
prev: { text: "编码 Agent 怎样接入 CI，辅助审查 PR？", link: "/ai-coding/ai-coding-ci-review.html" }
next: { text: "Poteto Mode（pstack）工程工作流", link: "/ai-skills/pstack/" }
---

# Skills 与工作流

聚焦开源 Agent Skills、Plugin 生态与多运行时工程工作流拆解：看一线团队怎样把提示词、路由、验证门禁、多智能体编排与设计到代码闭环固化成可复用资产。

> 如果还没看过 Agent Skills 的底层加载机制与安全边界，推荐先读「AI 应用开发」专栏里的三篇先修笔记：
> [Agent Skills 怎样按需加载，执行约束由谁保证？](../ai/ai-agent-skills-harness.html) · [接入第三方工具和 Skill 后，怎样管理版本、权限与供应链？](../ai/ai-agent-tool-supply-chain.html) · [MCP 解决什么问题，和 Function Calling、Agent、Skill 有什么关系？](../ai/ai-mcp-architecture.html)

## Poteto Mode（pstack）工程工作流专题

围绕官方 `cursor/plugins/pstack` 与跨宿主移植版 `pstack-claude` 交叉验证，系统拆解任务路由、22 个工程剧本、24 条原则、形式化验证与多运行时适配：[进入 Poteto Mode（pstack）专题首页](./pstack/)。

- [Poteto Mode（pstack）是什么？它怎样把 AI 编程变成工程工作流？](./pstack/pstack-overview.html) - 整体五层架构、设计哲学与双仓库全景对比。
- [pstack 怎样做模型分层预算与初始化配置？](./pstack/pstack-setup-and-models.html) - 角色模型表、推理预算与跨平台落盘机制。
- [poteto-mode 怎样路由任务，提示词该怎么写才不跑偏？](./pstack/pstack-router-and-prompting.html) - 22 剧本匹配、五要素提示词与辅助提问技能。
- [需求说不清或问得太浅？深度拆解 /reframe 与 /sharpen 的提示词升维设计](./pstack/pstack-reframe-and-sharpen.html) - `/reframe` 术语重构、`/sharpen` 四步深化、演进踩坑与跨宿主适配差异。
- [改代码前，pstack 怎样靠只读调研和历史考古摸清真相？](./pstack/pstack-understand-before-edit.html) - `investigation`、`how`、`why`、`teach`、`recall` 与 `blast-radius`。
- [设计拿不准时，architect、arena、swarm 和 interrogate 怎么选？](./pstack/pstack-design-and-arbitration.html) - 设计阶梯、多候选嫁接 vs 分片并发与对抗审查。
- [pstack 核心与架构原则（前 16 条）：怎样从根上砍掉复杂度？](./pstack/pstack-principles-core-and-arch.html) - Core 10 条、Architecture 6 条与 TypeScript 落地规则。
- [pstack 验证、委派与元原则（后 8 条）：怎样防止 Agent 自嗨？](./pstack/pstack-principles-verify-and-delegate.html) - 实证验证、上下文委派与结构固化元原则。
- [从 Feature 到 Hillclimb：pstack 的构建、调试与取证 Playbook 怎么运转？](./pstack/pstack-playbooks-build-and-debug.html) - 日常开发、性能爬坡与运行时/Trace 取证剧本。
- [提交前怎样做多层去水与审查？拆解 deslop、no-comments 与 thermos](./pstack/pstack-code-cleanup-and-review.html) - 代码/文风/注释三道清理关与 `thermos` 核弹审查。
- [怎样用项目级验证技能与 7 问基准清单，把“我测过了”变成铁证？](./pstack/pstack-verification-and-benchmarks.html) - `create-verification-skill`、`maintain-verification-skill` 与基准 7 问。
- [测试测不到的并发竞态与状态机死角，pstack 怎样用 TLA+ 与 Lean 4 兜底？](./pstack/pstack-formal-verification-and-statechart.html) - 形式化验证技能、`statechart` 与 `PiScheduler.tla` 自验证。
- [从开 PR 到推到可合并：opening-a-pr、babysit 与 watch-pr 怎样协同？](./pstack/pstack-pr-and-babysit.html) - PR 契约、盯盘优先级、Bugbot 分诊与云端降级。
- [怎样让 Agent 通宵干活不翻车？无人值守契约与决策审计日志](./pstack/pstack-overnight-and-audit.html) - 过夜契约、安全暂停、TSV 审计日志与 `ketchup` 同步。
- [多 PR 并行与栈式合入，autopilot、shipping 与 worktree 清理怎样不出错？](./pstack/pstack-autopilot-and-worktree.html) - 并行队列、`git patch-id` 合入、`figure-it-out` 与 `benny`。
- [一套 Skill 怎样跑在 14 个 Agent 运行时？对比原版与 pstack-claude 工程设计](./pstack/pstack-multi-harness-porting.html) - 构建期转译流水线与 Claude Code / Antigravity / Pi 等宿主坑。
- [怎样让工作流越用越懂你？automate-me、reflect、correct 与双盲 eval](./pstack/pstack-self-evolution-and-eval.html) - 个人模式提炼、仓库四级防错与双盲实验。

## Agent 编排与插件生态

基于 `cursor/plugins`、Google Labs `stitch-skills` 等代表性开源插件仓库整理，拆解编排范式、工具契约、审阅界面、蜂群协作与设计到代码闭环：

- [除了 Poteto Mode，还有哪些主流 Agent 编排模式？](./ai-skills-agent-orchestration-patterns.html) - 对比 `advisor`、`ralph-loop`、`orchestrate` 与 `continual-learning`。
- [怎样设计对 Coding Agent 友好的 CLI 与代码仓库？](./ai-skills-agent-friendly-cli-and-repo.html) - 拆解 `cli-for-agent` 命令契约与 `agent-compatibility` 四维体检。
- [另一个团队怎么用 pstack？拆解 dyl-stack 与 cursor-team-kit 工具链](./ai-skills-dyl-stack-and-team-kit.html) - `The Algorithm`、个人门禁裁剪与 `control-ui`/`verify-this` 工具链。
- [从文件目录树到重要度排序：PR Review Canvas 怎样重构 AI 代码审阅？](./ai-skills-pr-review-canvas.html) - `pr-review-canvas` 双实现对比与 `docs-canvas` 结构化审阅思路。
- [Agent Swarm 是什么？怎样在多智能体协作中用好蜂群模式？](./ai-skills-agent-swarm.html) - 对比 Subagent、`pstack /swarm`、Antigravity `/swarm` 与 `/teamwork` 协作边界。
- [设计稿到代码怎样做成可验证的 Agent Skills 闭环？拆解 Google Stitch Skills](./ai-skills-stitch-skills.html) - 拆解三插件双向流、`DESIGN.md`、接力棒循环、大文件脚本安全边界与 SWC AST 校验门禁。
