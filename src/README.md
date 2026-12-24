---
home: true
title: "后端进阶知识库"
shortTitle: "拾级"
description: "拾级 —— 面向 Java 后端与 AI 工程的进阶知识库，按知识域讲透高频原理、工程取舍与真实排障，并保留独立博客记录实战与复盘。"
heroText: "拾级"
tagline: "面向 Java 后端与 AI 工程的进阶知识库，讲透高频原理、工程取舍与真实排障。"
actions:
  - text: "开始复习"
    link: "/interview-preparation/"
    type: "primary"
  - text: "进入博客"
    link: "/blog/"
    type: "default"
---

<div class="home-stats" aria-label="知识库概览">
  <div class="home-stat">
    <strong>500+</strong>
    <span>体系化技术笔记</span>
  </div>
  <div class="home-stat">
    <strong>8 大域</strong>
    <span>Java · 数据库 · 架构 · AI</span>
  </div>
  <div class="home-stat">
    <strong>交叉纠偏</strong>
    <span>标明版本与适用边界</span>
  </div>
  <div class="home-stat">
    <strong>前沿同步</strong>
    <span>自动追踪多源技术 RSS</span>
  </div>
</div>

## 知识域地图

<div class="home-domain-grid">
  <a class="home-domain-card" href="/interview-preparation/">
    <div class="home-domain-meta">
      <span class="home-domain-index">01</span>
      <span class="home-domain-count">9 篇</span>
    </div>
    <strong>面试准备</strong>
    <p>复习节奏、简历打磨、STAR 表达与高频追问树</p>
  </a>
  <a class="home-domain-card" href="/java/">
    <div class="home-domain-meta">
      <span class="home-domain-index">02</span>
      <span class="home-domain-count">72 篇</span>
    </div>
    <strong>Java 核心</strong>
    <p>语言设计、集合源码、并发模型、JVM 调优与 IO</p>
  </a>
  <a class="home-domain-card" href="/database/">
    <div class="home-domain-meta">
      <span class="home-domain-index">03</span>
      <span class="home-domain-count">106 篇</span>
    </div>
    <strong>数据库与存储</strong>
    <p>MySQL 事务与锁、Redis 架构、SQL、ES 与 MongoDB</p>
  </a>
  <a class="home-domain-card" href="/cs-basics/">
    <div class="home-domain-meta">
      <span class="home-domain-index">04</span>
      <span class="home-domain-count">49 篇</span>
    </div>
    <strong>计算机基础</strong>
    <p>操作系统、计算机网络、数据结构与核心算法</p>
  </a>
  <a class="home-domain-card" href="/system-design/">
    <div class="home-domain-meta">
      <span class="home-domain-index">05</span>
      <span class="home-domain-count">123 篇</span>
    </div>
    <strong>系统设计</strong>
    <p>分布式、高性能、高可用、工程交付与行业实践</p>
  </a>
  <a class="home-domain-card" href="/ai/">
    <div class="home-domain-meta">
      <span class="home-domain-index">06</span>
      <span class="home-domain-count">106 篇</span>
    </div>
    <strong>AI 工程</strong>
    <p>LLM 原理、RAG 检索、Agent 运行时、MCP 与 AI 编程</p>
  </a>
  <a class="home-domain-card" href="/tools/">
    <div class="home-domain-meta">
      <span class="home-domain-index">07</span>
      <span class="home-domain-count">24 篇</span>
    </div>
    <strong>工具实践</strong>
    <p>Docker、Git、Maven、Gradle 与日常研发提效</p>
  </a>
  <a class="home-domain-card" href="/feeds/">
    <div class="home-domain-meta">
      <span class="home-domain-index">08</span>
      <span class="home-domain-count">每日更新</span>
    </div>
    <strong>订阅动态</strong>
    <p>一手技术博客 RSS 聚合雷达、学习路线与书单</p>
  </a>
</div>

## 精选高频深挖

