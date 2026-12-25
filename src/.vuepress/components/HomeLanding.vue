<template>
  <div class="shiji-home">
    <!-- Hero 区：Stripe 微点阵 + 品牌蓝青冷光雾 + 非对称双栏 -->
    <section class="shiji-hero" aria-labelledby="main-title">
      <div class="shiji-hero-backdrop" aria-hidden="true" />
      <div class="shiji-container shiji-hero-grid">
        <div class="shiji-hero-copy">
          <div class="shiji-eyebrow">
            <span class="shiji-eyebrow-dot" aria-hidden="true" />
            <span>面向 Java 后端与 AI 工程的进阶手册</span>
          </div>

          <h1 id="main-title" class="shiji-hero-title">
            拾级 · <span class="shiji-title-accent">后端与 AI 知识库</span>
          </h1>

          <p class="shiji-hero-desc">
            不背零散八股，按知识域系统梳理源码链路、版本边界、线上排障与生产级架构取舍——从高并发
            JVM、MySQL 内核到 RAG 与 Agent 工程落地。
          </p>

          <div class="shiji-cta-group">
            <a
              class="shiji-btn-primary"
              :href="resolve('/interview-preparation/')"
            >
              <span>开始系统复习</span>
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </a>

            <a
              class="shiji-btn-secondary"
              :href="
                resolve(
                  '/interview-preparation/interview-prep-four-week-plan.html',
                )
              "
            >
              4 周冲刺路线
            </a>

            <button
              type="button"
              class="shiji-search-trigger"
              @click="openSiteSearch"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.1"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <span>快速检索 550+ 篇</span>
              <kbd>⌘K</kbd>
            </button>
          </div>

          <div class="shiji-quick-topics" aria-label="高频直达入口">
            <span class="shiji-quick-label">高频直达</span>
            <a
              v-for="item in quickLinks"
              :key="item.href"
              class="shiji-quick-chip"
              :href="resolve(item.href)"
            >
              {{ item.label }}
            </a>
          </div>
        </div>

        <div class="shiji-hero-visual">
          <HomeHeroCode />
        </div>
      </div>
    </section>

    <!-- 核心知识域：6 张 Bento 产品级矢量图标卡片 -->
    <section class="shiji-section" aria-labelledby="sec-domains">
      <div class="shiji-container">
        <div class="shiji-section-head">
          <div>
            <span class="shiji-section-kicker">KNOWLEDGE DOMAINS</span>
            <h2 id="sec-domains">按工程域构建完整知识地图</h2>
          </div>
          <p class="shiji-section-sub">
            六大核心板块按生产调用链串联，每篇笔记交叉校验源码与官方文档。
          </p>
        </div>

        <div class="shiji-domain-grid">
          <article
            v-for="domain in domains"
            :key="domain.id"
            class="shiji-domain-card"
            :class="`tone-${domain.tone}`"
          >
            <div class="shiji-domain-top">
              <div class="shiji-domain-icon" aria-hidden="true">
                <!-- Java 并发与核心 -->
                <svg
                  v-if="domain.id === 'java'"
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M12 3 4 7.5 12 12l8-4.5L12 3Z" />
                  <path d="M4 12l8 4.5 8-4.5" />
                  <path d="M4 16.5 12 21l8-4.5" />
                </svg>
                <!-- 数据库与存储 -->
                <svg
                  v-else-if="domain.id === 'database'"
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <ellipse cx="12" cy="5.5" rx="8" ry="3" />
                  <path d="M4 5.5v6.5c0 1.66 3.58 3 8 3s8-1.34 8-3V5.5" />
                  <path d="M4 12v6.5c0 1.66 3.58 3 8 3s8-1.34 8-3V12" />
                </svg>
                <!-- AI 与 Agent -->
                <svg
                  v-else-if="domain.id === 'ai'"
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <circle cx="12" cy="12" r="3" />
                  <circle cx="5" cy="6" r="2" />
                  <circle cx="19" cy="6" r="2" />
                  <circle cx="5" cy="18" r="2" />
                  <circle cx="19" cy="18" r="2" />
                  <path d="M6.6 7.3 9.7 10" />
                  <path d="M17.4 7.3 14.3 10" />
                  <path d="M6.6 16.7 9.7 14" />
                  <path d="M17.4 16.7 14.3 14" />
                </svg>
                <!-- 系统设计 -->
                <svg
                  v-else-if="domain.id === 'system'"
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <rect x="3" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="14" width="7" height="7" rx="1.5" />
                  <rect x="3" y="14" width="7" height="7" rx="1.5" />
                  <path d="M10 6.5h4" />
                  <path d="M17.5 10v4" />
                  <path d="M10 17.5h4" />
                </svg>
                <!-- 计算机基础 -->
                <svg
                  v-else-if="domain.id === 'cs'"
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <rect x="6" y="6" width="12" height="12" rx="2" />
                  <rect x="9.5" y="9.5" width="5" height="5" rx="0.8" />
                  <path
                    d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"
                  />
                </svg>
                <!-- 工具与交付 -->
                <svg
                  v-else
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <rect x="3" y="4" width="18" height="16" rx="2.5" />
                  <path d="m7.5 10 3 2.5-3 2.5" />
                  <path d="M13 15h3.5" />
                </svg>
              </div>
              <span class="shiji-domain-count">{{ domain.count }}</span>
            </div>

            <h3 class="shiji-domain-title">
              <a class="shiji-card-link" :href="resolve(domain.href)">
                <span>{{ domain.title }}</span>
                <span class="shiji-card-arrow" aria-hidden="true">→</span>
              </a>
            </h3>

            <p class="shiji-domain-desc">{{ domain.desc }}</p>

            <div class="shiji-domain-subs">
              <a
                v-for="sub in domain.subs"
                :key="sub.href"
                class="shiji-sub-chip"
                :href="resolve(sub.href)"
              >
                {{ sub.label }}
              </a>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- 双联特色横幅：面试路径 + 订阅雷达 -->
    <section class="shiji-section is-tight" aria-label="核心辅助入口">
      <div class="shiji-container shiji-feature-banners">
        <a
          class="shiji-banner-card is-prep"
          :href="resolve('/interview-preparation/')"
        >
          <div class="shiji-banner-copy">
            <span class="shiji-banner-badge">INTERVIEW PLAYBOOK</span>
            <h3>面试冲刺路线与项目 STAR 表达</h3>
            <p>
              4 周复习节奏、高频 3~4
              层追问树、简历与自我介绍打磨，以及临场兜底策略。
            </p>
          </div>
          <span class="shiji-banner-action" aria-hidden="true">进入备考 →</span>
        </a>

        <a class="shiji-banner-card is-radar" :href="resolve('/feeds/')">
          <div class="shiji-banner-copy">
            <span class="shiji-banner-badge is-live">
              <span class="shiji-live-dot" aria-hidden="true" />
              DAILY RSS RADAR
            </span>
            <h3>前沿技术订阅雷达 · 13 个一手工程源</h3>
            <p>
              自动追踪 Cloudflare、Spring、Inside.java、Lil'Log 与 Simon
              Willison 最新深度文章，增量归档不漏重要演进。
            </p>
          </div>
          <span class="shiji-banner-action" aria-hidden="true">查看动态 →</span>
        </a>
      </div>
    </section>

    <!-- 精选深挖 + 独立博客 -->
    <section class="shiji-section is-last" aria-labelledby="sec-reading">
      <div class="shiji-container">
        <div class="shiji-section-head">
          <div>
            <span class="shiji-section-kicker">CURATED &amp; FIELD NOTES</span>
            <h2 id="sec-reading">高频原理深挖与近期实战复盘</h2>
          </div>
          <a class="shiji-head-more" :href="resolve('/blog/')">
            浏览全部博客归档 →
          </a>
        </div>

        <div class="shiji-editorial-cols">
          <div class="shiji-ed-panel">
            <div class="shiji-ed-panel-head">
              <h3>核心原理深挖</h3>
              <span>高面试频次 · 原理与源码</span>
            </div>
            <div class="shiji-ed-list">
              <a
                v-for="post in deepDives"
                :key="post.href"
                class="shiji-ed-row"
                :href="resolve(post.href)"
              >
                <div class="shiji-ed-main">
                  <span class="shiji-ed-kicker">{{ post.kicker }}</span>
                  <strong>{{ post.title }}</strong>
                  <p>{{ post.desc }}</p>
                </div>
                <span class="shiji-ed-arrow" aria-hidden="true">→</span>
              </a>
            </div>
          </div>

          <div class="shiji-ed-panel">
            <div class="shiji-ed-panel-head">
              <h3>独立博客 · 实战与判断</h3>
              <span>按时间线记录一线排障与架构复盘</span>
            </div>
            <div class="shiji-ed-list">
              <a
                v-for="post in blogPosts"
                :key="post.href"
                class="shiji-ed-row"
                :href="resolve(post.href)"
              >
                <div class="shiji-ed-main">
                  <span class="shiji-ed-kicker">{{ post.kicker }}</span>
                  <strong>{{ post.title }}</strong>
                  <p>{{ post.desc }}</p>
                </div>
                <span class="shiji-ed-arrow" aria-hidden="true">→</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { withBase } from "vuepress/client";
