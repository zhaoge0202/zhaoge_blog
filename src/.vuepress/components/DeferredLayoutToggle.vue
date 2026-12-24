<template>
  <div
    v-if="shouldShow && !isHomePage"
    class="reading-dock"
    :class="{ 'is-immersive': isHidden }"
    role="toolbar"
    aria-label="阅读工具"
  >
    <button
      class="layout-toggle-btn"
      :class="{ 'is-hidden': isHidden }"
      type="button"
      :aria-pressed="isHidden"
      :aria-label="isHidden ? '退出专注阅读' : '专注阅读（隐藏侧栏与导航）'"
      :title="isHidden ? '退出专注阅读' : '专注阅读（隐藏侧栏与导航）'"
      @click="toggleLayout"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.85"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <rect width="18" height="18" x="3" y="3" rx="2" />
        <path d="M9 3v18" />
        <path v-if="!isHidden" d="m16 15-3-3 3-3" />
        <path v-else d="m14 9 3 3-3 3" />
      </svg>
    </button>
    <span class="reading-dock-sep" aria-hidden="true" />
    <FullscreenToggle />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { usePageData } from "vuepress/client";
import FullscreenToggle from "./FullscreenToggle.vue";

const STORAGE_KEY = "interview-layout-hidden";
const isHidden = ref(false);
const shouldShow = ref(false);
const pageData = usePageData();

const isHomePage = computed(
  () =>
    pageData.value.path === "/" || pageData.value.frontmatter?.home === true,
);

const applyState = (hidden: boolean) => {
  if (typeof document === "undefined") return;

  // 首页不进入隐藏导航态，避免回到首页时丢失顶部入口
  document.documentElement.classList.toggle(
    "layout-hidden",
    hidden && !isHomePage.value,
  );
};

const toggleLayout = () => {
  isHidden.value = !isHidden.value;
};

watch([isHidden, isHomePage], ([hidden]) => {
  applyState(hidden);
  if (typeof window !== "undefined") {
    window.localStorage?.setItem(STORAGE_KEY, String(hidden));
  }
});

onMounted(() => {
  const show = () => {
    shouldShow.value = true;
  };

  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(show, { timeout: 1200 });
  } else {
    window.setTimeout(show, 600);
  }

  if (window.localStorage?.getItem(STORAGE_KEY) === "true") {
    isHidden.value = true;
    applyState(true);
  }
});

onBeforeUnmount(() => {
  if (typeof document !== "undefined") {
    document.documentElement.classList.remove("layout-hidden");
  }
});
</script>

<style scoped lang="scss">
.reading-dock {
  position: fixed;
  right: 1.25rem;
  bottom: 1.25rem;
  z-index: 120;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border: 1px solid var(--vp-c-border);
  border-radius: 10px;
  background: var(--vp-c-bg-elv);
  box-shadow: 0 2px 10px var(--vp-c-shadow);
  opacity: 0.72;
  transition:
    opacity 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;

  &:hover,
  &:focus-within,
  &.is-immersive {
    opacity: 1;
    border-color: var(--vp-c-border-hard);
  }
}

.reading-dock-sep {
  width: 1px;
  height: 16px;
  background: var(--vp-c-divider);
}

.layout-toggle-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--vp-c-text-mute);
  cursor: pointer;
  transition:
    color 0.16s ease,
    background-color 0.16s ease;

  &:hover {
    background: var(--vp-c-control);
    color: var(--vp-c-text);
  }

  &:focus-visible {
    outline: 2px solid var(--vp-c-accent);
    outline-offset: -2px;
  }

  &.is-hidden {
    background: var(--vp-c-accent-soft);
    color: var(--vp-c-accent);
  }
}

@media (max-width: 1199px) {
  .reading-dock {
    display: none;
  }
}
</style>
