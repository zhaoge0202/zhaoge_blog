---
title: "面试准备"
description: "面试准备栏目，给出复习顺序、项目表达与追问准备，而不是堆砌资料。"
article: false
pageInfo: false
breadcrumb: true
editLink: false
next:
  text: "Java 后端面试到底该怎么准备？"
  link: "/interview-preparation/interview-prep-overview.html"
---

# 面试准备

<script setup>
const steps = [
  {
    title: "建立准备主线：Java 后端面试到底该怎么准备？",
    link: "/interview-preparation/interview-prep-overview.html",
    desc: "明确考察维度与精力分配，避免陷入无休止的零散背题。",
  },
  {
    title: "按节奏推进：Java 后端四周怎么复习？",
    link: "/interview-preparation/interview-prep-four-week-plan.html",
    desc: "拆解每周复习重点、项目打磨节点与模拟自检清单。",
  },
  {
    title: "投递前打磨：简历怎么写才不被秒刷？",
    link: "/interview-preparation/interview-prep-resume.html",
    desc: "把模糊职责改写成可量化、可追问、有技术亮点的工程成果。",
  },
  {
    title: "开场定调：自我介绍怎么说才不像背书？",
    link: "/interview-preparation/interview-prep-self-intro.html",
    desc: "在 90 秒内把面试官的注意力自然引导到你最擅长的项目与深水区。",
  },
  {
    title: "讲透 2-3 个项目：项目经验怎么用 STAR 讲清楚？",
    link: "/interview-preparation/interview-prep-project-star.html",
    desc: "把背景、冲突、方案取舍与量化收益讲成有说服力的工程故事。",
  },
  {
    title: "应对连环深挖：高频题怎么准备追问树？",
    link: "/interview-preparation/interview-prep-followup-trees.html",
    desc: "从第一层概念扩充到第 3-4 层源码细节、边界异常与线上取舍。",
  },
  {
    title: "临场稳态与反问：避坑、反问与紧张兜底",
    link: "/interview-preparation/interview-prep-common-traps.html",
    desc: "覆盖容易答飘的雷区、高分反问策略与临场卡壳时的降压话术。",
  },
];

const featured = [
  { meta: "避坑指南", title: "面试里最容易答飘的点有哪些？", link: "/interview-preparation/interview-prep-common-traps.html" },
  { meta: "加分环节", title: "反问环节问什么才不丢分？", link: "/interview-preparation/interview-prep-questions-to-ask.html" },
  { meta: "临场兜底", title: "面试紧张到发挥失常怎么办？", link: "/interview-preparation/interview-prep-nerves.html" },
  { meta: "回补盲区", title: "进入 Java 核心体系查漏补缺", link: "/java/" },
  { meta: "回补盲区", title: "进入数据库与存储查漏补缺", link: "/database/" },
  { meta: "AI 专项", title: "进入 AI 应用与 Agent 工程专项", link: "/ai/" },
];
</script>

<DomainHub
  badge="INTERVIEW PLAYBOOK"
  stat="7 步系统路径 · 9 篇实战指南"
  lead="这里不堆砌焦虑和海量题单，而是先给出清晰的复习顺序、简历与项目表达框架，以及面对第 3-4 层连环追问的实战兜底方案。"
  steps-title="建议推进顺序"
  :steps="steps"
  featured-title="临场策略与知识域衔接"
  :featured="featured"
/>

## 复习原则

- **先讲问题与取舍**：每道题先说清解决什么问题、关键流程和边界条件，再展开细节。
- **落回真实项目**：尽量把抽象原理与真实配置、线上风险、监控指标和排障动作挂钩。
- **保留独立判断**：遇到不同资料口径冲突时，回到官方文档或源码验证并形成自己的结论。
