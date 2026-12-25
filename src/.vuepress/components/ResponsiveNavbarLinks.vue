<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { AutoLink, useRoute } from "vuepress/client";
import navbar from "../navbar.js";

interface NavLinkItem {
  text: string;
  link: string;
  ariaLabel?: string;
  activeMatch?: string | RegExp;
  exact?: boolean;
  rel?: string;
  target?: string;
}

interface NavGroupItem {
  text: string;
  ariaLabel?: string;
  link?: string;
  children: NavLinkItem[];
}

type RawNavItem = NavLinkItem | NavGroupItem;

interface DesktopNavItem {
  key: string;
  text: string;
  ariaLabel?: string;
  link?: string;
  children?: NavLinkItem[];
  dividerBefore?: boolean;
}

const MOBILE_BREAKPOINT = 719;
const EXPAND_GROUP_TEXT = "更多";
// 预留少量水平安全余量，避免路由激活加粗或亚像素取整引发边界抖动
const SAFETY_MARGIN_PX = 12;

const isGroupItem = (item: RawNavItem): item is NavGroupItem =>
  "children" in item && Array.isArray(item.children);

// Web 桌面端把「更多」下的栏目全部展开到一级导航；手机端抽屉由 theme-hope 的 NavScreenLinks 渲染，仍保持折叠
const desktopItems: DesktopNavItem[] = [];
(navbar as RawNavItem[]).forEach((item, index) => {
  if (isGroupItem(item) && item.text === EXPAND_GROUP_TEXT) {
    item.children.forEach((child, childIndex) => {
      desktopItems.push({
        key: `more-${childIndex}-${child.text}`,
        text: child.text,
        ariaLabel: child.ariaLabel,
        link: child.link,
        dividerBefore: childIndex === 0 && desktopItems.length > 0,
      });
    });
    return;
  }

  if (isGroupItem(item)) {
    desktopItems.push({
      key: `group-${index}-${item.text}`,
      text: item.text,
      ariaLabel: item.ariaLabel,
      link: item.link,
      children: item.children,
    });
    return;
  }

  desktopItems.push({
    key: `link-${index}-${item.text}`,
    text: item.text,
    ariaLabel: item.ariaLabel,
    link: item.link,
  });
});

const route = useRoute();

const navRef = ref<HTMLElement | null>(null);
const measureTrackRef = ref<HTMLElement | null>(null);
const measureItemRefs = ref<HTMLElement[]>([]);
const measureDividerRef = ref<HTMLElement | null>(null);
const measureMoreRef = ref<HTMLElement | null>(null);

// 默认全展开，确保 SSR 与大屏 Web 首帧即完整展示、无水合差异
const visibleCount = ref<number>(desktopItems.length);
const openKey = ref<string | null>(null);
const pinnedKey = ref<string | null>(null);

const visibleItems = computed(() => desktopItems.slice(0, visibleCount.value));
const overflowItems = computed(() => desktopItems.slice(visibleCount.value));

const isLinkActive = (link?: string): boolean => {
  if (!link) return false;
  if (link === "/") return route.path === "/";
  return route.path === link || route.path.startsWith(link);
};

const isItemActive = (item: DesktopNavItem): boolean => {
  if (item.link && isLinkActive(item.link)) return true;
  if (item.children) {
    return item.children.some((child) => isLinkActive(child.link));
  }
  return false;
};

const isOverflowActive = computed(() =>
  overflowItems.value.some((item) => isItemActive(item)),
);

const dropdownId = (key: string): string =>
  `vp-nav-dropdown-${key.replace(/[^a-zA-Z0-9_-]/g, "-")}`;

const closeAll = (): void => {
  openKey.value = null;
  pinnedKey.value = null;
};

const onWrapperPointerEnter = (key: string, event: PointerEvent): void => {
  if (event.pointerType === "touch") return;
  openKey.value = key;
};

const onWrapperPointerLeave = (key: string, event: PointerEvent): void => {
  if (event.pointerType === "touch") return;
  if (pinnedKey.value === key) return;
  if (openKey.value === key) {
    openKey.value = null;
  }
};

