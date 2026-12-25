<template>
  <div class="hero-console">
    <div class="hero-console-chrome">
      <div class="hero-console-dots" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div
        class="hero-console-tabs"
        role="tablist"
        aria-label="核心原理解析示例"
      >
        <button
          v-for="(item, idx) in snippets"
          :key="item.label"
          type="button"
          role="tab"
          class="hero-console-tab"
          :class="{ 'is-active': activeIndex === idx }"
          :aria-selected="activeIndex === idx"
          @click="activeIndex = idx"
        >
          {{ item.label }}
        </button>
      </div>
      <span class="hero-console-lang">{{ current.lang }}</span>
    </div>

    <div class="hero-console-body" role="tabpanel">
      <div class="hero-console-comment">{{ current.comment }}</div>
      <ol class="hero-console-rows">
        <li
          v-for="(line, lineIdx) in current.lines"
          :key="lineIdx"
          class="hero-console-row"
        >
          <span class="hero-console-ln" aria-hidden="true">{{
            String(lineIdx + 1).padStart(2, "0")
          }}</span>
          <div class="hero-console-code">
            <span class="hero-console-expr">{{ line.left }}</span>
            <span class="hero-console-out">
              <span class="hero-console-arrow" aria-hidden="true">→</span>
              <span class="hero-console-badge">{{ line.right }}</span>
            </span>
          </div>
        </li>
      </ol>
    </div>

    <div class="hero-console-foot">
      <span class="hero-console-meta">{{ current.note }}</span>
      <a class="hero-console-link" :href="current.link">
        <span>查看完整拆解</span>
        <span class="hero-console-link-arrow" aria-hidden="true">→</span>
      </a>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { withBase } from "vuepress/client";

interface CodeLine {
  left: string;
  right: string;
}

interface Snippet {
  label: string;
  lang: string;
  comment: string;
  lines: CodeLine[];
  note: string;
  link: string;
}

const snippets: Snippet[] = [
  {
    label: "并发调优",
    lang: "JAVA",
    comment: "// ThreadPoolExecutor 四步任务提交流程",
    lines: [
      { left: "workers < corePoolSize", right: "新建核心线程" },
      { left: "workQueue.offer(task)", right: "入有界队列缓冲" },
      { left: "workers < maxPoolSize", right: "扩容非核心线程" },
      { left: "RejectedExecutionHandler", right: "CallerRuns 反压兜底" },
    ],
    note: "Java 并发 · 7 参数与队列选型",
    link: withBase("/java/concurrent/java-concurrency-thread-pool.html"),
  },
  {
    label: "MySQL MVCC",
    lang: "SQL",
    comment: "// InnoDB ReadView 可见性判定链路",
    lines: [
      { left: "trx_id == creator_trx_id", right: "本事务修改，可见" },
      { left: "trx_id < min_trx_id", right: "已提交历史，可见" },
      { left: "trx_id >= max_trx_id", right: "后续开启，不可见" },
      { left: "trx_id in m_ids", right: "沿 Undo 链回溯" },
    ],
    note: "MySQL · 事务隔离与幻读边界",
    link: withBase("/database/mysql/mysql-mvcc-read-view.html"),
  },
  {
    label: "AI Agent",
    lang: "AGENT",
    comment: "// 生产级 Agent 上下文预算分层",
    lines: [
      { left: "System + Tool Schema", right: "稳定前缀 · 命中 Cache" },
      { left: "Working Memory Ledger", right: "状态账本 · 抗长程漂移" },
      { left: "Session Compaction", right: "摘要折叠 · 保留证据链" },
      { left: "Retrieved Evidence", right: "按预算装配与拒答" },
    ],
    note: "AI 工程 · 上下文装配与压缩治理",
    link: withBase("/ai/ai-agent-context-engineering.html"),
  },
];

const activeIndex = ref(0);
const current = computed(() => snippets[activeIndex.value]);
</script>