import HomeHeroCode from "./HomeHeroCode.vue";

const resolve = (path: string) => withBase(path);

const openSiteSearch = () => {
  if (typeof document === "undefined") return;
  const trigger =
    document.querySelector<HTMLButtonElement>(".slimsearch-button");
  if (trigger) {
    trigger.click();
    return;
  }
  window.dispatchEvent(
    new KeyboardEvent("keydown", { key: "k", metaKey: true, ctrlKey: true }),
  );
};

const quickLinks = [
  {
    label: "线程池 7 参数",
    href: "/java/concurrent/java-concurrency-thread-pool.html",
  },
  { label: "MySQL MVCC", href: "/database/mysql/mysql-mvcc-read-view.html" },
  {
    label: "Redis 一致性",
    href: "/database/redis/redis-cache-consistency.html",
  },
  { label: "Agent 上下文", href: "/ai/ai-agent-context-engineering.html" },
  { label: "MCP 协议", href: "/ai/ai-mcp-architecture.html" },
];

const domains = [
  {
    id: "java",
    tone: "cobalt",
    title: "Java 核心体系",
    href: "/java/",
    count: "72 篇",
    desc: "从语言设计、集合源码、JMM 与锁机制，一路打通到 JVM 调优、OOM 排障与虚拟线程取舍。",
    subs: [
      { label: "并发编程", href: "/java/concurrent/" },
      { label: "JVM 调优", href: "/java/jvm/" },
      { label: "集合源码", href: "/java/collection/" },
      { label: "IO / Netty", href: "/java/io/" },
    ],
  },
  {
    id: "database",
    tone: "cyan",
    title: "数据库与存储",
    href: "/database/",
    count: "106 篇",
    desc: "深入 B+Tree、事务隔离与间隙锁，贯通 Redis 缓存治理、ES 检索与数仓建模实践。",
    subs: [
      { label: "MySQL", href: "/database/mysql/" },
      { label: "Redis", href: "/database/redis/" },
      { label: "Elasticsearch", href: "/database/elasticsearch/" },
      { label: "SQL 调优", href: "/database/sql/" },
    ],
  },
  {
    id: "ai",
    tone: "indigo",
    title: "AI 应用与 Agent 工程",
    href: "/ai/",
    count: "106 篇",
    desc: "面向 Java 生产环境的模型接入方案：RAG 证据链路、Agent 运行时、MCP 授权与评测门禁。",
    subs: [
      { label: "AI 应用开发", href: "/ai/" },
      { label: "AI 编程", href: "/ai-coding/" },
      { label: "Skills 工作流", href: "/ai-skills/" },
    ],
  },
  {
    id: "system",
    tone: "sky",
    title: "系统设计与分布式",
    href: "/system-design/",
    count: "123 篇",
    desc: "覆盖分布式一致性、消息队列选型、限流熔断高可用、Spring 架构与典型大厂场景设计。",
    subs: [
      { label: "分布式", href: "/distributed-system/" },
      { label: "高性能", href: "/high-performance/" },
      { label: "高可用", href: "/high-availability/" },
      { label: "工程交付", href: "/engineering/" },
    ],
  },
  {
    id: "cs",
    tone: "slate",
    title: "计算机基础",
    href: "/cs-basics/",
    count: "49 篇",
    desc: "聚焦后端排查和面试真正用得上的网络协议、操作系统内存调度、数据结构与经典算法。",
    subs: [
      { label: "网络协议", href: "/cs-basics/network/" },
      { label: "操作系统", href: "/cs-basics/operating-system/" },
      { label: "算法与结构", href: "/cs-basics/algorithms/" },
    ],
  },
  {
    id: "tools",
    tone: "teal",
    title: "工具与交付体系",
    href: "/tools/",
    count: "24 篇",
    desc: "梳理日常研发与线上运维的关键工具链路，覆盖容器化、网关代理与构建发布实践。",
    subs: [
      { label: "Docker", href: "/tools/docker/" },
      { label: "Kubernetes", href: "/tools/kubernetes/" },
      { label: "Nginx / Linux", href: "/tools/nginx/" },
      { label: "Git / Maven", href: "/tools/git/" },
    ],
  },
];

