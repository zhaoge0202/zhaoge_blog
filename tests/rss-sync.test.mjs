import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  extractDateFromUrl,
  mergeFeedSnapshot,
  normalizeExternalUrl,
  parseFeedXml,
  renderDigestIssue,
  sanitizeText,
  validateSourceConfig,
} from "../scripts/lib/rss-sync.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

test("sanitizeText strips CDATA, scripts, HTML tags, and truncates safely", () => {
  const dirty =
    "<![CDATA[<script>alert(1)</script><p>Hello &amp; <strong>World</strong> &#x2014; 测试摘要内容</p>]]>";
  assert.equal(sanitizeText(dirty), "Hello & World — 测试摘要内容");
  assert.equal(sanitizeText(dirty, 10), "Hello & W…");
});

test("normalizeExternalUrl only allows http and https URLs", () => {
  assert.equal(
    normalizeExternalUrl("/posts/1", "https://poteto.fyi/"),
    "https://poteto.fyi/posts/1",
  );
  assert.equal(normalizeExternalUrl("javascript:alert(1)"), "");
  assert.equal(normalizeExternalUrl("data:text/html,<h1>x</h1>"), "");
});

test("extractDateFromUrl parses /YYYY/MM/DD/ path dates as fallback", () => {
  assert.equal(
    extractDateFromUrl(
      "https://tech.meituan.com/2026/12/10/Agent-Ontology-in-meituan.html",
    ),
    "2026-12-10T00:00:00.000Z",
  );
  assert.equal(extractDateFromUrl("https://example.com/posts/no-date"), "");
});

