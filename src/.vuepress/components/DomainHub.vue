<template>
  <div class="domain-hub">
    <div v-if="lead || badge || stat" class="hub-lead-card">
      <div v-if="badge || stat" class="hub-lead-meta">
        <span v-if="badge" class="hub-lead-badge">{{ badge }}</span>
        <span v-if="stat" class="hub-lead-stat">{{ stat }}</span>
      </div>
      <p v-if="lead" class="hub-lead-text">{{ lead }}</p>
    </div>

    <section v-if="subdomains?.length" class="hub-block">
      <div class="hub-block-head">
        <h2>{{ subdomainTitle }}</h2>
        <span class="hub-block-count">{{ subdomains.length }} 个方向</span>
      </div>
      <div class="hub-sub-grid" :class="{ 'is-compact': compactSubdomains }">
        <a
          v-for="item in subdomains"
          :key="item.link"
          class="hub-sub-card"
          :href="resolve(item.link)"
        >
          <div class="hub-sub-top">
            <strong>{{ item.title }}</strong>
            <span v-if="item.tag" class="hub-sub-tag">{{ item.tag }}</span>
            <span class="hub-arrow" aria-hidden="true">→</span>
          </div>
          <p v-if="item.desc">{{ item.desc }}</p>
        </a>
      </div>
    </section>

    <section v-if="steps?.length" class="hub-block">
      <div class="hub-block-head">
        <h2>{{ stepsTitle }}</h2>
        <span class="hub-block-count">{{ steps.length }} 步路径</span>
      </div>
      <div class="hub-step-list">
        <a
          v-for="(step, idx) in steps"
          :key="step.link"
          class="hub-step-item"
          :href="resolve(step.link)"
        >
          <span class="hub-step-num">{{
            String(idx + 1).padStart(2, "0")
          }}</span>
          <div class="hub-step-body">
            <strong>{{ step.title }}</strong>
            <p v-if="step.desc">{{ step.desc }}</p>
          </div>
          <span class="hub-arrow" aria-hidden="true">→</span>
        </a>
      </div>
    </section>

    <section v-if="featured?.length" class="hub-block">
      <div class="hub-block-head">
        <h2>{{ featuredTitle }}</h2>
        <span class="hub-block-count">{{ featured.length }} 篇精选</span>
      </div>
      <div class="hub-article-grid">
        <a
          v-for="(art, idx) in featured"
          :key="art.link"
          class="hub-article-card"
          :href="resolve(art.link)"
        >
          <span class="hub-article-idx">{{
            String(idx + 1).padStart(2, "0")
          }}</span>
          <div class="hub-article-main">
            <span v-if="art.meta" class="hub-article-meta">{{ art.meta }}</span>
            <strong>{{ art.title }}</strong>
          </div>
          <span class="hub-arrow" aria-hidden="true">→</span>
        </a>
      </div>
    </section>

    <section v-for="group in groups" :key="group.title" class="hub-block">
      <div class="hub-block-head">
        <h2>{{ group.title }}</h2>
        <span v-if="group.subtitle" class="hub-block-count">{{
          group.subtitle
        }}</span>
      </div>
      <div class="hub-article-grid is-single-col">
        <a
          v-for="art in group.items"
          :key="art.link"
          class="hub-article-card"
          :href="resolve(art.link)"
        >
          <span v-if="art.date" class="hub-article-date">{{ art.date }}</span>
          <div class="hub-article-main">
            <strong>{{ art.title }}</strong>
            <p v-if="art.desc" class="hub-article-desc">{{ art.desc }}</p>
          </div>
          <span class="hub-arrow" aria-hidden="true">→</span>
        </a>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { withBase } from "vuepress/client";

export interface HubSubdomain {
  title: string;
  link: string;
  desc?: string;
  tag?: string;
}

export interface HubStep {
  title: string;
  link: string;
  desc?: string;
}

export interface HubArticle {
  title: string;
  link: string;
  meta?: string;
  date?: string;
  desc?: string;
}

export interface HubGroup {
  title: string;
  subtitle?: string;
  items: HubArticle[];
}

