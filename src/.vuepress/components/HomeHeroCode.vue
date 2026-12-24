<template>
  <div class="mint-code-card">
    <div class="mint-code-tabs" role="tablist" aria-label="核心原理解析示例">
      <button
        v-for="(item, idx) in snippets"
        :key="item.label"
        type="button"
        role="tab"
        class="mint-code-tab"
        :class="{ 'is-active': activeIndex === idx }"
        :aria-selected="activeIndex === idx"
        @click="activeIndex = idx"
      >
        {{ item.label }}
      </button>
    </div>
    <div class="mint-code-body" role="tabpanel">
      <div class="mint-code-comment">{{ current.comment }}</div>
      <div
        v-for="(line, lineIdx) in current.lines"
        :key="lineIdx"
        class="mint-code-line"
      >
        <span class="mint-code-key">{{ line.left }}</span>
        <span class="mint-code-arrow" aria-hidden="true">→</span>
        <span class="mint-code-val">{{ line.right }}</span>
      </div>
    </div>
    <div class="mint-code-foot">
      <span>{{ current.note }}</span>
      <a class="mint-code-link" :href="current.link">查看完整拆解 →</a>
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
  comment: string;
  lines: CodeLine[];
  note: string;
  link: string;
}

const snippets: Snippet[] = [
  {
    label: "并发调优",
    comment: "# ThreadPoolExecutor 四步判定路径",
    lines: [
      { left: "1. workers < corePoolSize", right: "新建核心线程" },
      { left: "2. workQueue.offer(task)", right: "入有界队列缓冲" },
      { left: "3. workers < maxPoolSize", right: "扩容非核心线程" },
      { left: "4. RejectedExecutionHandler", right: "CallerRuns 反压兜底" },
    ],
    note: "Java 并发 · 7 参数与队列选型",
    link: withBase("/java/concurrent/java-concurrency-thread-pool.html"),
  },
  {
    label: "MySQL MVCC",
    comment: "# InnoDB ReadView 可见性规则",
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
    comment: "# 生产级 Agent 上下文预算分层",
    lines: [
      { left: "[System + Tool Schema]", right: "稳定前缀 · 命中 Cache" },
      { left: "[Working Memory]", right: "状态账本 · 抗长程漂移" },
      { left: "[Session Compaction]", right: "摘要折叠 · 保留证据链" },
      { left: "[Retrieved Evidence]", right: "按预算装配与拒答" },
    ],
    note: "AI 工程 · 上下文装配与压缩治理",
    link: withBase("/ai/ai-agent-context-engineering.html"),
  },
];

const activeIndex = ref(0);
const current = computed(() => snippets[activeIndex.value]);
</script>

<style scoped lang="scss">
.mint-code-card {
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  overflow: hidden;
  background: var(--code-c-bg);
}

.mint-code-tabs {
  display: flex;
  gap: 1.15rem;
  padding: 0 1rem;
  min-block-size: 38px;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.mint-code-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  padding: 0.55rem 0;
  border: 0;
  background: transparent;
  color: var(--vp-c-text-subtle);
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
  transition: color 0.15s ease;

  &:hover {
    color: var(--vp-c-text);
  }

  &.is-active {
    color: var(--vp-c-text);
    font-weight: 600;

    &::after {
      content: "";
      position: absolute;
      inset: auto 0 0;
      height: 2px;
      background: var(--vp-c-accent);
    }
  }
}

.mint-code-body {
  padding: 1rem 1.15rem;
  font-family: var(--vp-font-mono);
  font-size: 0.78rem;
  line-height: 1.85;
  overflow-x: auto;
}

.mint-code-comment {
  color: var(--vp-c-text-subtle);
  margin-bottom: 0.2rem;
}

.mint-code-line {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  white-space: nowrap;
}

.mint-code-key {
  color: var(--vp-c-text);
  min-width: 15.5rem;
}

.mint-code-arrow {
  color: var(--vp-c-text-subtle);
}

.mint-code-val {
  color: var(--vp-c-accent);
  font-weight: 600;
}

.mint-code-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.6rem 1.15rem;
  border-top: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  font-size: 0.76rem;
  color: var(--vp-c-text-subtle);
}

.mint-code-link {
  color: var(--vp-c-text);
  font-weight: 600;
  text-decoration: none !important;
  white-space: nowrap;

  &:hover {
    color: var(--vp-c-accent);
  }
}

@media (max-width: 719px) {
  .mint-code-body {
    padding: 0.85rem 0.95rem;
    font-size: 0.74rem;
  }

  .mint-code-key {
    min-width: 12.2rem;
  }

  .mint-code-foot {
    padding: 0.55rem 0.95rem;
  }
}
</style>
