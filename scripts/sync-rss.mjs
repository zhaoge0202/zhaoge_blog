import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  mergeFeedSnapshot,
  parseFeedXml,
  renderDigestIssue,
  validateSourceConfig,
} from "./lib/rss-sync.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

const DEFAULT_CONFIG_PATH = path.join(
  repoRoot,
  "src/.vuepress/rss-sources.json",
);
const DEFAULT_OUTPUT_PATH = path.join(
  repoRoot,
  "src/.vuepress/data/rss-feed-data.json",
);

const USER_AGENT =
  "zhaoge-blog-rss-radar/1.0 (+https://zhaoge.si/feeds/; RSS aggregator)";

function parseArgs(argv) {
  const options = {
    configPath: DEFAULT_CONFIG_PATH,
    outputPath: DEFAULT_OUTPUT_PATH,
    digestOutputPath: "",
    dryRun: false,
    timeoutMs: 20000,
    concurrency: 4,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--config" && argv[i + 1]) {
      options.configPath = path.resolve(argv[++i]);
    } else if (arg === "--output" && argv[i + 1]) {
      options.outputPath = path.resolve(argv[++i]);
    } else if (arg === "--digest-output" && argv[i + 1]) {
      options.digestOutputPath = path.resolve(argv[++i]);
    } else if (arg === "--timeout-ms" && argv[i + 1]) {
      options.timeoutMs = Number.parseInt(argv[++i], 10) || 12000;
    } else if (arg === "--concurrency" && argv[i + 1]) {
      options.concurrency = Math.max(1, Number.parseInt(argv[++i], 10) || 4);
    }
  }

  return options;
}

async function fetchSingleSource(source, config, timeoutMs) {
  const maxAttempts = 2;
  let lastResult = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(source.feedUrl, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: {
          "user-agent": USER_AGENT,
          accept:
            "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        },
      });

      if (!response.ok) {
        lastResult = {
          sourceId: source.id,
          ok: false,
          error: `HTTP ${response.status} ${response.statusText}`.trim(),
          items: [],
        };
        if (response.status >= 500 && attempt < maxAttempts) continue;
        return lastResult;
      }

      const xmlText = await response.text();
      const items = parseFeedXml(xmlText, source, {
        maxItemsPerSource: config.maxItemsPerSource,
        maxSummaryLength: config.maxSummaryLength,
      });

      if (items.length === 0) {
        return {
          sourceId: source.id,
          ok: false,
          error: "未解析出任何有效条目（可能不是标准 RSS/Atom XML）",
          items: [],
        };
      }

      return {
        sourceId: source.id,
        ok: true,
        items,
      };
    } catch (error) {
      const message =
        error?.name === "AbortError"
          ? `请求超时（>${timeoutMs}ms）`
          : error instanceof Error
            ? error.message
            : String(error);

      lastResult = {
        sourceId: source.id,
        ok: false,
        error: message,
        items: [],
      };
    } finally {
      clearTimeout(timer);
    }
  }

  return lastResult;
}

async function mapWithConcurrency(items, concurrency, worker) {
  const results = new Array(items.length);
  let cursor = 0;

  async function runWorker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index], index);
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => runWorker(),
  );
  await Promise.all(workers);
  return results;
}

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const config = JSON.parse(fs.readFileSync(options.configPath, "utf8"));
  validateSourceConfig(config);

  const enabledSources = config.sources.filter((s) => s.enabled !== false);
  const previousData = readJsonIfExists(options.outputPath);

  console.log(
    `开始同步 ${enabledSources.length} 个 RSS/Atom 订阅源（并发=${options.concurrency}，超时=${options.timeoutMs}ms）...`,
  );

  const fetchResults = await mapWithConcurrency(
    enabledSources,
    options.concurrency,
    (source) => fetchSingleSource(source, config, options.timeoutMs),
  );

  for (const res of fetchResults) {
    if (res.ok) {
      console.log(
        `  [OK]    ${res.sourceId.padEnd(18)} ${res.items.length} 篇`,
      );
    } else {
      console.warn(`  [FAIL]  ${res.sourceId.padEnd(18)} ${res.error}`);
    }
  }

  const nowIso = new Date().toISOString();
  const { data, newItems, notifyNewItems } = mergeFeedSnapshot({
    previousData,
    sourceConfigs: config.sources,
    fetchResults,
    nowIso,
    maxItemsPerSource: config.maxItemsPerSource ?? 60,
    maxTotalItems: config.maxTotalItems ?? 400,
  });

  // 仅比较核心内容（sources 除 lastFetchedAt 外 + items）是否真的变化；
  // 如果所有条目与源状态都没有任何变更，保持旧 updatedAt，避免 CI 每天产生无意义的空提交。
  const fingerprint = (snapshot) =>
    JSON.stringify({
      sources: (snapshot?.sources ?? []).map(
        ({ lastFetchedAt, ...rest }) => rest,
      ),
      items: snapshot?.items ?? [],
    });

  const contentChanged =
    !previousData || fingerprint(previousData) !== fingerprint(data);

  if (!contentChanged && previousData) {
    console.log("所有订阅源内容均无变化，保持现有快照不变。");
  } else if (!options.dryRun) {
    fs.mkdirSync(path.dirname(options.outputPath), { recursive: true });
    fs.writeFileSync(
      options.outputPath,
      `${JSON.stringify(data, null, 2)}\n`,
      "utf8",
    );
    console.log(
      `已写入快照：${path.relative(repoRoot, options.outputPath)}（共 ${data.sources.length} 个源、${data.items.length} 条动态，本次新增 ${newItems.length} 条，触发提醒 ${notifyNewItems.length} 条）`,
    );
  } else {
    console.log(
      `[dry-run] 模拟完成：共 ${data.items.length} 条动态，本次新增 ${newItems.length} 条，触发提醒 ${notifyNewItems.length} 条`,
    );
  }

  if (options.digestOutputPath) {
    const digest = renderDigestIssue({
      newItems: notifyNewItems,
      updatedAt: nowIso,
    });
    fs.mkdirSync(path.dirname(options.digestOutputPath), { recursive: true });
    fs.writeFileSync(
      options.digestOutputPath,
      `${JSON.stringify(digest ?? { count: 0 }, null, 2)}\n`,
      "utf8",
    );
  }
}

main().catch((error) => {
  console.error("RSS 同步失败：", error);
  process.exitCode = 1;
});
