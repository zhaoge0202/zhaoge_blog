---
title: "博客"
description: "独立博客栏目，按时间线记录实战、bug、tips 与随笔，强调个人判断。"
article: false
pageInfo: false
breadcrumb: true
editLink: false
---

# 博客

<script setup>
const groups = [
  {
    title: "实战记录",
    subtitle: "一线架构复盘与源码拆解",
    items: [
      {
        date: "2026-11-11",
        title: "大厂 AI 后端面经复盘：网关协议转换、工具适配、上下文治理与 10 万行 Excel 场景题",
        desc: "复盘真实 AI 后端高强度场景追问：Canonical IR 协议编译、SSE 状态机与超长表格检索。",
        link: "/blog/practice/2026-11-11-ai-gateway-agent-context-interview.html",
      },
      {
        date: "2026-10-29",
        title: "读《pi 的设计艺术》：生产级 Coding Agent 运行时架构与工程决策复盘",
        desc: "拆解无状态双层循环、JSONL 会话树、工具约束边界与极简运行时哲学。",
        link: "/blog/practice/2026-10-29-pi-agent-runtime-architecture.html",
      },
      {
        date: "2026-07-30",
        title: "手写一个 RPC 框架再读源码的一次复盘",
        desc: "自己从零踩完服务注册、动态代理与序列化深坑后，重看 Dubbo 与 gRPC 的架构取舍。",
        link: "/blog/practice/2026-07-30-read-source-code-rpc.html",
      },
      {
        date: "2026-06-18",
        title: "把本地 Markdown 媒体同步接到 R2 的一次实战",
        desc: "静态知识库图床自动化同步、内容哈希去重与零人工维护链路实践。",
        link: "/blog/practice/2026-06-18-r2-media-sync-tutorial.html",
      },
    ],
  },
  {
    title: "随笔与思考",
    subtitle: "学习方法、技术判断与工程反思",
    items: [
      {
        date: "2026-07-30",
        title: "计算机基础怎么学才能融会贯通",
        desc: "用一条真实 HTTP 请求串联网络、OS、JVM 与数据库的立体学习法。",
        link: "/blog/essays/2026-07-30-learn-cs-connect.html",
      },
      {
        date: "2026-07-30",
        title: "糟糕程序员的坏习惯，我中了几个",
        desc: "直面日常写代码、排查 Bug 与沟通协作里的真实反模式清单。",
        link: "/blog/essays/2026-07-30-bad-habits.html",
      },
      {
        date: "2026-07-02",
        title: "我让 AI 预测了半个月世界杯，最后弄明白它只是在写剧本",
        desc: "半个月实测之后，对大模型「合理叙事」与「真实概率预测」边界的冷静复盘。",
        link: "/blog/essays/2026-07-02-ai-worldcup-betting.html",
      },
      {
        date: "2026-06-16",
        title: "从资料汇总转向内容纠偏",
        desc: "为什么不再满足于搬运八股笔记，而是用源码与实测交叉校验每一条结论。",
        link: "/blog/essays/2026-06-16-note-1.html",
      },
    ],
  },
];
</script>

<DomainHub
  badge="FIELD NOTES & ESSAYS"
  stat="独立博客 · 按时间线持续沉淀"
  lead="博客与体系化知识库分开组织。这里不追求知识面完备，而是按时间线记录真实项目实战、踩坑排障、源码复盘与个人技术判断。"
  :groups="groups"
/>