const deepDives = [
  {
    kicker: "Java 并发 · 必会",
    title: "线程池 7 个参数怎么理解？执行流程是怎样的？",
    desc: "核心线程预热、有界队列选型、拒绝策略与线上动态监控指标。",
    href: "/java/concurrent/java-concurrency-thread-pool.html",
  },
  {
    kicker: "MySQL · 原理深入",
    title: "MVCC 和 ReadView 是怎么工作的？",
    desc: "事务隔离级别、Undo 版本链回溯逻辑与可重复读下的幻读边界。",
    href: "/database/mysql/mysql-mvcc-read-view.html",
  },
  {
    kicker: "高可用 · 架构设计",
    title: "限流算法怎么选：固定窗口、滑动窗口、漏桶、令牌桶？",
    desc: "不同突发流量保护目标与分布式 Redis + Lua 落地成本对比。",
    href: "/high-availability/high-availability-rate-limiting.html",
  },
  {
    kicker: "AI 工程 · 生产实战",
    title: "Agent 上下文怎么装配，历史太长时怎么压缩？",
    desc: "Token 预算核算、稳定前缀缓存、证据装配与会话摘要恢复。",
    href: "/ai/ai-agent-context-engineering.html",
  },
];

const blogPosts = [
  {
    kicker: "2026-11-11 · 实战复盘",
    title: "大厂 AI 后端面经复盘：网关协议转换与上下文治理",
    desc: "Canonical IR 协议编译、SSE 状态机与 10 万行 Excel 检索场景拆解。",
    href: "/blog/practice/2026-11-11-ai-gateway-agent-context-interview.html",
  },
  {
    kicker: "2026-10-29 · 架构精读",
    title: "读《pi 的设计艺术》：Coding Agent 运行时架构复盘",
    desc: "无状态双层循环、JSONL 会话树与工具执行约束的工程取舍。",
    href: "/blog/practice/2026-10-29-pi-agent-runtime-architecture.html",
  },
  {
    kicker: "2026-07-30 · 源码实践",
    title: "手写一个 RPC 框架再读源码的一次复盘",
    desc: "从服务注册、动态代理与序列化踩坑回看 Dubbo / gRPC 设计。",
    href: "/blog/practice/2026-07-30-read-source-code-rpc.html",
  },
  {
    kicker: "2026-06-18 · 工程落地",
    title: "把本地 Markdown 媒体同步接到 R2 的一次实战",
    desc: "静态站图床迁移、内容哈希去重与零手动维护的自动化链路。",
    href: "/blog/practice/2026-06-18-r2-media-sync-tutorial.html",
  },
];
</script>

