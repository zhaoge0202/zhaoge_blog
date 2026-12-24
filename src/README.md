---
home: true
title: "后端进阶知识库"
shortTitle: "拾级"
description: "拾级 —— 面向 Java 后端与 AI 工程的进阶知识库，按知识域讲透高频原理、工程取舍与真实排障，并保留独立博客记录实战与复盘。"
heroText: ""
tagline: ""
---

<script setup>
import HomeHeroCode from "./.vuepress/components/HomeHeroCode.vue";
</script>

<section class="mint-hero">
  <div class="mint-hero-copy">
    <h1 id="main-title">拾级 · 后端与 AI 知识库</h1>
    <p>
      像工程手册一样组织 Java、数据库、系统设计与 AI 工程知识——不背零散八股，直接给源码链路、版本边界与生产级取舍。
    </p>
    <div class="mint-cta-row">
      <a class="mint-btn-primary" href="/interview-preparation/">开始复习</a>
      <a class="mint-btn-secondary" href="/interview-preparation/interview-prep-four-week-plan.html">查看 4 周冲刺路线 →</a>
    </div>
  </div>
  <div class="mint-hero-visual">
    <HomeHeroCode />
  </div>
</section>

<section class="mint-section" aria-labelledby="sec-core">
  <div class="mint-section-label">
    <h2 id="sec-core">核心主线</h2>
    <p>三大高频支柱领域，覆盖后端核心面试与线上排障</p>
  </div>
  <div class="mint-visual-grid">
    <a class="mint-visual-card" href="/java/">
      <div class="mint-visual-thumb">
        <div class="mint-mini-diagram">
          <div class="mint-mini-row"><span>JMM · AQS · 线程池</span><span class="mint-mini-pill">并发</span></div>
          <div class="mint-mini-row"><span>G1 · ZGC · OOM 排障</span><span class="mint-mini-pill">JVM</span></div>
          <div class="mint-mini-row"><span>HashMap · Netty · JDK21</span><span class="mint-mini-count">72 篇</span></div>
        </div>
      </div>
      <h3>Java 核心体系 <span class="mint-arrow" aria-hidden="true">→</span></h3>
      <p>从语言设计、集合源码、锁演进到 JVM 调优与虚拟线程取舍。</p>
    </a>
    <a class="mint-visual-card" href="/database/">
      <div class="mint-visual-thumb">
        <div class="mint-mini-diagram">
          <div class="mint-mini-row"><span>B+Tree · MVCC · 间隙锁</span><span class="mint-mini-pill">MySQL</span></div>
          <div class="mint-mini-row"><span>缓存一致性 · Cluster</span><span class="mint-mini-pill">Redis</span></div>
          <div class="mint-mini-row"><span>SQL · ES · MongoDB</span><span class="mint-mini-count">106 篇</span></div>
        </div>
      </div>
      <h3>数据库与存储 <span class="mint-arrow" aria-hidden="true">→</span></h3>
      <p>打通事务隔离、慢查询诊断、分布式缓存与多存储引擎选型。</p>
    </a>
    <a class="mint-visual-card" href="/ai/">
      <div class="mint-visual-thumb">
        <div class="mint-mini-diagram">
          <div class="mint-mini-row"><span>RAG 召回 · 重排 · 证据表</span><span class="mint-mini-pill">RAG</span></div>
          <div class="mint-mini-row"><span>Runtime · Context · MCP</span><span class="mint-mini-pill">Agent</span></div>
          <div class="mint-mini-row"><span>Spring AI · 评测发布门禁</span><span class="mint-mini-count">106 篇</span></div>
        </div>
      </div>
      <h3>AI 应用与 Agent 工程 <span class="mint-arrow" aria-hidden="true">→</span></h3>
      <p>把大模型接进 Java 生产系统：网关协议、上下文预算与安全隔离。</p>
    </a>

  </div>
</section>