<style scoped lang="scss">
.hero-console {
  position: relative;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  border: 1px solid rgba(148, 163, 184, 0.22);
  border-radius: 16px;
  overflow: hidden;
  background: linear-gradient(180deg, #111c33 0%, #0b1222 100%);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.08),
    0 4px 12px rgba(15, 23, 42, 0.14),
    0 24px 48px -14px rgba(15, 23, 42, 0.34);
  color: #e2e8f0;
}

.hero-console-chrome {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0 1rem;
  min-block-size: 44px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
  background: rgba(15, 23, 42, 0.72);
}

.hero-console-dots {
  display: inline-flex;
  align-items: center;
  gap: 0.38rem;
  flex-shrink: 0;

  span {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: rgba(148, 163, 184, 0.28);

    &:first-child {
      background: rgba(248, 113, 113, 0.62);
    }

    &:nth-child(2) {
      background: rgba(251, 191, 36, 0.62);
    }

    &:nth-child(3) {
      background: rgba(52, 211, 153, 0.62);
    }
  }
}

.hero-console-tabs {
  display: flex;
  align-items: center;
  gap: 0.2rem;
  min-width: 0;
  flex: 1 1 auto;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.hero-console-tab {
  position: relative;
  flex-shrink: 0;
  padding: 0.68rem 0.65rem;
  border: 0;
  background: transparent;
  color: #94a3b8;
  font-family: var(--vp-font);
  font-size: 0.78rem;
  font-weight: 500;
  cursor: pointer;
  transition: color 0.15s ease;

  &:hover {
    color: #e2e8f0;
  }

  &.is-active {
    color: #f8fafc;
    font-weight: 600;

    &::after {
      content: "";
      position: absolute;
      inset: auto 0.45rem 0;
      height: 2px;
      border-radius: 2px 2px 0 0;
      background: linear-gradient(90deg, #3b82f6, #22d3ee);
    }
  }
}

.hero-console-lang {
  flex-shrink: 0;
  padding: 0.14rem 0.48rem;
  border: 1px solid rgba(56, 189, 248, 0.24);
  border-radius: 6px;
  background: rgba(56, 189, 248, 0.1);
  color: #7dd3fc;
  font-family: var(--vp-font-mono);
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.06em;
}

.hero-console-body {
  padding: 1.15rem 1.2rem 1.25rem;
  font-family: var(--vp-font-mono);
}

.hero-console-comment {
  margin-bottom: 0.85rem;
  font-size: 0.74rem;
  color: #64748b;
  letter-spacing: 0.01em;
}

.hero-console-rows {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.62rem;
}

.hero-console-row {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  min-width: 0;
}

.hero-console-ln {
  flex-shrink: 0;
  width: 1.35rem;
  font-size: 0.72rem;
  color: #475569;
  user-select: none;
  font-variant-numeric: tabular-nums;
}

.hero-console-code {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.25rem 0.75rem;
  min-width: 0;
  flex: 1 1 auto;
}

.hero-console-expr {
  font-family: var(--vp-font-mono);
  font-size: 0.8rem;
  font-weight: 500;
  color: #f1f5f9 !important;
  background: transparent !important;
  border: 0 !important;
  padding: 0 !important;
  overflow-wrap: anywhere;
}

.hero-console-out {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  flex-shrink: 0;
}

.hero-console-arrow {
  font-size: 0.76rem;
  color: #38bdf8;
}

.hero-console-badge {
  display: inline-flex;
  align-items: center;
  padding: 0.12rem 0.5rem;
  border-radius: 6px;
  background: rgba(56, 189, 248, 0.12);
  border: 1px solid rgba(56, 189, 248, 0.22);
  color: #7dd3fc;
  font-family: var(--vp-font);
  font-size: 0.73rem;
  font-weight: 550;
  line-height: 1.4;
}

.hero-console-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.75rem 1.2rem;
  border-top: 1px solid rgba(148, 163, 184, 0.12);
  background: rgba(15, 23, 42, 0.58);
  font-size: 0.76rem;
}

.hero-console-meta {
  color: #94a3b8;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hero-console-link {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  flex-shrink: 0;
  color: #38bdf8 !important;
  font-weight: 600;
  text-decoration: none !important;
  transition: color 0.15s ease;

  &:hover {
    color: #7dd3fc !important;

    .hero-console-link-arrow {
      transform: translateX(2px);
    }
  }
}

.hero-console-link-arrow {
  transition: transform 0.15s ease;
}

@media (max-width: 560px) {
  .hero-console-dots,
  .hero-console-lang {
    display: none;
  }

  .hero-console-chrome {
    padding: 0 0.75rem;
  }

  .hero-console-body {
    padding: 0.95rem 0.95rem 1.05rem;
  }

  .hero-console-rows {
    gap: 0.72rem;
  }

  .hero-console-code {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.26rem;
  }

  .hero-console-expr {
    font-size: 0.76rem;
  }

  .hero-console-badge {
    font-size: 0.71rem;
  }

  .hero-console-foot {
    padding: 0.68rem 0.95rem;
    font-size: 0.73rem;
  }
}
</style>