<style scoped lang="scss">
.shiji-home {
  width: 100%;
  overflow-x: clip;
}

.shiji-container {
  max-width: var(--home-page-width, 1200px);
  margin-inline: auto;
  padding-inline: 2rem;
  box-sizing: border-box;
}

// ============================================================================
// Hero 区：Stripe 微点阵 + Logo 同源蓝青冷光雾
// ============================================================================

.shiji-hero {
  position: relative;
  isolation: isolate;
  padding: 4rem 0 4.25rem;
  border-bottom: 1px solid var(--vp-c-divider);
  overflow: hidden;
}

.shiji-hero-backdrop {
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background-image:
    radial-gradient(
      ellipse 56% 62% at 84% 12%,
      rgba(17, 85, 255, 0.11) 0%,
      rgba(6, 182, 212, 0.06) 45%,
      transparent 76%
    ),
    radial-gradient(
      ellipse 42% 48% at 14% 0%,
      rgba(0, 140, 255, 0.06) 0%,
      transparent 72%
    ),
    radial-gradient(rgba(15, 23, 42, 0.11) 1px, transparent 1px);
  background-size:
    100% 100%,
    100% 100%,
    24px 24px;
  -webkit-mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.95) 0%,
    rgba(0, 0, 0, 0.55) 68%,
    transparent 100%
  );
  mask-image: linear-gradient(
    to bottom,
    rgba(0, 0, 0, 0.95) 0%,
    rgba(0, 0, 0, 0.55) 68%,
    transparent 100%
  );
}