const onTriggerClick = (key: string): void => {
  if (pinnedKey.value === key) {
    closeAll();
    return;
  }

  openKey.value = key;
  pinnedKey.value = key;
};

const onDropdownKeydown = (key: string, event: KeyboardEvent): void => {
  if (event.key !== "Escape") return;
  if (openKey.value !== key) return;

  event.preventDefault();
  closeAll();

  const currentTarget = event.currentTarget as HTMLElement | null;
  const trigger =
    currentTarget?.querySelector<HTMLButtonElement>(".vp-dropdown-title");
  trigger?.focus();
};

const onWrapperFocusOut = (key: string, event: FocusEvent): void => {
  const wrapper = event.currentTarget as HTMLElement | null;
  const nextFocus = event.relatedTarget as Node | null;
  if (!wrapper || !nextFocus || !wrapper.contains(nextFocus)) {
    if (openKey.value === key) openKey.value = null;
    if (pinnedKey.value === key) pinnedKey.value = null;
  }
};

const onDocumentPointerDown = (event: PointerEvent): void => {
  if (!openKey.value) return;
  const target = event.target as Node | null;
  if (navRef.value && target && !navRef.value.contains(target)) {
    closeAll();
  }
};

const setMeasureItemRef = (el: unknown, index: number): void => {
  if (el instanceof HTMLElement) {
    measureItemRefs.value[index] = el;
  }
};

const measureLayout = (): void => {
  if (typeof window === "undefined") return;
  if (window.innerWidth <= MOBILE_BREAKPOINT) return;

  const navEl = navRef.value;
  const container = navEl?.parentElement;
  const trackEl = measureTrackRef.value;
  if (!navEl || !container || !trackEl) return;

  const availableWidth = Math.floor(container.clientWidth) - SAFETY_MARGIN_PX;
  if (availableWidth <= 0) return;

  const computedStyle = window.getComputedStyle(navEl);
  const gapPx =
    Number.parseFloat(computedStyle.columnGap || computedStyle.gap || "0") || 0;

  const itemWidths = desktopItems.map((_, index) => {
    const el = measureItemRefs.value[index];
    // 每项预留 1px，避免激活态 font-weight: 600 引起的微小变宽导致折行
    return el ? Math.ceil(el.getBoundingClientRect().width) + 1 : 0;
  });

  if (itemWidths.some((w) => w === 0)) return;

  const dividerEl = measureDividerRef.value;
  const dividerStyle = dividerEl ? window.getComputedStyle(dividerEl) : null;
  const dividerWidth = dividerEl
    ? Math.ceil(
        dividerEl.getBoundingClientRect().width +
          (Number.parseFloat(dividerStyle?.marginLeft || "0") || 0) +
          (Number.parseFloat(dividerStyle?.marginRight || "0") || 0),
      )
    : 0;

  const moreEl = measureMoreRef.value;
  const moreWidth = moreEl
    ? Math.ceil(moreEl.getBoundingClientRect().width) + 2
    : 68;

  // 先尝试全部显示（不渲染「更多」按钮）
  let totalAllWidth = 0;
  for (let i = 0; i < desktopItems.length; i += 1) {
    if (i > 0) totalAllWidth += gapPx;
    if (desktopItems[i].dividerBefore && dividerWidth > 0) {
      totalAllWidth += dividerWidth + gapPx;
    }
    totalAllWidth += itemWidths[i];
  }

  if (totalAllWidth <= availableWidth) {
    visibleCount.value = desktopItems.length;
    return;
  }

  // 空间不足时按顺序保留尽量多的顶层导航，只把末尾放不下的收进「更多」
  const budgetForItems = availableWidth - moreWidth - gapPx;
  let usedWidth = 0;
  let count = 0;

  for (let i = 0; i < desktopItems.length; i += 1) {
    const itemNeedsDivider =
      desktopItems[i].dividerBefore && i > 0 && dividerWidth > 0;
    const increment =
      (i > 0 ? gapPx : 0) +
      (itemNeedsDivider ? dividerWidth + gapPx : 0) +
      itemWidths[i];

    if (usedWidth + increment <= budgetForItems) {
      usedWidth += increment;
      count += 1;
    } else {
      break;
    }
  }

  visibleCount.value = Math.max(1, count);
};

