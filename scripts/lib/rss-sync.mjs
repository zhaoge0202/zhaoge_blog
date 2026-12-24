const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  hellip: "…",
  ldquo: "“",
  rdquo: "”",
  lsquo: "‘",
  rsquo: "’",
  middot: "·",
  copy: "©",
};

/**
 * 解码常见 XML / HTML 字符实体与数字字符引用。
 */
export function decodeEntities(input) {
  if (!input) return "";

  return String(input)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&([a-zA-Z]+);/g, (match, name) => {
      const key = name.toLowerCase();
      return Object.hasOwn(NAMED_ENTITIES, key) ? NAMED_ENTITIES[key] : match;
    });
}

/**
 * 清洗标题或摘要为纯文本：剥离 CDATA、脚本样式块与全部 HTML 标签，并做安全截断。
 * 站内聚合页只展示摘要与原文外链，绝不渲染原始 HTML 或搬运全文。
 */
export function sanitizeText(raw, maxLength = 0) {
  if (!raw) return "";

  // 某些 RSS 源把 HTML 转义后放进 description（如 &lt;p&gt;），需先解码再剥标签，再解码残留实体。
  const unwrapped = String(raw).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  const decodedOnce = decodeEntities(unwrapped);
  const stripped = decodedOnce
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  const normalized = decodeEntities(stripped).replace(/\s+/g, " ").trim();

  if (maxLength > 0 && normalized.length > maxLength) {
    return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
  }

  return normalized;
}

/**
 * 规范化外链地址，仅放行 http/https 协议，避免恶意协议注入。
 */
export function normalizeExternalUrl(rawUrl, baseUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";

  const trimmed = decodeEntities(rawUrl).trim();
  if (!trimmed) return "";

  try {
    const resolved = baseUrl ? new URL(trimmed, baseUrl) : new URL(trimmed);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") {
      return "";
    }
    return resolved.toString();
  } catch {
    return "";
  }
}

/**
 * 兜底：部分 RSS 源（如部分静态博客）的 item 省略了 pubDate，
 * 此时尝试从 URL 路径中的 /YYYY/MM/DD/ 提取发布日期。
 */
export function extractDateFromUrl(url) {
  if (!url) return "";

  const match = url.match(
    /\/((?:19|20)\d{2})\/(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])(?:\/|$|-)/,
  );
  if (!match) return "";

  const [, year, month, day] = match;
  return `${year}-${month}-${day}T00:00:00.000Z`;
}

/**
 * 解析日期字符串并统一返回 ISO 8601 字符串；无法解析时返回空字符串。
 */
export function normalizeDate(rawDate) {
  if (!rawDate) return "";

  const cleaned = sanitizeText(rawDate);
  if (!cleaned) return "";

  const timestamp = Date.parse(cleaned);
  if (Number.isNaN(timestamp)) return "";

  return new Date(timestamp).toISOString();
}

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * 从 XML 片段中提取指定标签的第一个内部内容（支持命名空间前缀，如 dc:date / content:encoded）。
 */
function extractTagContent(block, tagNames) {
  for (const tagName of tagNames) {
    const escaped = escapeRegex(tagName);
    const pattern = new RegExp(
      `<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`,
      "i",
    );
    const match = block.match(pattern);
    if (match && match[1].trim() !== "") {
      return match[1];
    }
  }
  return "";
}

/**
 * 从标签属性串中读取指定属性值。
 */
function extractAttribute(attrText, attrName) {
  const escaped = escapeRegex(attrName);
  const pattern = new RegExp(
    `\\b${escaped}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`,
    "i",
  );
  const match = attrText.match(pattern);
  return match ? (match[1] ?? match[2] ?? "") : "";
}

/**
 * 提取 Atom <entry> 的最佳外链：优先 rel="alternate"（或省略 rel），回退第一个 href。
 */