withDefaults(
  defineProps<{
    badge?: string;
    stat?: string;
    lead?: string;
    subdomainTitle?: string;
    compactSubdomains?: boolean;
    subdomains?: HubSubdomain[];
    stepsTitle?: string;
    steps?: HubStep[];
    featuredTitle?: string;
    featured?: HubArticle[];
    groups?: HubGroup[];
  }>(),
  {
    badge: "",
    stat: "",
    lead: "",
    subdomainTitle: "子域导览",
    compactSubdomains: false,
    subdomains: () => [],
    stepsTitle: "建议顺序",
    steps: () => [],
    featuredTitle: "核心重点文章",
    featured: () => [],
    groups: () => [],
  },
);

const resolve = (link: string) => {
  if (/^(?:https?:)?\/\//.test(link)) return link;
  return withBase(link);
};
</script>

<style scoped lang="scss">
.domain-hub {
  margin-top: 0.75rem;
}

.hub-lead-card {
  position: relative;
  padding: 1.15rem 1.35rem;
  margin-bottom: 1.85rem;
  border: 1px solid rgba(29, 91, 255, 0.16);
  border-radius: 14px;
  background: linear-gradient(
    135deg,
    rgba(29, 91, 255, 0.048) 0%,
    rgba(6, 182, 212, 0.03) 100%
  );
  overflow: hidden;

  &::before {
    content: "";
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    width: 3.5px;
    background: var(--brand-gradient);
  }
}

[data-theme="dark"] .hub-lead-card {
  border-color: rgba(56, 189, 248, 0.2);
  background: linear-gradient(
    135deg,
    rgba(37, 99, 235, 0.12) 0%,
    rgba(6, 182, 212, 0.06) 100%
  );
}

.hub-lead-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem;
  margin-bottom: 0.5rem;
}

.hub-lead-badge {
  font-family: var(--vp-font-mono);
  font-size: 0.7rem;
  font-weight: 650;
  letter-spacing: 0.07em;
  color: var(--vp-c-accent);
}

.hub-lead-stat {
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  border: 1px solid var(--vp-c-border);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-subtle);
  font-size: 0.72rem;
  font-weight: 550;
}

.hub-lead-text {
  margin: 0 !important;
  font-size: 0.935rem;
  line-height: 1.72;
  color: var(--vp-c-text-mute);
}

.hub-block {
  margin-top: 2rem;

  &:first-child {
    margin-top: 0;
  }
}

.hub-block-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.95rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--vp-c-divider);

  h2 {
    margin: 0 !important;
    padding: 0 !important;
    border: 0 !important;
    font-size: 1.15rem !important;
    font-weight: 700 !important;
    color: var(--vp-c-text);
  }
}

.hub-block-count {
  font-family: var(--vp-font-mono);
  font-size: 0.75rem;
  font-weight: 550;
  color: var(--vp-c-text-subtle);
}