[data-theme="dark"] .shiji-hero-backdrop {
  background-image:
    radial-gradient(
      ellipse 56% 62% at 84% 12%,
      rgba(37, 99, 235, 0.22) 0%,
      rgba(34, 211, 238, 0.09) 46%,
      transparent 76%
    ),
    radial-gradient(
      ellipse 42% 48% at 14% 0%,
      rgba(56, 189, 248, 0.11) 0%,
      transparent 72%
    ),
    radial-gradient(rgba(148, 163, 184, 0.14) 1px, transparent 1px);
}

.shiji-hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.06fr) minmax(0, 0.94fr);
  gap: 3.25rem;
  align-items: center;
}

.shiji-hero-copy,
.shiji-hero-visual {
  min-width: 0;
}

.shiji-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.48rem;
  padding: 0.28rem 0.78rem;
  margin-bottom: 1.2rem;
  border: 1px solid rgba(29, 91, 255, 0.2);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.85);
  box-shadow: var(--surface-shadow-xs);
  color: var(--vp-c-accent);
  font-size: 0.78rem;
  font-weight: 600;
}

[data-theme="dark"] .shiji-eyebrow {
  background: rgba(17, 24, 39, 0.82);
  border-color: rgba(56, 189, 248, 0.26);
}

.shiji-eyebrow-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--brand-gradient);
  box-shadow: 0 0 0 3px rgba(29, 91, 255, 0.16);
}

.shiji-hero-title {
  margin: 0 0 1.05rem;
  font-size: clamp(2.15rem, 1.4rem + 2.3vw, 3.2rem);
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.038em;
  color: var(--vp-c-text);
}

.shiji-title-accent {
  background: var(--brand-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.shiji-hero-desc {
  margin: 0 0 1.75rem;
  max-width: 33rem;
  font-size: 1rem;
  line-height: 1.76;
  color: var(--vp-c-text-mute);
}

.shiji-cta-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.7rem;
  margin-bottom: 1.55rem;
}

.shiji-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  min-block-size: 42px;
  padding: 0 1.25rem;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 10px;
  background: linear-gradient(180deg, #2563ff 0%, #1155ff 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.24),
    var(--brand-shadow);
  color: #ffffff !important;
  font-size: 0.9rem;
  font-weight: 600;
  text-decoration: none !important;
  transition:
    transform 0.16s ease,
    box-shadow 0.16s ease,
    filter 0.16s ease;

  &:hover {
    transform: translateY(-1px);
    filter: brightness(1.05);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.28),
      0 4px 12px rgba(17, 85, 255, 0.34),
      0 12px 26px -6px rgba(17, 85, 255, 0.42);
  }

  &:active {
    transform: translateY(0);
  }
}

.shiji-btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-block-size: 42px;
  padding: 0 1.1rem;
  border: 1px solid var(--vp-c-border-hard);
  border-radius: 10px;
  background: var(--vp-c-bg);
  box-shadow: var(--surface-shadow-xs);
  color: var(--vp-c-text) !important;
  font-size: 0.89rem;
  font-weight: 600;
  text-decoration: none !important;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease,
    transform 0.15s ease;

  &:hover {
    border-color: var(--brand-ring);
    background: var(--vp-c-bg-soft);
    transform: translateY(-1px);
  }
}

.shiji-search-trigger {
  display: inline-flex;
  align-items: center;
  gap: 0.48rem;
  min-block-size: 42px;
  padding: 0 0.85rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 10px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-subtle);
  font-family: var(--vp-font);
  font-size: 0.84rem;
  font-weight: 500;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    color 0.15s ease,
    background-color 0.15s ease;

  kbd {
    padding: 0.12rem 0.38rem;
    border: 1px solid var(--vp-c-border);
    border-radius: 5px;
    background: var(--vp-c-bg);
    font-size: 0.7rem;
    color: var(--vp-c-text-subtle);
  }

  &:hover {
    border-color: var(--brand-ring);
    background: var(--vp-c-bg);
    color: var(--vp-c-text);
  }
}

.shiji-quick-topics {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.42rem;
}

.shiji-quick-label {
  margin-inline-end: 0.25rem;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--vp-c-text-subtle);
}

