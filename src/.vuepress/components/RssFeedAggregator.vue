<template>
  <section class="rss-radar" aria-label="多源技术 RSS 聚合动态">
    <div class="rss-summary-bar">
      <div class="rss-metrics">
        <span class="rss-metric">
          <strong>{{ sources.length }}</strong>
          <span>个技术源</span>
        </span>
        <span class="rss-metric-sep" aria-hidden="true">·</span>
        <span class="rss-metric">
          <strong>{{ allItems.length }}</strong>
          <span>条精选动态</span>
        </span>
        <span class="rss-metric-sep is-sync-sep" aria-hidden="true">·</span>
        <span class="rss-metric is-sync-metric">
          <span>最近同步</span>
          <time :datetime="feedData.updatedAt">{{ formattedUpdatedAt }}</time>
        </span>
      </div>

      <button
        type="button"
        class="rss-drawer-toggle"
        :aria-expanded="showSources"
        @click="showSources = !showSources"
      >
        <span>{{ showSources ? "收起订阅源列表" : "查看订阅源与状态" }}</span>
        <span
          class="rss-chevron"
          :class="{ 'is-open': showSources }"
          aria-hidden="true"
          >▾</span
        >
      </button>
    </div>

    <div v-if="showSources" class="rss-sources-panel">
      <article
        v-for="source in sources"
        :key="source.id"
        class="rss-source-card"
        :class="{ 'is-selected': selectedSourceId === source.id }"
      >
        <header class="rss-source-head">
          <button
            type="button"
            class="rss-source-select"
            @click="toggleSourceFilter(source.id)"
          >
            <span
              class="rss-status-dot"
              :class="`is-${source.status}`"
              :title="statusText(source.status)"
            />
            <span class="rss-source-name">{{ source.name }}</span>
          </button>
          <span class="rss-source-badges">
            <span class="rss-pill-mini">{{ source.category }}</span>
            <span
              v-if="source.notify"
              class="rss-pill-mini is-radar"
              title="已开启 GitHub Issue 自动更新提醒"
            >
              自动提醒
            </span>
          </span>
        </header>

        <p class="rss-source-desc">{{ source.description }}</p>

        <footer class="rss-source-foot">
          <span class="rss-source-count">{{ source.itemCount }} 篇收录</span>
          <span class="rss-source-links">
            <a :href="source.siteUrl" target="_blank" rel="noopener noreferrer">
              源站 ↗
            </a>
            <a :href="source.feedUrl" target="_blank" rel="noopener noreferrer">
              RSS ↗
            </a>
          </span>
        </footer>
      </article>
    </div>

    <div class="rss-controls">
      <div class="rss-category-tabs" role="tablist" aria-label="按分类筛选">
        <button
          v-for="cat in categories"
          :key="cat.name"
          type="button"
          role="tab"
          class="rss-tab"
          :class="{ 'is-active': selectedCategory === cat.name }"
          :aria-selected="selectedCategory === cat.name"
          @click="selectCategory(cat.name)"
        >
          <span>{{ cat.name }}</span>
          <span class="rss-tab-count">{{ cat.count }}</span>
        </button>
      </div>

      <div class="rss-filter-row">
        <label class="rss-select-wrap">
          <span class="rss-sr-only">按订阅源筛选</span>
          <select v-model="selectedSourceId" class="rss-select">
            <option value="">
              全部订阅源（{{ availableSources.length }}）
            </option>
            <option
              v-for="source in availableSources"
              :key="source.id"
              :value="source.id"
            >
              {{ source.name }}（{{ source.itemCount }}）
            </option>
          </select>
        </label>

        <label class="rss-search-wrap">
          <span class="rss-sr-only">按关键词检索动态</span>
          <input
            v-model.trim="keyword"
            type="search"
            class="rss-search"
            placeholder="搜索标题、摘要或来源关键词..."
            autocomplete="off"
          />
          <button
            v-if="keyword"
            type="button"
            class="rss-clear-btn"
            aria-label="清空搜索词"
            @click="keyword = ''"
          >
            ×
          </button>
        </label>

        <button
          v-if="hasActiveFilters"
          type="button"
          class="rss-reset-btn"
          @click="resetFilters"
        >
          重置筛选
        </button>
      </div>
    </div>

    <p class="rss-result-hint" aria-live="polite">
      当前展示 <strong>{{ visibleItems.length }}</strong> /
      {{ filteredItems.length }} 条动态
      <template v-if="selectedSourceName">
        · 来源：<strong>{{ selectedSourceName }}</strong>
      </template>
    </p>

    <div v-if="visibleItems.length > 0" class="rss-grid">
      <article
        v-for="(item, index) in visibleItems"
        :key="item.id"
        class="rss-card"
        :class="{ 'is-deferred': index >= 8 }"
      >
        <header class="rss-card-meta">
          <button
            type="button"
            class="rss-card-source"
            :title="`仅看 ${item.sourceName}`"
            @click="toggleSourceFilter(item.sourceId)"
          >
            {{ item.sourceName }}
          </button>
          <span class="rss-card-cat">{{ item.category }}</span>
          <time
            v-if="item.publishedAt"
            class="rss-card-date"
            :datetime="item.publishedAt"
            :title="formatFullDate(item.publishedAt)"
          >
            {{ formatShortDate(item.publishedAt) }}
          </time>
        </header>

        <h3 class="rss-card-title">
          <a
            class="card-link no-external-link-icon"
            :href="item.link"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ item.title }}
          </a>
        </h3>

        <p v-if="item.summary" class="rss-card-summary">
          {{ item.summary }}
        </p>

        <footer class="rss-card-foot">
          <span class="rss-card-lang">
            {{ item.language === "zh" ? "中文" : "EN" }}
          </span>
          <span class="rss-card-read" aria-hidden="true">阅读原文 ↗</span>
        </footer>
      </article>
    </div>

    <div v-else class="rss-empty">
      <p>没有匹配当前筛选条件的动态。</p>
      <button type="button" class="rss-reset-btn" @click="resetFilters">
        查看全部动态
      </button>
    </div>

    <div v-if="remainingCount > 0" class="rss-more-wrap">
      <button type="button" class="rss-more-btn" @click="loadMore">
        加载更多（剩余 {{ remainingCount }} 条）
      </button>
    </div>

    <p class="rss-footnote">
      声明：本页由 GitHub Actions 定时抓取公开 RSS/Atom
      源自动刷新，仅展示标题、截断摘要与原文外链，不镜像全文；内容版权归各原作者与源站点所有。
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import rawFeedData from "../data/rss-feed-data.json";