let resizeObserver: ResizeObserver | null = null;
let rafId: number | null = null;

const scheduleMeasure = (): void => {
  if (typeof window === "undefined") return;
  if (rafId !== null) window.cancelAnimationFrame(rafId);
  rafId = window.requestAnimationFrame(() => {
    rafId = null;
    measureLayout();
  });
};

watch(
  () => route.fullPath,
  () => {
    closeAll();
  },
);

onMounted(() => {
  document.addEventListener("pointerdown", onDocumentPointerDown);
  window.addEventListener("resize", scheduleMeasure, { passive: true });

  void nextTick(() => {
    measureLayout();

    const navbarEl = navRef.value?.closest(".vp-navbar");
    const containerEl = navRef.value?.parentElement;

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        scheduleMeasure();
      });

      if (navbarEl instanceof HTMLElement) resizeObserver.observe(navbarEl);
      if (containerEl instanceof HTMLElement)
        resizeObserver.observe(containerEl);
    }

    if ("fonts" in document && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        scheduleMeasure();
      });
    }
  });
});

onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", onDocumentPointerDown);
  window.removeEventListener("resize", scheduleMeasure);
  resizeObserver?.disconnect();
  resizeObserver = null;
  if (rafId !== null && typeof window !== "undefined") {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
});
</script>

<template>
  <nav
    ref="navRef"
    class="vp-nav-links vp-responsive-nav-links hide-in-mobile"
    aria-label="主导航"
  >
    <template v-for="(item, index) in visibleItems" :key="item.key">
      <span
        v-if="item.dividerBefore && index > 0"
        class="vp-nav-divider"
        aria-hidden="true"
      />

      <div class="vp-nav-item hide-in-mobile">
        <div
          v-if="item.children"
          class="vp-dropdown-wrapper"
          :class="{ open: openKey === item.key }"
          @pointerenter="onWrapperPointerEnter(item.key, $event)"
          @pointerleave="onWrapperPointerLeave(item.key, $event)"
          @keydown="onDropdownKeydown(item.key, $event)"
          @focusout="onWrapperFocusOut(item.key, $event)"
        >
          <button
            type="button"
            class="vp-dropdown-title"
            :class="{ 'is-active': isItemActive(item) }"
            :aria-label="item.ariaLabel ?? item.text"
            :aria-expanded="openKey === item.key"
            :aria-controls="dropdownId(item.key)"
            @click="onTriggerClick(item.key)"
          >
            <span>{{ item.text }}</span>
            <span class="arrow" aria-hidden="true" />
          </button>

          <ul :id="dropdownId(item.key)" class="vp-dropdown">
            <li
              v-for="child in item.children"
              :key="child.link"
              class="vp-dropdown-item"
            >
              <AutoLink :config="child" @click="closeAll" />
            </li>
          </ul>
        </div>

        <AutoLink
          v-else-if="item.link"
          :config="{
            text: item.text,
            link: item.link,
            ariaLabel: item.ariaLabel,
          }"
        />
      </div>
    </template>

    <!-- 仅在中等/较窄桌面宽度下动态收纳放不下的尾部导航项 -->
    <div v-if="overflowItems.length > 0" class="vp-nav-item hide-in-mobile">
      <div
        class="vp-dropdown-wrapper"
        :class="{ open: openKey === 'overflow-more' }"
        @pointerenter="onWrapperPointerEnter('overflow-more', $event)"
        @pointerleave="onWrapperPointerLeave('overflow-more', $event)"
        @keydown="onDropdownKeydown('overflow-more', $event)"
        @focusout="onWrapperFocusOut('overflow-more', $event)"
      >
        <button
          type="button"
          class="vp-dropdown-title"
          :class="{ 'is-active': isOverflowActive }"
          aria-label="更多导航"
          :aria-expanded="openKey === 'overflow-more'"
          :aria-controls="dropdownId('overflow-more')"
          @click="onTriggerClick('overflow-more')"
        >
          <span>{{ EXPAND_GROUP_TEXT }}</span>
          <span class="arrow" aria-hidden="true" />
        </button>

        <ul
          :id="dropdownId('overflow-more')"
          class="vp-dropdown vp-dropdown-end"
        >
          <li
            v-for="item in overflowItems"
            :key="item.key"
            class="vp-dropdown-item"
          >
            <template v-if="item.children">
              <h4 class="vp-dropdown-subtitle">{{ item.text }}</h4>
              <ul class="vp-dropdown-subitems">
                <li
                  v-for="child in item.children"
                  :key="child.link"
                  class="vp-dropdown-subitem"
                >
                  <AutoLink :config="child" @click="closeAll" />
                </li>
              </ul>
            </template>
            <AutoLink
              v-else-if="item.link"
              :config="{
                text: item.text,
                link: item.link,
                ariaLabel: item.ariaLabel,
              }"
              @click="closeAll"
            />
          </li>
        </ul>
      </div>
    </div>

    <!-- 离屏幽灵测量轨：与真实导航保持一致字号/间距，实现零闪烁精确溢出计算 -->
    <div ref="measureTrackRef" class="vp-nav-measure" aria-hidden="true">
      <span ref="measureDividerRef" class="vp-nav-divider" />

      <div
        v-for="(item, index) in desktopItems"
        :key="`m-${item.key}`"
        :ref="(el) => setMeasureItemRef(el, index)"
        class="vp-nav-item"
      >
        <span v-if="item.children" class="vp-dropdown-title">
          <span>{{ item.text }}</span>
          <span class="arrow" />
        </span>
        <span v-else class="auto-link">{{ item.text }}</span>
      </div>

      <div ref="measureMoreRef" class="vp-nav-item">
        <span class="vp-dropdown-title">
          <span>{{ EXPAND_GROUP_TEXT }}</span>
          <span class="arrow" />
        </span>
      </div>
    </div>
  </nav>