test("parseFeedXml parses RSS 2.0 items, strips HTML, dedupes, and sorts newest first", () => {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0">
    <channel>
      <title>Demo Feed</title>
      <item>
        <title>Older Post</title>
        <link>https://example.com/2026/11/01/older</link>
        <description><![CDATA[<p>Older &amp; valid</p>]]></description>
      </item>
      <item>
        <title>Newer Post</title>
        <link>https://example.com/newer</link>
        <pubDate>Sun, 06 Dec 2026 00:00:00 GMT</pubDate>
        <description>&lt;p&gt;Newer summary&lt;/p&gt;</description>
      </item>
      <item>
        <title>Duplicate Newer</title>
        <link>https://example.com/newer</link>
        <pubDate>Sun, 06 Dec 2026 00:00:00 GMT</pubDate>
      </item>
      <item>
        <title>Malicious</title>
        <link>javascript:alert(1)</link>
        <pubDate>Mon, 07 Dec 2026 00:00:00 GMT</pubDate>
      </item>
    </channel>
  </rss>`;

  const source = {
    id: "demo",
    name: "Demo",
    category: "AI 工程",
    siteUrl: "https://example.com/",
    feedUrl: "https://example.com/feed.xml",
    language: "zh",
  };

  const items = parseFeedXml(xml, source);
  assert.equal(items.length, 2);
  assert.equal(items[0].title, "Newer Post");
  assert.equal(items[0].publishedAt, "2026-12-06T00:00:00.000Z");
  assert.equal(items[0].summary, "Newer summary");
  assert.equal(items[1].title, "Older Post");
  assert.equal(items[1].publishedAt, "2026-11-01T00:00:00.000Z");
});

test("parseFeedXml parses Atom 1.0 alternate links and trims duplicated leading title", () => {
  const atom = `<?xml version="1.0" encoding="utf-8"?>
  <feed xmlns="http://www.w3.org/2005/Atom">
    <title>Atom Feed</title>
    <entry>
      <id>tag:example.com,2026:1</id>
      <title>Agent Harness Notes</title>
      <link rel="self" href="https://example.com/atom/1"/>
      <link rel="alternate" type="text/html" href="https://example.com/posts/1"/>
      <published>2026-12-20T08:00:00Z</published>
      <summary type="html">&lt;p&gt;Agent Harness Notes: Deep dive into eval loops.&lt;/p&gt;</summary>
    </entry>
  </feed>`;

  const source = {
    id: "atom-demo",
    name: "Atom Demo",
    category: "AI 工程",
    siteUrl: "https://example.com/",
    feedUrl: "https://example.com/feed.atom",
    language: "en",
  };

  const items = parseFeedXml(atom, source);
  assert.equal(items.length, 1);
  assert.equal(items[0].link, "https://example.com/posts/1");
  assert.equal(items[0].summary, "Deep dive into eval loops.");
});

test("mergeFeedSnapshot skips initial noise, detects deltas, and preserves stale sources on failure", () => {
  const sourceConfigs = [
    {
      id: "poteto-fyi",
      name: "poteto.fyi",
      category: "AI 工程",
      siteUrl: "https://poteto.fyi/",
      feedUrl: "https://poteto.fyi/feed.xml",
      notify: true,
    },
    {
      id: "noisy-source",
      name: "Noisy",
      category: "AI 工程",
      siteUrl: "https://noisy.example/",
      feedUrl: "https://noisy.example/feed.xml",
      notify: false,
    },
  ];

  const basePotetoItem = {
    id: "poteto-fyi::1",
    sourceId: "poteto-fyi",
    sourceName: "poteto.fyi",
    category: "AI 工程",
    language: "zh",
    title: "旧文章",
    link: "https://poteto.fyi/old",
    publishedAt: "2026-12-01T00:00:00.000Z",
    summary: "旧摘要",
  };
  const baseNoisyItem = {
    id: "noisy-source::1",
    sourceId: "noisy-source",
    sourceName: "Noisy",
    category: "AI 工程",
    language: "en",
    title: "Old Noisy",
    link: "https://noisy.example/old",
    publishedAt: "2026-12-02T00:00:00.000Z",
    summary: "Old summary",
  };

  // 首次同步：无历史基线，不应产生刷屏提醒
  const initial = mergeFeedSnapshot({
    previousData: null,
    sourceConfigs,
    fetchResults: [
      { sourceId: "poteto-fyi", ok: true, items: [basePotetoItem] },
      { sourceId: "noisy-source", ok: true, items: [baseNoisyItem] },
    ],
    nowIso: "2026-12-10T00:00:00.000Z",
  });

  assert.equal(initial.newItems.length, 0);
  assert.equal(initial.notifyNewItems.length, 0);
  assert.equal(initial.data.items.length, 2);

  // 第二次同步：poteto 新增一篇，noisy 抓取失败 -> poteto 触发提醒，noisy 回退为 stale 并保留旧数据
  const freshPotetoItem = {
    ...basePotetoItem,
    id: "poteto-fyi::2",
    title: "新文章",
    link: "https://poteto.fyi/new",
    publishedAt: "2026-12-20T00:00:00.000Z",
    summary: "新摘要",
  };

  const next = mergeFeedSnapshot({
    previousData: initial.data,
    sourceConfigs,
    fetchResults: [
      {
        sourceId: "poteto-fyi",
        ok: true,
        items: [freshPotetoItem, basePotetoItem],
      },
      {
        sourceId: "noisy-source",
        ok: false,
        error: "HTTP 503",
        items: [],
      },
    ],
    nowIso: "2026-12-24T01:00:00.000Z",
  });

  assert.equal(next.newItems.length, 1);
  assert.equal(next.notifyNewItems.length, 1);
  assert.equal(next.notifyNewItems[0].title, "新文章");

  const staleSource = next.data.sources.find((s) => s.id === "noisy-source");
  assert.equal(staleSource.status, "stale");
  assert.equal(staleSource.itemCount, 1);
  assert.equal(
    next.data.items.some((i) => i.link === "https://noisy.example/old"),
    true,
  );
});

test("mergeFeedSnapshot archives historical items beyond the feed sliding window and respects archive cap", () => {
  const sourceConfigs = [
    {
      id: "spring-blog",
      name: "Spring Blog",
      category: "Java 生态",
      siteUrl: "https://spring.io/blog",
      feedUrl: "https://spring.io/blog.atom",
      maxArchiveItems: 3,
      notify: true,
    },
  ];

  const mkItem = (n, date) => ({
    id: `spring-blog::${n}`,
    sourceId: "spring-blog",
    sourceName: "Spring Blog",
    category: "Java 生态",
    language: "en",
    title: `Post ${n}`,
    link: `https://spring.io/blog/${n}`,
    publishedAt: date,
    summary: `Summary ${n}`,
  });

  const step1 = mergeFeedSnapshot({
    previousData: null,
    sourceConfigs,
    fetchResults: [
      {
        sourceId: "spring-blog",
        ok: true,
        items: [
          mkItem(2, "2026-12-02T00:00:00.000Z"),
          mkItem(1, "2026-12-01T00:00:00.000Z"),
        ],
      },
    ],
    nowIso: "2026-12-02T01:00:00.000Z",
  });

  // 源站滑窗只返回最新 2 篇（Post 4、Post 3），Post 2 应被增量归档保留，Post 1 超出 maxArchiveItems=3 被淘汰
  const step2 = mergeFeedSnapshot({
    previousData: step1.data,
    sourceConfigs,
    fetchResults: [
      {
        sourceId: "spring-blog",
        ok: true,
        items: [
          mkItem(4, "2026-12-04T00:00:00.000Z"),
          mkItem(3, "2026-12-03T00:00:00.000Z"),
        ],
      },
    ],
    nowIso: "2026-12-04T01:00:00.000Z",
  });

  assert.equal(step2.newItems.length, 2);
  assert.deepEqual(
    step2.data.items.map((i) => i.title),
    ["Post 4", "Post 3", "Post 2"],
  );
});