.shiji-quick-chip {
  display: inline-flex;
  align-items: center;
  padding: 0.2rem 0.6rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 999px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-mute) !important;
  font-size: 0.76rem;
  font-weight: 500;
  text-decoration: none !important;
  transition:
    border-color 0.14s ease,
    color 0.14s ease,
    background-color 0.14s ease;

  &:hover {
    border-color: var(--brand-ring);
    background: var(--vp-c-accent-soft);
    color: var(--vp-c-accent) !important;
  }
}

// ============================================================================
// 通用分节标题
// ============================================================================

.shiji-section {
  padding: 3.75rem 0;
  border-bottom: 1px solid var(--vp-c-divider);

  &.is-tight {
    padding: 2.5rem 0;
    background: var(--vp-c-bg-soft);
  }

  &.is-last {
    border-bottom: 0;
    padding-bottom: 4.5rem;
  }
}

.shiji-section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1.85rem;

  h2 {
    margin: 0.28rem 0 0 !important;
    padding: 0 !important;
    border: 0 !important;
    font-size: clamp(1.38rem, 1.15rem + 0.75vw, 1.72rem) !important;
    font-weight: 750 !important;
    line-height: 1.28;
    color: var(--vp-c-text);
  }
}

.shiji-section-kicker {
  display: inline-block;
  font-family: var(--vp-font-mono);
  font-size: 0.71rem;
  font-weight: 650;
  letter-spacing: 0.08em;
  color: var(--vp-c-accent);
}

.shiji-section-sub {
  margin: 0;
  max-width: 28rem;
  font-size: 0.885rem;
  line-height: 1.6;
  color: var(--vp-c-text-subtle);
}

.shiji-head-more {
  display: inline-flex;
  align-items: center;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--vp-c-accent) !important;
  text-decoration: none !important;

  &:hover {
    color: var(--vp-c-accent-hover) !important;
  }
}

// ============================================================================
// 6 大核心知识域 Bento 产品级卡片
// ============================================================================

.shiji-domain-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.2rem;
}

.shiji-domain-card {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 1.45rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 16px;
  background: var(--vp-c-bg);
  box-shadow: var(--surface-shadow-sm);
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;

  &:has(.shiji-card-link:hover) {
    transform: translateY(-2px);
    border-color: var(--brand-ring);
    box-shadow: var(--surface-shadow-md);

    .shiji-domain-title a {
      color: var(--vp-c-accent);
    }

    .shiji-card-arrow {
      transform: translateX(3px);
      opacity: 1;
    }
  }
}

[data-theme="dark"] .shiji-domain-card {
  background: linear-gradient(
    180deg,
    rgba(26, 35, 53, 0.72) 0%,
    rgba(17, 24, 39, 0.92) 100%
  );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.05),
    var(--surface-shadow-sm);
}

.shiji-domain-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.05rem;
}

.shiji-domain-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  border: 1px solid rgba(29, 91, 255, 0.16);
  background: linear-gradient(
    145deg,
    rgba(29, 91, 255, 0.1) 0%,
    rgba(6, 182, 212, 0.08) 100%
  );
  color: var(--vp-c-accent);
}

.tone-cyan .shiji-domain-icon {
  border-color: rgba(6, 182, 212, 0.22);
  background: linear-gradient(
    145deg,
    rgba(6, 182, 212, 0.12) 0%,
    rgba(29, 91, 255, 0.06) 100%
  );
  color: #0284c7;
}

.tone-indigo .shiji-domain-icon {
  border-color: rgba(79, 70, 229, 0.2);
  background: linear-gradient(
    145deg,
    rgba(79, 70, 229, 0.11) 0%,
    rgba(29, 91, 255, 0.07) 100%
  );
  color: #4338ca;
}

.tone-sky .shiji-domain-icon {
  border-color: rgba(14, 165, 233, 0.22);
  background: linear-gradient(
    145deg,
    rgba(14, 165, 233, 0.12) 0%,
    rgba(37, 99, 235, 0.07) 100%
  );
  color: #0369a1;
}

.tone-slate .shiji-domain-icon {
  border-color: rgba(51, 65, 85, 0.16);
  background: linear-gradient(
    145deg,
    rgba(100, 116, 139, 0.12) 0%,
    rgba(15, 23, 42, 0.04) 100%
  );
  color: #334155;
}

.tone-teal .shiji-domain-icon {
  border-color: rgba(13, 148, 136, 0.22);
  background: linear-gradient(
    145deg,
    rgba(13, 148, 136, 0.12) 0%,
    rgba(6, 182, 212, 0.07) 100%
  );
  color: #0f766e;
}