</template>

<style scoped lang="scss">
.vp-responsive-nav-links {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-width: 0;
  height: 100%;
}

.vp-nav-divider {
  display: inline-block;
  flex: 0 0 auto;
  width: 1px;
  height: 14px;
  margin-inline: 0.22rem;
  background: var(--vp-c-border-hard);
  opacity: 0.55;
}

.vp-dropdown-title.is-active {
  color: var(--vp-c-accent);
  font-weight: 600;
}

.vp-dropdown-title.is-active::before {
  content: "";
  position: absolute;
  inset: auto 0.45rem 0;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--brand-gradient);
}

.vp-dropdown-wrapper {
  position: relative;
}

.vp-dropdown-wrapper .arrow {
  transform: rotate(-180deg);
  transition: transform 0.16s ease;
}

.vp-dropdown-wrapper.open .arrow {
  transform: rotate(0deg);
}

// 由组件状态统一控制显隐，确保 Escape / 点击收起在悬停状态下也立即生效
.vp-dropdown-wrapper:not(.open) .vp-dropdown {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translateY(-4px) scale(0.97);
}

.vp-dropdown-wrapper.open .vp-dropdown {
  z-index: 20;
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: none;
}

.vp-dropdown-wrapper .vp-dropdown {
  inset-inline-start: 0;
  inset-inline-end: auto;
}

.vp-dropdown-wrapper .vp-dropdown.vp-dropdown-end {
  inset-inline-start: auto;
  inset-inline-end: 0;
}

.vp-nav-measure {
  position: fixed;
  top: -9999px;
  left: 0;
  z-index: -1;
  display: inline-flex;
  align-items: center;
  gap: inherit;
  height: var(--navbar-height);
  font: inherit;
  white-space: nowrap;
  visibility: hidden;
  pointer-events: none;
}

@media (max-width: 719px) {
  .vp-responsive-nav-links {
    display: none;
  }
}
</style>