.hub-sub-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem;

  &.is-compact {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.hub-sub-card {
  display: flex;
  flex-direction: column;
  gap: 0.42rem;
  padding: 1.05rem 1.15rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 13px;
  background: var(--vp-c-bg);
  box-shadow: var(--surface-shadow-xs);
  text-decoration: none !important;
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease;

  &:hover {
    transform: translateY(-2px);
    border-color: var(--brand-ring);
    box-shadow: var(--surface-shadow-sm);

    strong {
      color: var(--vp-c-accent);
    }

    .hub-arrow {
      color: var(--vp-c-accent);
      transform: translateX(3px);
      opacity: 1;
    }
  }

  p {
    margin: 0 !important;
    font-size: 0.84rem;
    line-height: 1.6;
    color: var(--vp-c-text-mute);
  }
}

[data-theme="dark"] .hub-sub-card {
  background: var(--vp-c-bg-soft);
}

.hub-sub-top {
  display: flex;
  align-items: center;
  gap: 0.5rem;

  strong {
    font-size: 0.96rem;
    font-weight: 680;
    color: var(--vp-c-text);
    transition: color 0.14s ease;
  }
}

.hub-sub-tag {
  padding: 0.08rem 0.46rem;
  border-radius: 999px;
  background: var(--vp-c-accent-soft);
  color: var(--vp-c-accent);
  font-size: 0.7rem;
  font-weight: 600;
}

.hub-arrow {
  margin-left: auto;
  flex-shrink: 0;
  font-size: 0.9rem;
  color: var(--vp-c-text-subtle);
  opacity: 0.5;
  transition:
    transform 0.15s ease,
    opacity 0.15s ease,
    color 0.15s ease;
}

// 路线步骤列表
.hub-step-list {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.hub-step-item {
  display: flex;
  align-items: center;
  gap: 0.95rem;
  padding: 0.9rem 1.1rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 12px;
  background: var(--vp-c-bg);
  box-shadow: var(--surface-shadow-xs);
  text-decoration: none !important;
  transition:
    border-color 0.15s ease,
    box-shadow 0.15s ease,
    transform 0.15s ease;

  &:hover {
    border-color: var(--brand-ring);
    box-shadow: var(--surface-shadow-sm);
    transform: translateY(-1px);

    strong {
      color: var(--vp-c-accent);
    }

    .hub-arrow {
      opacity: 1;
      color: var(--vp-c-accent);
      transform: translateX(3px);
    }
  }
}

[data-theme="dark"] .hub-step-item {
  background: var(--vp-c-bg-soft);
}

.hub-step-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  border-radius: 9px;
  background: var(--vp-c-accent-soft);
  color: var(--vp-c-accent);
  font-family: var(--vp-font-mono);
  font-size: 0.78rem;
  font-weight: 700;
}

.hub-step-body {
  min-width: 0;

  strong {
    display: block;
    font-size: 0.93rem;
    font-weight: 650;
    color: var(--vp-c-text);
    transition: color 0.14s ease;
  }

  p {
    margin: 0.18rem 0 0 !important;
    font-size: 0.82rem;
    line-height: 1.55;
    color: var(--vp-c-text-subtle);
  }
}

// 精选文章卡片网
.hub-article-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.7rem;

  &.is-single-col {
    grid-template-columns: minmax(0, 1fr);
  }
}

.hub-article-card {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.82rem 1rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 11px;
  background: var(--vp-c-bg);
  text-decoration: none !important;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease,
    box-shadow 0.15s ease;

  &:hover {
    border-color: var(--brand-ring);
    background: var(--vp-c-bg-soft);
    box-shadow: var(--surface-shadow-xs);

    strong {
      color: var(--vp-c-accent);
    }

    .hub-arrow {
      opacity: 1;
      color: var(--vp-c-accent);
      transform: translateX(3px);
    }
  }
}

[data-theme="dark"] .hub-article-card {
  background: var(--vp-c-bg-soft);

  &:hover {
    background: var(--vp-c-bg-alt);
  }
}

.hub-article-idx {
  flex-shrink: 0;
  font-family: var(--vp-font-mono);
  font-size: 0.73rem;
  font-weight: 650;
  color: var(--vp-c-accent);
  opacity: 0.8;
  font-variant-numeric: tabular-nums;
}

.hub-article-date {
  flex-shrink: 0;
  padding: 0.14rem 0.5rem;
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  font-family: var(--vp-font-mono);
  font-size: 0.73rem;
  font-weight: 550;
  color: var(--vp-c-text-subtle);
  font-variant-numeric: tabular-nums;
}

.hub-article-main {
  min-width: 0;

  strong {
    display: block;
    font-size: 0.89rem;
    font-weight: 600;
    line-height: 1.46;
    color: var(--vp-c-text);
    transition: color 0.14s ease;
  }
}

.hub-article-meta {
  display: inline-block;
  margin-bottom: 0.15rem;
  font-size: 0.7rem;
  font-weight: 600;
  color: var(--vp-c-accent);
}

.hub-article-desc {
  margin: 0.22rem 0 0 !important;
  font-size: 0.81rem;
  line-height: 1.55;
  color: var(--vp-c-text-subtle);
}

@media (max-width: 820px) {
  .hub-sub-grid,
  .hub-sub-grid.is-compact,
  .hub-article-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 719px) {
  .hub-lead-card {
    padding: 0.95rem 1.05rem;
    margin-bottom: 1.35rem;
  }

  .hub-sub-card {
    padding: 0.9rem 1rem;
  }

  .hub-article-card {
    padding: 0.78rem 0.9rem;
    align-items: flex-start;
  }

  .hub-article-date {
    margin-top: 0.1rem;
  }
}
</style>