[data-theme="dark"] {
  .tone-cyan .shiji-domain-icon {
    color: #38bdf8;
  }

  .tone-indigo .shiji-domain-icon {
    color: #818cf8;
  }

  .tone-sky .shiji-domain-icon {
    color: #7dd3fc;
  }

  .tone-slate .shiji-domain-icon {
    color: #cbd5e1;
  }

  .tone-teal .shiji-domain-icon {
    color: #2dd4bf;
  }
}

.shiji-domain-count {
  padding: 0.18rem 0.56rem;
  border-radius: 999px;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-subtle);
  font-family: var(--vp-font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.shiji-domain-title {
  margin: 0 0 0.45rem !important;
  font-size: 1.06rem !important;
  font-weight: 700 !important;
  line-height: 1.35;

  a {
    display: inline-flex;
    align-items: center;
    gap: 0.38rem;
    color: var(--vp-c-text) !important;
    text-decoration: none !important;
    transition: color 0.15s ease;

    &::after {
      content: "";
      position: absolute;
      inset: 0;
    }
  }
}

.shiji-card-arrow {
  font-size: 0.95em;
  opacity: 0.55;
  transition:
    transform 0.16s ease,
    opacity 0.16s ease;
}

.shiji-domain-desc {
  margin: 0 0 1.15rem;
  font-size: 0.855rem;
  line-height: 1.65;
  color: var(--vp-c-text-mute);
}

.shiji-domain-subs {
  margin-top: auto;
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.shiji-sub-chip {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  padding: 0.22rem 0.58rem;
  border-radius: 7px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-mute) !important;
  font-size: 0.74rem;
  font-weight: 500;
  text-decoration: none !important;
  transition:
    border-color 0.14s ease,
    background-color 0.14s ease,
    color 0.14s ease;

  &:hover {
    border-color: var(--brand-ring);
    background: var(--vp-c-accent-soft);
    color: var(--vp-c-accent) !important;
  }
}

// ============================================================================
// 双联行动横幅
// ============================================================================

.shiji-feature-banners {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.2rem;
}

.shiji-banner-card {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.25rem;
  padding: 1.55rem 1.65rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 16px;
  background: var(--vp-c-bg);
  box-shadow: var(--surface-shadow-sm);
  text-decoration: none !important;
  overflow: hidden;
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;

  &.is-prep {
    background: linear-gradient(
      135deg,
      rgba(29, 91, 255, 0.05) 0%,
      var(--vp-c-bg) 56%
    );
  }

  &.is-radar {
    background: linear-gradient(
      135deg,
      rgba(6, 182, 212, 0.06) 0%,
      var(--vp-c-bg) 56%
    );
  }

  &:hover {
    transform: translateY(-2px);
    border-color: var(--brand-ring);
    box-shadow: var(--surface-shadow-md);

    .shiji-banner-action {
      color: var(--vp-c-accent-hover);
      transform: translateX(3px);
    }
  }
}

[data-theme="dark"] .shiji-banner-card {
  &.is-prep {
    background: linear-gradient(
      135deg,
      rgba(37, 99, 235, 0.16) 0%,
      #111827 60%
    );
  }

  &.is-radar {
    background: linear-gradient(
      135deg,
      rgba(6, 182, 212, 0.15) 0%,
      #111827 60%
    );
  }
}

.shiji-banner-copy {
  min-width: 0;

  h3 {
    margin: 0.45rem 0 0.4rem !important;
    font-size: 1.06rem !important;
    font-weight: 700 !important;
    color: var(--vp-c-text);
  }

  p {
    margin: 0;
    font-size: 0.85rem;
    line-height: 1.62;
    color: var(--vp-c-text-mute);
  }
}

.shiji-banner-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.38rem;
  font-family: var(--vp-font-mono);
  font-size: 0.69rem;
  font-weight: 650;
  letter-spacing: 0.06em;
  color: var(--vp-c-accent);
}

.shiji-live-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #10b981;
  box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2);
}

.shiji-banner-action {
  flex-shrink: 0;
  font-size: 0.84rem;
  font-weight: 650;
  color: var(--vp-c-accent);
  white-space: nowrap;
  transition:
    transform 0.16s ease,
    color 0.15s ease;
}

// ============================================================================
// 精选深挖 + 独立博客双栏面板
// ============================================================================

.shiji-editorial-cols {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.4rem;
}