interface RssSource {
  id: string;
  name: string;
  category: string;
  siteUrl: string;
  feedUrl: string;
  language: string;
  description: string;
  notify: boolean;
  status: "ok" | "stale" | "error";
  error?: string;
  itemCount: number;
  lastFetchedAt: string;
}

interface RssItem {
  id: string;
  sourceId: string;
  sourceName: string;
  category: string;
  language: string;
  title: string;
  link: string;
  publishedAt: string;
  summary: string;
}

interface RssFeedData {
  updatedAt: string;
  sources: RssSource[];
  items: RssItem[];
}

const PAGE_SIZE = 24;
const feedData = rawFeedData as RssFeedData;

const sources = computed(() => feedData.sources ?? []);
const allItems = computed(() => feedData.items ?? []);

const selectedCategory = ref("全部");
const selectedSourceId = ref("");
const keyword = ref("");
const showSources = ref(false);
const visibleCount = ref(PAGE_SIZE);

const categories = computed(() => {
  const counts = new Map<string, number>();
  for (const item of allItems.value) {
    counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
  }
  const ordered = [
    { name: "全部", count: allItems.value.length },
    ...[...counts.entries()].map(([name, count]) => ({ name, count })),
  ];
  return ordered;
});

const availableSources = computed(() => {
  if (selectedCategory.value === "全部") return sources.value;
  return sources.value.filter((s) => s.category === selectedCategory.value);
});

const selectedSourceName = computed(() => {
  if (!selectedSourceId.value) return "";
  return sources.value.find((s) => s.id === selectedSourceId.value)?.name ?? "";
});