<section class="mint-section" aria-labelledby="sec-more">
  <div class="mint-section-label">
    <h2 id="sec-more">更多专题</h2>
    <p>架构能力、基础底座与日常效率工具</p>
  </div>
  <div class="mint-compact-grid">
    <a class="mint-compact-tile" href="/system-design/">
      <strong>系统设计</strong>
      <span>分布式 · 高性能 · 高可用 · 123 篇</span>
    </a>
    <a class="mint-compact-tile" href="/cs-basics/">
      <strong>计算机基础</strong>
      <span>OS · 网络协议 · 算法 · 49 篇</span>
    </a>
    <a class="mint-compact-tile" href="/tools/">
      <strong>工具与交付</strong>
      <span>Docker · Git · Maven · 24 篇</span>
    </a>
    <a class="mint-compact-tile" href="/feeds/">
      <strong>订阅动态雷达</strong>
      <span>13 个前沿技术源每日聚合</span>
    </a>
  </div>
</section>

<section class="mint-section is-last" aria-labelledby="sec-editorial">
  <div class="mint-section-label">
    <h2 id="sec-editorial">精选与博客</h2>
    <p>高频深挖长文与近期实战复盘</p>
  </div>
  <div class="mint-editorial-grid">
    <div class="mint-editorial-col">
      <a class="mint-ed-item" href="./java/concurrent/java-concurrency-thread-pool.html">
        <span class="mint-ed-kicker">并发 · 必会</span>
        <strong>线程池 7 个参数怎么理解？执行流程是怎样的？</strong>
        <p>核心线程、有界队列、拒绝策略与线上监控指标</p>
      </a>
      <a class="mint-ed-item" href="./database/mysql/mysql-mvcc-read-view.html">
        <span class="mint-ed-kicker">MySQL · 原理深入</span>
        <strong>MVCC 和 ReadView 是怎么工作的？</strong>
        <p>事务隔离级别、Undo 版本链与幻读边界</p>
      </a>
      <a class="mint-ed-item" href="./high-availability/high-availability-rate-limiting.html">
        <span class="mint-ed-kicker">高可用 · 架构</span>
        <strong>限流算法怎么选：固定窗口、滑动窗口、漏桶、令牌桶？</strong>
        <p>突发流量保护对象与分布式 Redis 实现成本</p>
      </a>
      <a class="mint-ed-item" href="./ai/ai-agent-context-engineering.html">
        <span class="mint-ed-kicker">AI 工程 · 实战</span>
        <strong>Agent 上下文怎么装配，历史太长时怎么压缩？</strong>
        <p>Token 预算核算、证据装配与会话压缩恢复</p>
      </a>
    </div>
    <div class="mint-editorial-col">
      <a class="mint-ed-item" href="./blog/practice/2026-11-11-ai-gateway-agent-context-interview.html">
        <span class="mint-ed-kicker">2026-11-11 · 实战复盘</span>
        <strong>大厂 AI 后端面经复盘：网关协议转换与上下文治理</strong>
        <p>Canonical IR 协议编译、SSE 状态机与 10 万行 Excel 检索</p>
      </a>
      <a class="mint-ed-item" href="./blog/practice/2026-10-29-pi-agent-runtime-architecture.html">
        <span class="mint-ed-kicker">2026-10-29 · 架构精读</span>
        <strong>读《pi 的设计艺术》：Coding Agent 运行时架构复盘</strong>
        <p>无状态双层循环、JSONL 会话树与工具约束取舍</p>
      </a>
      <a class="mint-ed-item" href="./blog/practice/2026-07-30-read-source-code-rpc.html">
        <span class="mint-ed-kicker">2026-07-30 · 源码实践</span>
        <strong>手写一个 RPC 框架再读源码的一次复盘</strong>
        <p>服务注册、动态代理与序列化踩坑后的 Dubbo / gRPC 视角</p>
      </a>
      <a class="mint-ed-item" href="/blog/">
        <span class="mint-ed-kicker">独立博客 · 全部归档</span>
        <strong>进入博客查看更多实战记录与随笔 →</strong>
        <p>按时间线沉淀真实排障、源码复盘与个人技术判断</p>
      </a>
    </div>

  </div>
</section>