.shiji-ed-panel {
  border: 1px solid var(--vp-c-border);
  border-radius: 16px;
  background: var(--vp-c-bg);
  box-shadow: var(--surface-shadow-xs);
  overflow: hidden;
}

[data-theme="dark"] .shiji-ed-panel {
  background: var(--vp-c-bg-soft);
}

.shiji-ed-panel-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 1rem 1.35rem;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);

  h3 {
    margin: 0 !important;
    font-size: 0.94rem !important;
    font-weight: 700 !important;
    color: var(--vp-c-text);
  }

  span {
    font-size: 0.75rem;
    color: var(--vp-c-text-subtle);
  }
}

[data-theme="dark"] .shiji-ed-panel-head {
  background: rgba(15, 23, 42, 0.55);
}

.shiji-ed-list {
  display: flex;
  flex-direction: column;
}

.shiji-ed-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.05rem 1.35rem;
  border-bottom: 1px solid var(--vp-c-divider);
  text-decoration: none !important;
  transition: background-color 0.14s ease;

  &:last-child {
    border-bottom: 0;
  }

  &:hover {
    background: var(--vp-c-bg-soft);

    strong {
      color: var(--vp-c-accent);
    }

    .shiji-ed-arrow {
      opacity: 1;
      color: var(--vp-c-accent);
      transform: translateX(3px);
    }
  }
}

[data-theme="dark"] .shiji-ed-row:hover {
  background: rgba(255, 255, 255, 0.03);
}

.shiji-ed-main {
  min-width: 0;

  strong {
    display: block;
    margin-bottom: 0.24rem;
    font-size: 0.93rem;
    font-weight: 650;
    line-height: 1.45;
    color: var(--vp-c-text);
    transition: color 0.14s ease;
  }

  p {
    margin: 0;
    font-size: 0.815rem;
    line-height: 1.55;
    color: var(--vp-c-text-subtle);
  }
}

.shiji-ed-kicker {
  display: inline-block;
  margin-bottom: 0.25rem;
  font-family: var(--vp-font-mono);
  font-size: 0.71rem;
  font-weight: 600;
  color: var(--vp-c-accent);
  font-variant-numeric: tabular-nums;
}

.shiji-ed-arrow {
  flex-shrink: 0;
  font-size: 0.92rem;
  color: var(--vp-c-text-subtle);
  opacity: 0.45;
  transition:
    transform 0.15s ease,
    opacity 0.15s ease,
    color 0.15s ease;
}

// ============================================================================
// 响应式适配
// ============================================================================

@media (max-width: 1080px) {
  .shiji-hero-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 2.25rem;
  }

  .shiji-domain-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 860px) {
  .shiji-feature-banners,
  .shiji-editorial-cols {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 719px) {
  .shiji-container {
    padding-inline: 1rem;
  }

  .shiji-hero {
    padding: 2rem 0 2.5rem;
  }

  .shiji-eyebrow {
    margin-bottom: 0.85rem;
    font-size: 0.74rem;
  }

  .shiji-hero-title {
    font-size: 1.88rem;
    margin-bottom: 0.8rem;
  }

  .shiji-hero-desc {
    font-size: 0.92rem;
    margin-bottom: 1.3rem;
  }

  .shiji-cta-group {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.55rem;
    margin-bottom: 1.05rem;
  }

  .shiji-btn-primary,
  .shiji-btn-secondary {
    width: 100%;
    min-width: 0;
    min-block-size: 40px;
    padding: 0 0.75rem;
    font-size: 0.85rem;
    box-sizing: border-box;
  }

  .shiji-search-trigger {
    grid-column: 1 / -1;
    width: 100%;
    justify-content: center;
    min-block-size: 38px;
  }

  .shiji-section {
    padding: 2.35rem 0;

    &.is-tight {
      padding: 1.75rem 0;
    }

    &.is-last {
      padding-bottom: 3rem;
    }
  }

  .shiji-section-head {
    margin-bottom: 1.25rem;
  }

  .shiji-domain-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 0.9rem;
  }

  .shiji-domain-card {
    padding: 1.2rem;
  }

  .shiji-banner-card {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.85rem;
    padding: 1.25rem;
  }

  .shiji-ed-panel-head {
    flex-direction: column;
    gap: 0.2rem;
    padding: 0.9rem 1.05rem;
  }

  .shiji-ed-row {
    padding: 0.9rem 1.05rem;
  }
}
</style>
