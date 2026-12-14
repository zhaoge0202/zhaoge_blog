---
title: "AI 编程"
description: "整理编程助手、代码审查与验收方法，区分实践记录和教学案例。"
article: false
breadcrumb: true
editLink: false
prev:
  {
    text: "怎样设计一个能撤权、可追溯的企业知识库？",
    link: "/ai/ai-enterprise-knowledge-base-design.html",
  }
next:
  text: "如何用 AI 做代码审查但不放弃工程判断？"
  link: "/ai-coding/ai-coding-code-review.html"
---

# AI 编程

用 AI 工具提升日常开发效率：编程助手、代码评审、工作流改造。结合实践记录与明确标注的教学案例，讲清任务边界、定位方法和验收依据。

## 题目列表

- [如何用 AI 做代码审查但不放弃工程判断？](./ai-coding-code-review.html)
- [如何给 AI 准备一个可复用的项目上下文？](./ai-coding-project-context.html)
- [如何用 AI 辅助重写技术文章？](./ai-coding-technical-writing.html)
- [AI 生成代码后应该怎样验收？](./ai-coding-acceptance.html)
- [怎样用 AI 定位 Java 多租户缺陷，并设计能抓错的测试？](./ai-coding-java-bugfix-walkthrough.html) - 用构造案例追踪身份与 SQL，解释跨租户修复、过度 Mock 和状态断言。
- [怎样让 AI 重构遗留 Java 模块，同时保留原有行为？](./ai-coding-legacy-refactoring.html) - 用订单导出案例设计行为基线、小步提取、兼容核对与无副作用对照。
- [AI 编程选 CLI 还是 IDE？](./ai-coding-cli-vs-ide.html) - 按任务类型和上下文形态分工，别一刀切。
- [Spec 驱动编程怎么治 Vibe Coding 的野？](./ai-coding-spec-coding.html) - 用规范和验收把 Vibe Coding 拉回工程化。
- [AGENTS.md/CLAUDE.md 上下文规则怎么写？](./ai-coding-context-rules.html) - 给 AI 的项目级常驻约束怎么写不踩坑。
- [Vibe Coding 实战里那些少踩坑的技巧](./ai-coding-vibe-coding-tips.html) - Git、Spec、上下文、多 Agent 少翻车。
- [多 Agent 配合 git worktree，怎样拆任务和整合结果？](./ai-coding-worktree-collaboration.html) - 固定共同基线与契约，按确定提交交接，并验证整合后的业务语义。
- [怎样用 AI 审查一个真实 PR，并用测试核对结论？](./ai-coding-pr-review-case.html) - 复审站点迁移，跟着原始差异和构建产物核对一条导航。
- [编码 Agent 怎样接入 CI，辅助审查 PR？](./ai-coding-ci-review.html) - 固定提案版本，分开受限分析与结果发布，处理不可信输入和过期报告。

## Poteto Mode（pstack）工程工作流专题

围绕官方 `cursor/plugins/pstack` 与跨宿主移植版 `pstack-claude` 交叉验证，系统拆解任务路由、22 个工程剧本、24 条原则、形式化验证与多运行时适配：[进入 Poteto Mode（pstack）专题首页](./pstack/)。

- [Poteto Mode（pstack）是什么？它怎样把 AI 编程变成工程工作流？](./pstack/pstack-overview.html) - 整体五层架构、设计哲学与双仓库全景对比。
- [pstack 怎样做模型分层预算与初始化配置？](./pstack/pstack-setup-and-models.html) - 角色模型表、推理预算与跨平台落盘机制。
- [poteto-mode 怎样路由任务，提示词该怎么写才不跑偏？](./pstack/pstack-router-and-prompting.html) - 22 剧本匹配、五要素提示词与辅助提问技能。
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

## Agent 编排与工程生态扩展

基于 `cursor/plugins` 仓库其余高价值工程插件整理，补充 `pstack` 之外的编排范式、工具契约与审阅界面设计：

- [除了 Poteto Mode，还有哪些主流 Agent 编排模式？](./ai-coding-agent-orchestration-patterns.html) - 对比 `advisor`、`ralph-loop`、`orchestrate` 与 `continual-learning`。
- [怎样设计对 Coding Agent 友好的 CLI 与代码仓库？](./ai-coding-agent-friendly-cli-and-repo.html) - 拆解 `cli-for-agent` 命令契约与 `agent-compatibility` 四维体检。
- [另一个团队怎么用 pstack？拆解 dyl-stack 与 cursor-team-kit 工具链](./ai-coding-dyl-stack-and-team-kit.html) - `The Algorithm`、个人门禁裁剪与 `control-ui`/`verify-this` 工具链。
- [从文件目录树到重要度排序：PR Review Canvas 怎样重构 AI 代码审阅？](./ai-coding-pr-review-canvas.html) - `pr-review-canvas` 双实现对比与 `docs-canvas` 结构化审阅思路。
- [Agent Swarm 是什么？怎样在多智能体协作中用好蜂群模式？](./ai-coding-agent-swarm.html) - 对比 Subagent、`pstack /swarm`、Antigravity `/swarm` 与 `/teamwork` 协作边界。