function extractAtomLink(entryBlock) {
  const linkPattern = /<link\b([^>]*?)\/?>(?:<\/link>)?/gi;
  let fallbackHref = "";
  let match;

  while ((match = linkPattern.exec(entryBlock)) !== null) {
    const attrs = match[1];
    const href = extractAttribute(attrs, "href");
    if (!href) continue;

    const rel = extractAttribute(attrs, "rel").toLowerCase();
    const type = extractAttribute(attrs, "type").toLowerCase();

    if (!fallbackHref) fallbackHref = href;
    if (
      (rel === "" || rel === "alternate") &&
      (type === "" || type.includes("html"))
    ) {
      return href;
    }
  }

  return fallbackHref;
}

/**
 * 解析 RSS 2.0 或 Atom 1.0 XML 文本，输出标准化的文章条目数组。
 */
export function parseFeedXml(xmlText, source, options = {}) {
  const maxSummaryLength = options.maxSummaryLength ?? 160;
  const maxItems = source.maxItems ?? options.maxItemsPerSource ?? 15;

  if (!xmlText || typeof xmlText !== "string") return [];

  const isAtom =
    /<feed\b[^>]*>/i.test(xmlText) && !/<rss\b[^>]*>/i.test(xmlText);
  const blockPattern = isAtom
    ? /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi
    : /<item\b[^>]*>([\s\S]*?)<\/item>/gi;

  const items = [];
  const seenKeys = new Set();
  let match;

  while ((match = blockPattern.exec(xmlText)) !== null) {
    const block = match[1];

    const title = sanitizeText(extractTagContent(block, ["title"]), 180);
    if (!title) continue;

    const rawLink = isAtom
      ? extractAtomLink(block)
      : extractTagContent(block, ["link"]) ||
        extractTagContent(block, ["guid"]);
    const link = normalizeExternalUrl(
      sanitizeText(rawLink),
      source.siteUrl || source.feedUrl,
    );
    if (!link) continue;

    const rawGuid = sanitizeText(
      extractTagContent(block, isAtom ? ["id"] : ["guid"]),
    );
    const dedupeKey = `${source.id}::${link}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const rawDate = isAtom
      ? extractTagContent(block, ["published", "updated", "dc:date"])
      : extractTagContent(block, [
          "pubDate",
          "dc:date",
          "published",
          "updated",
        ]);
    const publishedAt = normalizeDate(rawDate) || extractDateFromUrl(link);

    const rawSummary = isAtom
      ? extractTagContent(block, ["summary", "content"])
      : extractTagContent(block, ["description", "content:encoded", "summary"]);
    let summary = sanitizeText(rawSummary, maxSummaryLength);
    if (summary.startsWith(title) && summary.length > title.length + 2) {
      summary = summary
        .slice(title.length)
        .replace(/^[\s:：—–-]+/, "")
        .trim();
    }

    items.push({
      id: rawGuid ? `${source.id}::${rawGuid}` : dedupeKey,
      sourceId: source.id,
      sourceName: source.name,
      category: source.category,
      language: source.language || "zh",
      title,
      link,
      publishedAt,
      summary,
    });
  }

  // 按发布时间倒序；无日期条目排在同源有日期条目之后。
  items.sort((a, b) => {
    const ta = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const tb = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    if (tb !== ta) return tb - ta;
    return a.title.localeCompare(b.title);
  });

  return items.slice(0, maxItems);
}

/**
 * 合并本次抓取结果与历史快照（增量累计归档模式）：
 * - 抓取成功时：以最新抓取条目优先（可同步标题/摘要修订），再合并保留历史快照中尚未被覆盖的老文章，
 *   按发布时间倒序并按单源归档上限裁切，解决部分源站 RSS 仅提供最新 4~10 条的滑窗问题；
 * - 若某源更换了 feedUrl，则视为重新建立该源基线，不混入旧源历史、也不误报新增；
 * - 单源失败时保留该源上次快照条目，并标记 status="stale"，防止单源波动清空站内数据；
 * - 精准识别本次新增条目（仅当该源已有同 feedUrl 基线时记为新增，避免首次接入刷屏）。
 */
export function mergeFeedSnapshot({
  previousData,
  sourceConfigs,
  fetchResults,
  nowIso,
  maxItemsPerSource = 60,
  maxTotalItems = 400,
}) {
  const prevItems = Array.isArray(previousData?.items)
    ? previousData.items
    : [];
  const prevSourcesMap = new Map(
    (Array.isArray(previousData?.sources) ? previousData.sources : []).map(
      (s) => [s.id, s],
    ),
  );
  const prevItemsBySource = new Map();
  for (const item of prevItems) {
    if (!prevItemsBySource.has(item.sourceId)) {
      prevItemsBySource.set(item.sourceId, []);
    }
    prevItemsBySource.get(item.sourceId).push(item);
  }

  const prevLinkSetBySource = new Map();
  const prevIdSetBySource = new Map();
  for (const [sourceId, list] of prevItemsBySource) {
    prevLinkSetBySource.set(sourceId, new Set(list.map((i) => i.link)));
    prevIdSetBySource.set(sourceId, new Set(list.map((i) => i.id)));
  }

  const resultMap = new Map(fetchResults.map((r) => [r.sourceId, r]));
  const mergedSources = [];
  const mergedItems = [];
  const newItems = [];
  const notifyNewItems = [];

  for (const config of sourceConfigs) {
    if (config.enabled === false) continue;

    const result = resultMap.get(config.id);
    const prevSource = prevSourcesMap.get(config.id);
    const feedUrlChanged =
      Boolean(prevSource?.feedUrl) && prevSource.feedUrl !== config.feedUrl;
    const prevSourceItems = feedUrlChanged
      ? []
      : (prevItemsBySource.get(config.id) ?? []);
    const hasBaseline =
      !feedUrlChanged && prevSource !== undefined && prevSourceItems.length > 0;
    const sourceArchiveLimit =
      config.maxArchiveItems ?? config.maxItems ?? maxItemsPerSource;

    let activeItems = [];
    let status = "ok";
    let error = undefined;
    let lastFetchedAt = nowIso;

    if (result && result.ok) {
      if (hasBaseline) {
        const knownLinks = prevLinkSetBySource.get(config.id) ?? new Set();
        const knownIds = prevIdSetBySource.get(config.id) ?? new Set();

        for (const item of result.items) {
          if (!knownLinks.has(item.link) && !knownIds.has(item.id)) {
            newItems.push(item);
            if (config.notify !== false) {
              notifyNewItems.push(item);
            }
          }
        }
      }

      // 增量归档合并：本次抓取条目优先，历史旧条目补齐并去重，按时间倒序保留至单源上限
      const combined = [];
      const seenLinks = new Set();
      const seenIds = new Set();

      for (const item of [...result.items, ...prevSourceItems]) {
        if (seenLinks.has(item.link) || seenIds.has(item.id)) continue;
        seenLinks.add(item.link);
        seenIds.add(item.id);
        combined.push(item);
      }

      combined.sort((a, b) => {
        const ta = a.publishedAt ? Date.parse(a.publishedAt) : 0;
        const tb = b.publishedAt ? Date.parse(b.publishedAt) : 0;
        if (tb !== ta) return tb - ta;
        return a.link.localeCompare(b.link);
      });

      activeItems = combined.slice(0, sourceArchiveLimit);
    } else {
      // 抓取失败：回退保留历史快照中的条目，保持页面可用
      activeItems = prevSourceItems;
      status = prevSourceItems.length > 0 ? "stale" : "error";
      error = result?.error || "Unknown fetch error";
      lastFetchedAt = prevSource?.lastFetchedAt || "";
    }

    mergedItems.push(...activeItems);
    mergedSources.push({
      id: config.id,
      name: config.name,
      category: config.category,
      siteUrl: config.siteUrl,
      feedUrl: config.feedUrl,
      language: config.language || "zh",
      description: config.description || "",
      notify: config.notify !== false,
      status,
      ...(error ? { error } : {}),
      itemCount: activeItems.length,
      lastFetchedAt,
    });
  }

  // 全局去重并按时间倒序排列
  const globalSeen = new Set();
  const dedupedItems = [];
  for (const item of mergedItems) {
    const key = `${item.sourceId}::${item.link}`;
    if (globalSeen.has(key)) continue;
    globalSeen.add(key);
    dedupedItems.push(item);
  }

  dedupedItems.sort((a, b) => {
    const ta = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const tb = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    if (tb !== ta) return tb - ta;
    return a.link.localeCompare(b.link);
  });

  // 只有在至少一个源抓取成功时更新全局 updatedAt，避免全断网时无意义改写时间戳
  const anySucceeded = fetchResults.some((r) => r.ok);
  const updatedAt = anySucceeded ? nowIso : previousData?.updatedAt || nowIso;

  return {
    data: {
      updatedAt,
      sources: mergedSources,
      items: dedupedItems.slice(0, maxTotalItems),
    },
    newItems,
    notifyNewItems,
  };
}

/**
 * 校验源清单 JSON 配置，确保每个启用的源具备合法 ID、名称与 URL。
 */
export function validateSourceConfig(config) {
  if (!config || !Array.isArray(config.sources)) {
    throw new Error("rss-sources.json 缺少有效的 sources 数组");
  }

  const seenIds = new Set();
  for (const source of config.sources) {
    if (!source.id || typeof source.id !== "string") {
      throw new Error("订阅源缺少字符串 id");
    }
    if (seenIds.has(source.id)) {
      throw new Error(`订阅源 id 重复: ${source.id}`);
    }
    seenIds.add(source.id);

    if (!source.name || !source.category) {
      throw new Error(`订阅源 ${source.id} 缺少 name 或 category`);
    }
    if (!normalizeExternalUrl(source.feedUrl)) {
      throw new Error(`订阅源 ${source.id} 的 feedUrl 非法: ${source.feedUrl}`);
    }
    if (!normalizeExternalUrl(source.siteUrl)) {
      throw new Error(`订阅源 ${source.id} 的 siteUrl 非法: ${source.siteUrl}`);
    }
  }
}

/**
 * 把新增条目渲染成结构化 GitHub Issue（选题雷达清单），按来源分组、带复选框。
 */
export function renderDigestIssue({
  newItems,
  updatedAt,
  siteFeedsUrl = "https://zhaoge.si/feeds/",
}) {
  if (!Array.isArray(newItems) || newItems.length === 0) return null;

  const dateLabel = updatedAt.slice(0, 10);
  const grouped = new Map();

  for (const item of newItems) {
    if (!grouped.has(item.sourceName)) {
      grouped.set(item.sourceName, []);
    }
    grouped.get(item.sourceName).push(item);
  }

  const sourceNames = [...grouped.keys()];
  const title = `[RSS 雷达] ${dateLabel} 发现 ${newItems.length} 篇新动态（${sourceNames.slice(0, 3).join(" / ")}${sourceNames.length > 3 ? " 等" : ""}）`;

  const lines = [
    `> 自动巡检时间：\`${updatedAt}\` ｜ 站内聚合页：${siteFeedsUrl}`,
    "",
    `本次在重点关注的订阅源中检测到 **${newItems.length}** 篇新增内容，可勾选作为知识库后续选题：`,
    "",
  ];

  for (const [sourceName, items] of grouped) {
    const category = items[0]?.category || "技术动态";
    lines.push(`### ${sourceName}（${category}，${items.length} 篇）`, "");
    for (const item of items) {
      const pubDate = item.publishedAt
        ? item.publishedAt.slice(0, 10)
        : "未知日期";
      const safeTitle = item.title.replace(/[[\]]/g, (ch) => `\\${ch}`);
      lines.push(`- [ ] [${safeTitle}](${item.link})（${pubDate}）`);
      if (item.summary) {
        lines.push(`  > ${item.summary}`);
      }
    }
    lines.push("");
  }

  lines.push(
    "---",
    "",
    "仅收录标题、摘要与原文外链供写作选题参考；如需整理进知识库，请先阅读一手原文并做交叉验证。",
  );

  return {
    title,
    body: lines.join("\n"),
    count: newItems.length,
    sources: sourceNames,
  };
}
