import { defineClientConfig, withBase } from "vuepress/client";
import { h } from "vue";
import DeferredLayoutToggle from "./components/DeferredLayoutToggle.vue";
import ClickImagePreview from "./components/ClickImagePreview.vue";
import DomainHub from "./components/DomainHub.vue";
import ResponsiveNavbarLinks from "./components/ResponsiveNavbarLinks.vue";

const CHUNK_LOAD_ERROR_PATTERN =
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i;

const getCurrentLocation = (): string =>
  `${window.location.pathname}${window.location.search}${window.location.hash}`;

// 搜索 worker 由 slimsearch 在用户点开搜索面板时才 new Worker()，3MB+ 的脚本不能在首屏空闲期
// 无条件预取——在 GitHub Pages 直连慢网下会与正常切页的文章 JS 争抢同一条 HTTP/2 连接。
// 改为仅在用户显式靠近或触发搜索入口（悬停/聚焦搜索按钮或按 Ctrl/Cmd+K）时预取一次，
// 既不占用阅读与翻页带宽，又能在打开面板的瞬间命中 HTTP 缓存。
const SEARCH_WORKER_FILE = "slimsearch.worker.js";
let searchWorkerPrefetched = false;

type NetworkInformationLike = {
  saveData?: boolean;
  effectiveType?: string;
};

const shouldPrefetchSearchWorker = (): boolean => {
  const connection = (
    navigator as Navigator & { connection?: NetworkInformationLike }
  ).connection;

  // 省流量模式、2G 等弱网下不预取，不拿用户流量换这点等待
  if (connection?.saveData) return false;
  if (connection?.effectiveType && /(^|-)2g$/.test(connection.effectiveType))
    return false;

  return true;
};

const prefetchSearchWorker = (): void => {
  if (
    typeof window === "undefined" ||
    searchWorkerPrefetched ||
    !shouldPrefetchSearchWorker()
  ) {
    return;
  }

  searchWorkerPrefetched = true;
  fetch(withBase(SEARCH_WORKER_FILE), { credentials: "same-origin" }).catch(
    () => {
      // 预取失败允许下次重新尝试，也不影响点击搜索时正常拉取
      searchWorkerPrefetched = false;
    },
  );
};

const bindSearchIntentPrefetch = (): void => {
  if (typeof document === "undefined") return;

  const win = window as Window & { __interviewSearchPrefetchBound?: boolean };
  if (win.__interviewSearchPrefetchBound) return;
  win.__interviewSearchPrefetchBound = true;

  const onSearchControlIntent = (event: Event): void => {
    const target = event.target;
    if (target instanceof Element && target.closest(".slimsearch-button")) {
      prefetchSearchWorker();
      cleanup();
    }
  };

  const onSearchShortcut = (event: KeyboardEvent): void => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      prefetchSearchWorker();
      cleanup();
    }
  };

  const cleanup = (): void => {
    document.removeEventListener("pointerenter", onSearchControlIntent, true);
    document.removeEventListener("focusin", onSearchControlIntent, true);
    document.removeEventListener("touchstart", onSearchControlIntent, true);
    document.removeEventListener("keydown", onSearchShortcut, true);
  };

  document.addEventListener("pointerenter", onSearchControlIntent, {
    capture: true,
    passive: true,
  });
  document.addEventListener("focusin", onSearchControlIntent, {
    capture: true,
    passive: true,
  });
  document.addEventListener("touchstart", onSearchControlIntent, {
    capture: true,
    passive: true,
  });
  document.addEventListener("keydown", onSearchShortcut, {
    capture: true,
    passive: true,
  });
};

export default defineClientConfig({
  enhance({ app, router }) {
    app.component("DomainHub", DomainHub);
    app.component("ResponsiveNavbarLinks", ResponsiveNavbarLinks);
    router.onError((error, to) => {
      if (typeof window === "undefined") return;

      const message = error instanceof Error ? error.message : String(error);
      if (!CHUNK_LOAD_ERROR_PATTERN.test(message)) return;

      const target = to?.fullPath || getCurrentLocation();
      const reloadKey = `interview:chunk-reload:${target}`;

      if (window.sessionStorage.getItem(reloadKey) === "1") return;

      window.sessionStorage.setItem(reloadKey, "1");
      window.location.assign(target);
    });

    router.afterEach((to) => {
      if (typeof window === "undefined") return;
      window.sessionStorage.removeItem(`interview:chunk-reload:${to.fullPath}`);
    });

    // 仅在用户靠近/触发搜索入口时再预取，避免阅读文章时在后台抢占带宽
    if (typeof window !== "undefined") {
      void router.isReady().then(() => {
        bindSearchIntentPrefetch();
      });
    }
  },
  rootComponents: [() => h(DeferredLayoutToggle), () => h(ClickImagePreview)],
});
