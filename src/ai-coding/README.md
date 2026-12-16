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

## 延伸专栏

开源 Agent Skills、Plugin 生态与完整工程工作流（包括 `Poteto Mode / pstack`、编排模式、PR Review Canvas、Agent Swarm 与 Google Stitch Skills）已统一归入独立专栏：[进入 Skills 与工作流专栏](../ai-skills/)。