test("mergeFeedSnapshot resets baseline cleanly when a source changes its feedUrl", () => {
  const prev = {
    updatedAt: "2026-12-01T00:00:00.000Z",
    sources: [
      {
        id: "simon-willison",
        name: "Simon Willison",
        category: "AI 工程",
        siteUrl: "https://simonwillison.net/",
        feedUrl: "https://simonwillison.net/atom/everything/",
        itemCount: 1,
        status: "ok",
        lastFetchedAt: "2026-12-01T00:00:00.000Z",
      },
    ],
    items: [
      {
        id: "simon-willison::old-everything",
        sourceId: "simon-willison",
        sourceName: "Simon Willison",
        category: "AI 工程",
        language: "en",
        title: "Linklog Item",
        link: "https://simonwillison.net/old-linklog",
        publishedAt: "2026-12-01T00:00:00.000Z",
        summary: "Old linklog",
      },
    ],
  };

  const switched = mergeFeedSnapshot({
    previousData: prev,
    sourceConfigs: [
      {
        id: "simon-willison",
        name: "Simon Willison",
        category: "AI 工程",
        siteUrl: "https://simonwillison.net/",
        feedUrl: "https://simonwillison.net/atom/entries/",
        notify: true,
      },
    ],
    fetchResults: [
      {
        sourceId: "simon-willison",
        ok: true,
        items: [
          {
            id: "simon-willison::entry-1",
            sourceId: "simon-willison",
            sourceName: "Simon Willison",
            category: "AI 工程",
            language: "en",
            title: "Deep Entry",
            link: "https://simonwillison.net/deep-entry",
            publishedAt: "2026-12-10T00:00:00.000Z",
            summary: "Long essay",
          },
        ],
      },
    ],
    nowIso: "2026-12-24T01:00:00.000Z",
  });

  assert.equal(switched.newItems.length, 0);
  assert.deepEqual(
    switched.data.items.map((i) => i.title),
    ["Deep Entry"],
  );
});

test("renderDigestIssue generates checklist markdown grouped by source", () => {
  assert.equal(
    renderDigestIssue({ newItems: [], updatedAt: "2026-12-24T01:00:00.000Z" }),
    null,
  );

  const digest = renderDigestIssue({
    newItems: [
      {
        sourceName: "poteto.fyi",
        category: "AI 工程",
        title: "[新] Agent 提示词",
        link: "https://poteto.fyi/new",
        publishedAt: "2026-12-24T00:00:00.000Z",
        summary: "一句话摘要",
      },
    ],
    updatedAt: "2026-12-24T01:00:00.000Z",
  });

  assert.match(digest.title, /\[RSS 雷达\] 2026-12-24 发现 1 篇新动态/);
  assert.match(digest.body, /### poteto\.fyi（AI 工程，1 篇）/);
  assert.match(
    digest.body,
    /- \[ \] \[\\\[新\\\] Agent 提示词\]\(https:\/\/poteto\.fyi\/new\)/,
  );
  assert.match(digest.body, /> 一句话摘要/);
});

test("repository RSS sources config, snapshot data, and aggregator page are wired correctly", () => {
  const configPath = path.join(repoRoot, "src/.vuepress/rss-sources.json");
  const dataPath = path.join(repoRoot, "src/.vuepress/data/rss-feed-data.json");
  const pagePath = path.join(repoRoot, "src/feeds/README.md");
  const navbarPath = path.join(repoRoot, "src/.vuepress/navbar.ts");

  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  assert.doesNotThrow(() => validateSourceConfig(config));
  assert.ok(
    config.sources.some((s) => s.feedUrl === "https://poteto.fyi/feed.xml"),
    "rss-sources.json should include https://poteto.fyi/feed.xml",
  );

  const snapshot = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  assert.ok(Array.isArray(snapshot.sources) && snapshot.sources.length > 0);
  assert.ok(Array.isArray(snapshot.items) && snapshot.items.length > 0);

  assert.equal(fs.existsSync(pagePath), true);
  assert.match(fs.readFileSync(navbarPath, "utf8"), /\/feeds\//);
});