const hasActiveFilters = computed(
  () =>
    selectedCategory.value !== "全部" ||
    selectedSourceId.value !== "" ||
    keyword.value !== "",
);

const filteredItems = computed(() => {
  const q = keyword.value.toLowerCase();

  return allItems.value.filter((item) => {
    if (
      selectedCategory.value !== "全部" &&
      item.category !== selectedCategory.value
    ) {
      return false;
    }
    if (selectedSourceId.value && item.sourceId !== selectedSourceId.value) {
      return false;
    }
    if (q) {
      const haystack =
        `${item.title} ${item.summary} ${item.sourceName} ${item.category}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
});

const visibleItems = computed(() =>
  filteredItems.value.slice(0, visibleCount.value),
);

const remainingCount = computed(() =>
  Math.max(0, filteredItems.value.length - visibleCount.value),
);

watch([selectedCategory, selectedSourceId, keyword], () => {
  visibleCount.value = PAGE_SIZE;
});

const selectCategory = (category: string) => {
  selectedCategory.value = category;
  if (
    selectedSourceId.value &&
    category !== "全部" &&
    !sources.value.some(
      (s) => s.id === selectedSourceId.value && s.category === category,
    )
  ) {
    selectedSourceId.value = "";
  }
};

const toggleSourceFilter = (sourceId: string) => {
  if (selectedSourceId.value === sourceId) {
    selectedSourceId.value = "";
    return;
  }
  selectedSourceId.value = sourceId;
  const source = sources.value.find((s) => s.id === sourceId);
  if (source && selectedCategory.value !== "全部") {
    selectedCategory.value = source.category;
  }
};

const resetFilters = () => {
  selectedCategory.value = "全部";
  selectedSourceId.value = "";
  keyword.value = "";
};

const loadMore = () => {
  visibleCount.value += PAGE_SIZE;
};

const statusText = (status: RssSource["status"]) => {
  if (status === "ok") return "同步正常";
  if (status === "stale") return "本次抓取异常，已保留上次快照";
  return "抓取失败";
};

const formatShortDate = (iso: string) => {
  if (!iso) return "";
  return iso.slice(0, 10);
};

const formatFullDate = (iso: string) => {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
};

const formattedUpdatedAt = computed(() =>
  formatFullDate(feedData.updatedAt || ""),
);
</script>

<style scoped lang="scss">
.rss-radar {
  margin-top: 1.25rem;
}

.rss-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

.rss-summary-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem 1rem;
  padding: 0.75rem 1rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 10px;
  background: var(--vp-c-bg-soft);
  font-size: 0.86rem;
  color: var(--vp-c-text-mute);
}

.rss-metrics {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;

  strong {
    color: var(--vp-c-text);
    font-weight: 600;
  }

  time {
    color: var(--vp-c-text);
    font-variant-numeric: tabular-nums;
  }
}

.rss-metric {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}

.rss-drawer-toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-block-size: 32px;
  padding: 0.32rem 0.75rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text);
  font-size: 0.82rem;
  font-weight: 500;
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    color 0.16s ease,
    background-color 0.16s ease;

  &:hover,
  &:focus-visible {
    border-color: var(--vp-c-accent);
    color: var(--vp-c-accent);
  }
}

.rss-chevron {
  display: inline-block;
  transition: transform 0.2s ease;

  &.is-open {
    transform: rotate(180deg);
  }
}

.rss-sources-panel {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
  gap: 0.85rem;
  margin-top: 0.9rem;
}

.rss-source-card {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  padding: 0.85rem 0.95rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 10px;
  background: var(--vp-c-bg);
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease;

  &.is-selected {
    border-color: var(--vp-c-accent);
    box-shadow: 0 0 0 2px var(--vp-c-accent-soft);
  }
}

.rss-source-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.rss-source-select {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--vp-c-text);
  font-weight: 600;
  font-size: 0.92rem;
  cursor: pointer;
  text-align: left;

  &:hover {
    color: var(--vp-c-accent);
  }
}

.rss-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;

  &.is-ok {
    background: #16a34a;
  }

  &.is-stale {
    background: #d97706;
  }

  &.is-error {
    background: #dc2626;
  }
}

.rss-source-badges {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}

.rss-pill-mini {
  padding: 0.12rem 0.45rem;
  border-radius: 999px;
  background: var(--home-accent-soft);
  color: var(--vp-c-accent);
  font-size: 0.72rem;
  line-height: 1.4;

  &.is-radar {
    background: rgba(22, 163, 74, 0.12);
    color: #15803d;
  }
}

.rss-source-desc {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.55;
  color: var(--home-muted);
}

.rss-source-foot {
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.78rem;
  color: var(--home-muted);
}

.rss-source-links {
  display: inline-flex;
  gap: 0.65rem;

  a {
    color: var(--vp-c-accent);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
}

.rss-controls {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  margin-top: 1.25rem;
}

.rss-category-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.rss-tab {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.38rem;
  min-block-size: 34px;
  padding: 0.36rem 0.78rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-mute);
  font-size: 0.84rem;
  font-weight: 500;
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    background-color 0.16s ease,
    color 0.16s ease;

  &:hover {
    border-color: var(--vp-c-border-hard);
    color: var(--vp-c-text);
  }

  &.is-active {
    background: var(--vp-c-accent-bg);
    border-color: var(--vp-c-accent-bg);
    color: #fff;

    .rss-tab-count {
      background: rgba(255, 255, 255, 0.22);
      color: #fff;
    }
  }
}

.rss-tab-count {
  padding: 0.05rem 0.38rem;
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-mute);
  font-size: 0.74rem;
  font-variant-numeric: tabular-nums;
}

.rss-filter-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
}

.rss-select,
.rss-search {
  min-block-size: 2.35rem;
  padding: 0 0.8rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text);
  font-size: 0.875rem;
  transition: border-color 0.16s ease;

  &:focus {
    outline: none;
    border-color: var(--vp-c-accent);
  }
}

.rss-select-wrap {
  min-width: 190px;
}

.rss-select {
  width: 100%;
  cursor: pointer;
}

.rss-search-wrap {
  position: relative;
  flex: 1 1 240px;
  min-width: 200px;
}

.rss-search {
  width: 100%;
  box-sizing: border-box;
  padding-inline-end: 2rem;
}

.rss-clear-btn {
  position: absolute;
  right: 0.4rem;
  top: 50%;
  transform: translateY(-50%);
  width: 1.5rem;
  height: 1.5rem;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--home-muted);
  font-size: 1rem;
  cursor: pointer;

  &:hover {
    color: var(--vp-c-text);
  }
}

.rss-reset-btn {
  height: 2.35rem;
  padding: 0 0.9rem;
  border: 1px solid var(--home-border);
  border-radius: 10px;
  background: transparent;
  color: var(--vp-c-accent);
  font-size: 0.85rem;
  cursor: pointer;

  &:hover {
    background: var(--home-accent-soft);
  }
}

.rss-result-hint {
  margin: 0.9rem 0 0.75rem;
  font-size: 0.85rem;
  color: var(--home-muted);

  strong {
    color: var(--vp-c-text);
  }
}

.rss-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 310px), 1fr));
  gap: 1rem;
}

.rss-card {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  padding: 1rem 1.1rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 10px;
  background: var(--vp-c-bg);
  transition:
    border-color 0.16s ease,
    background-color 0.16s ease,
    box-shadow 0.16s ease;

  &.is-deferred {
    content-visibility: auto;
    contain-intrinsic-size: auto none auto 176px;
  }

  &:has(a.card-link) {
    position: relative;

    button,
    a:not(.card-link) {
      position: relative;
      z-index: 1;
    }
  }

  a.card-link {
    color: var(--vp-c-text);
    text-decoration: none;

    &::after {
      content: "";
      position: absolute;
      inset: 0;
      width: auto;
      height: auto;
      margin: 0;
      background: none;
      -webkit-mask-image: none;
      mask-image: none;
    }

    &:focus-visible {
      outline: none;
    }
  }

  &:has(a.card-link:hover) {
    border-color: var(--vp-c-accent);
    background: var(--vp-c-bg-soft);
    box-shadow: 0 4px 14px var(--vp-c-shadow);

    .rss-card-title a.card-link {
      color: var(--vp-c-accent);
    }
  }

  &:has(a.card-link:focus-visible) {
    outline: 2px solid var(--vp-c-accent);
    outline-offset: 2px;
  }
}

.rss-card-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.78rem;
}

.rss-card-source {
  padding: 0.14rem 0.5rem;
  border: 1px solid transparent;
  border-radius: 6px;
  background: var(--vp-c-accent-soft);
  color: var(--vp-c-accent);
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    border-color: var(--vp-c-accent);
  }
}

.rss-card-cat {
  color: var(--home-muted);
}

.rss-card-date {
  margin-left: auto;
  color: var(--home-muted);
  font-variant-numeric: tabular-nums;
}

.rss-card-title {
  margin: 0.1rem 0 0;
  font-size: 1.02rem;
  line-height: 1.48;
  font-weight: 650;
}

.rss-card-summary {
  margin: 0;
  font-size: 0.87rem;
  line-height: 1.65;
  color: var(--home-muted);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.rss-card-foot {
  margin-top: auto;
  padding-top: 0.35rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.78rem;
  color: var(--home-muted);
}

.rss-card-lang {
  padding: 0.08rem 0.42rem;
  border-radius: 6px;
  border: 1px solid var(--vp-c-border);
  font-size: 0.72rem;
}

.rss-card-read {
  color: var(--vp-c-accent);
  font-weight: 500;
}

.rss-empty {
  padding: 2.5rem 1rem;
  text-align: center;
  border: 1px dashed var(--vp-c-border);
  border-radius: 14px;
  color: var(--home-muted);
}

.rss-more-wrap {
  margin-top: 1.4rem;
  text-align: center;
}

.rss-more-btn {
  min-block-size: 38px;
  padding: 0.52rem 1.35rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text);
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    color 0.16s ease,
    background-color 0.16s ease;

  &:hover {
    border-color: var(--vp-c-accent);
    color: var(--vp-c-accent);
    background: var(--vp-c-bg-soft);
  }
}

.rss-footnote {
  margin-top: 1.8rem;
  padding-top: 1rem;
  border-top: 1px solid var(--vp-c-divider);
  font-size: 0.82rem;
  line-height: 1.65;
  color: var(--vp-c-text-mute);
}

[data-theme="dark"] {
  .rss-summary-bar,
  .rss-source-card,
  .rss-card,
  .rss-tab,
  .rss-select,
  .rss-search,
  .rss-drawer-toggle,
  .rss-more-btn {
    background: var(--vp-c-bg-soft);
  }

  .rss-card:has(a.card-link:hover) {
    background: var(--vp-c-bg-alt);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.32);
  }

  .rss-pill-mini.is-radar {
    background: rgba(34, 197, 94, 0.16);
    color: #86efac;
  }
}

@media (max-width: 719px) {
  .rss-radar {
    margin-top: 0.85rem;
  }

  .rss-summary-bar {
    padding: 0.6rem 0.75rem;
    gap: 0.45rem 0.75rem;
    font-size: 0.8rem;
  }

  .rss-metric-sep.is-sync-sep {
    display: none;
  }

  .rss-metric.is-sync-metric {
    flex-basis: 100%;
  }

  .rss-drawer-toggle {
    padding: 0.25rem 0.6rem;
    font-size: 0.78rem;
  }

  .rss-controls {
    gap: 0.6rem;
    margin-top: 0.85rem;
  }

  .rss-category-tabs {
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
    padding-bottom: 2px;
    -webkit-overflow-scrolling: touch;

    &::-webkit-scrollbar {
      display: none;
    }
  }

  .rss-filter-row {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.5rem;
  }

  .rss-select-wrap,
  .rss-search-wrap {
    min-width: 0;
    width: 100%;
  }

  .rss-result-hint {
    margin: 0.65rem 0 0.55rem;
    font-size: 0.8rem;
  }

  .rss-card {
    padding: 0.85rem 0.9rem;
  }
}
</style>