<div class="question-radar">
  <a href="./java/concurrent/java-concurrency-thread-pool.html">
    <span>并发</span>
    <strong>线程池 7 个参数怎么理解？</strong>
    <em>核心线程、阻塞队列、拒绝策略与线上调优</em>
  </a>
  <a href="./java/jvm/jvm-g1-vs-cms.html">
    <span>JVM</span>
    <strong>G1 相比 CMS 改进了什么？</strong>
    <em>Region 分区、停顿预测、并发标记与适用场景</em>
  </a>
  <a href="./database/mysql/mysql-mvcc-read-view.html">
    <span>MySQL</span>
    <strong>MVCC 和 ReadView 是怎么工作的？</strong>
    <em>事务隔离、Undo 版本链与可见性判断规则</em>
  </a>
  <a href="./database/redis/redis-cache-consistency.html">
    <span>Redis</span>
    <strong>如何保证缓存和数据库一致性？</strong>
    <em>旁路缓存、延迟双删与最终一致性权衡</em>
  </a>
  <a href="./high-availability/high-availability-rate-limiting.html">
    <span>高可用</span>
    <strong>限流算法怎么选：固定窗口、滑动窗口、漏桶、令牌桶？</strong>
    <em>保护对象、突发流量应对与分布式实现成本</em>
  </a>
  <a href="./ai/ai-agent-context-engineering.html">
    <span>AI 工程</span>
    <strong>Agent 上下文怎么装配，历史太长时怎么压缩？</strong>
    <em>Token 预算核算、证据装配与会话压缩恢复</em>
  </a>
</div>

## 最近实战与随笔

<div class="home-blog-list">
  <a class="home-blog-row" href="./blog/practice/2026-11-11-ai-gateway-agent-context-interview.html">
    <div class="home-blog-meta">
      <time datetime="2026-11-11">2026-11-11</time>
      <span class="home-blog-tag">实战</span>
    </div>
    <div class="home-blog-body">
      <strong>大厂 AI 后端面经复盘：网关协议转换、工具适配与上下文治理</strong>
      <p>从 Canonical IR 协议编译、SSE 状态机到 10 万行 Excel 检索工具的工程设计。</p>
    </div>
  </a>
  <a class="home-blog-row" href="./blog/practice/2026-10-29-pi-agent-runtime-architecture.html">
    <div class="home-blog-meta">
      <time datetime="2026-10-29">2026-10-29</time>
      <span class="home-blog-tag">实战</span>
    </div>
    <div class="home-blog-body">
      <strong>读《pi 的设计艺术》：生产级 Coding Agent 运行时架构复盘</strong>
      <p>梳理无状态双层循环、JSONL 会话树、上下文压缩与约束型工具的工程取舍。</p>
    </div>
  </a>
  <a class="home-blog-row" href="./blog/practice/2026-07-30-read-source-code-rpc.html">
    <div class="home-blog-meta">
      <time datetime="2026-07-30">2026-07-30</time>
      <span class="home-blog-tag">实战</span>
    </div>
    <div class="home-blog-body">
      <strong>手写一个 RPC 框架再读源码的一次复盘</strong>
      <p>自己踩过服务注册、动态代理与序列化的坑，再回头看 Dubbo 与 gRPC 的架构取舍。</p>
    </div>
  </a>
  <a class="home-blog-row" href="./blog/essays/2026-07-30-learn-cs-connect.html">
    <div class="home-blog-meta">
      <time datetime="2026-07-30">2026-07-30</time>
      <span class="home-blog-tag is-essay">随笔</span>
    </div>
    <div class="home-blog-body">
      <strong>计算机基础怎么学才能融会贯通</strong>
      <p>不按课本孤立背诵，而是沿着程序运行的纵向链路把硬件、OS、语言与网络串起来。</p>
    </div>
  </a>
</div>

<div class="home-quick-links">
  <a href="/blog/">查看全部博客 →</a>
  <a href="/roadmap/">后端学习路线 →</a>
  <a href="/feeds/">前沿技术订阅动态 →</a>
</div>
