<template>
  <div class="fullscreen-toggle-inline">
    <button
      class="reading-dock-btn"
      :class="{ 'is-active': isFullscreen }"
      type="button"
      :aria-pressed="isFullscreen"
      :aria-label="title"
      :title="title"
      @click="toggle"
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
        <path
          v-if="!isFullscreen"
          d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"
        />
        <path
          v-else
          d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"
        />
      </svg>
    </button>
    <p v-if="hint" class="fullscreen-toggle-hint" role="status">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  webkitEnterFullscreen?: () => void;
};

type FullscreenDocument = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

const isFullscreen = ref(false);
const hint = ref("");
const supported = ref(true);
let hintTimer: number | undefined;

const title = computed(() => (isFullscreen.value ? "退出全屏" : "全屏阅读"));

const doc = (): FullscreenDocument => document as unknown as FullscreenDocument;

const fullscreenElement = (): Element | null => {
  const d = doc();

  return d.fullscreenElement ?? d.webkitFullscreenElement ?? null;
};

const detectSupport = () => {
  const d = doc();
  const element = d.documentElement as FullscreenElement;

  supported.value = Boolean(
    d.fullscreenEnabled ||
    d.webkitFullscreenEnabled ||
    element.requestFullscreen ||
    element.webkitRequestFullscreen,
  );
};

const sync = () => {
  isFullscreen.value = Boolean(fullscreenElement());
};

const showHint = (text: string) => {
  hint.value = text;
  window.clearTimeout(hintTimer);
  hintTimer = window.setTimeout(() => {
    hint.value = "";
  }, 3200);
};

const enter = async () => {
  const element = document.documentElement as FullscreenElement;

  if (element.requestFullscreen) {
    await element.requestFullscreen({ navigationUI: "hide" });

    return;
  }

  element.webkitRequestFullscreen?.();
};

const exit = async () => {
  const d = doc();

  if (d.exitFullscreen) {
    await d.exitFullscreen();

    return;
  }

  await d.webkitExitFullscreen?.();
};

const toggle = async () => {
  try {
    if (fullscreenElement()) {
      await exit();
    } else {
      await enter();
    }
  } catch {
    showHint(
      supported.value
        ? "浏览器拒绝了全屏请求，请按 F11（macOS：⌃⌘F）手动全屏"
        : "当前环境不允许页面全屏，请在新标签页打开，或按 F11（macOS：⌃⌘F）",
    );
  } finally {
    sync();
  }
};

onMounted(() => {
  detectSupport();
  sync();
  document.addEventListener("fullscreenchange", sync);
  document.addEventListener("webkitfullscreenchange", sync);
});

onBeforeUnmount(() => {
  window.clearTimeout(hintTimer);
  document.removeEventListener("fullscreenchange", sync);
  document.removeEventListener("webkitfullscreenchange", sync);
});
</script>

<style scoped lang="scss">
.fullscreen-toggle-inline {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.reading-dock-btn {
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

  &.is-active {
    background: var(--vp-c-accent-soft);
    color: var(--vp-c-accent);
  }
}

.fullscreen-toggle-hint {
  position: absolute;
  right: 0;
  bottom: calc(100% + 0.5rem);
  width: max-content;
  max-width: 16rem;
  margin: 0;
  padding: 0.45rem 0.65rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 8px;
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text-mute);
  box-shadow: 0 4px 14px var(--vp-c-shadow);
  font-size: 0.75rem;
  line-height: 1.45;
  text-align: left;
}
</style>
