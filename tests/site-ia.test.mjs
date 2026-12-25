import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import {
  MANIFEST_RELATIVE_PATH,
  collectPublishedMarkdown,
  readContentManifest,
} from "../scripts/lib/content-inventory.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

const read = (relativePath) =>
  fs.readFileSync(path.join(repoRoot, relativePath), "utf8");

const exists = (relativePath) =>
  fs.existsSync(path.join(repoRoot, relativePath));

const readJson = (relativePath) => JSON.parse(read(relativePath));

const sidebarVirtualRoutes = new Set([
  "/category/",
  "/tag/",
  "/article/",
  "/timeline/",
  "/star/",
]);

const markdownFrontmatterFields = [
  "title",
  "description",
  "breadcrumb",
  "article",
  "editLink",
  "category",
  "tag",
];

const posixJoin = (...parts) =>
  parts.join("/").replace(/\/+/g, "/").replace(/^\.\//, "");

const trimSlashes = (value) => value.replace(/^\/+|\/+$/g, "");

const collectMarkdownFiles = (dir) => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const absolutePath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if ([".vuepress", "node_modules", "dist", "private"].includes(entry.name))
        continue;
      files.push(...collectMarkdownFiles(absolutePath));
      continue;
    }

    if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(
        path.relative(repoRoot, absolutePath).replaceAll(path.sep, "/"),
      );
    }
  }

  return files.sort();
};

const parseFrontmatter = (content) => {
  if (!content.startsWith("---\n")) return {};

  const end = content.indexOf("\n---", 4);
  if (end === -1) return {};

  const frontmatter = {};
  const lines = content.slice(4, end).split("\n");
  const parseInlineObject = (value) => {
    const objectValue = {};
    const pairPattern = /(\w+):\s*(?:"([^"]*)"|'([^']*)'|([^,}]+))/g;
    let match;

    while ((match = pairPattern.exec(value)) !== null) {
      objectValue[match[1]] = (match[2] ?? match[3] ?? match[4]).trim();
    }

    return objectValue;
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const match = line.match(/^([A-Za-z][\w-]*):(?:\s*(.*))?$/);
    if (!match) continue;

    const [, key, rawValue = ""] = match;
    const value = rawValue.trim();

    if (value === "") {
      if (lines[index + 1]?.match(/^\s+-\s+/)) {
        const values = [];

        while (lines[index + 1]?.match(/^\s+-\s+/)) {
          index += 1;
          values.push(
            lines[index]
              .replace(/^\s+-\s+/, "")
              .trim()
              .replace(/^["']|["']$/g, ""),
          );
        }

        frontmatter[key] = values;
        continue;
      }

      if (lines[index + 1]?.match(/^\s+\w+:/)) {
        const values = {};

        while (lines[index + 1]?.match(/^\s+\w+:/)) {
          index += 1;
          const nested = lines[index].match(/^\s+(\w+):\s*(.*)$/);
          if (nested) {
            values[nested[1]] = nested[2].trim().replace(/^["']|["']$/g, "");
          }
        }

        frontmatter[key] = values;
        continue;
      }

      if (lines[index + 1]?.match(/^\s+\{/)) {
        // prettier 会把 `key:` 换行后的对象压成单行内联（`  { ... }`），
        // 也可能完全展开成多行。两种都要认，否则会把后续字段吞进来。
        if (lines[index + 1].match(/^\s+\{.*\}\s*$/)) {
          index += 1;
          frontmatter[key] = parseInlineObject(lines[index].trim());
          continue;
        }

        const objectLines = [];

        while (lines[index + 1] && !lines[index + 1].match(/^\s*\}\s*$/)) {
          index += 1;
          objectLines.push(lines[index].trim());
        }

        if (lines[index + 1]?.match(/^\s*\}\s*$/)) index += 1;

        frontmatter[key] = parseInlineObject(objectLines.join(" "));
        continue;
      }
    }

    if (value.startsWith("{") && value.endsWith("}")) {
      frontmatter[key] = parseInlineObject(value);
      continue;
    }

    frontmatter[key] = value.replace(/^["']|["']$/g, "");
  }

  return frontmatter;
};

const loadSidebar = async () => {
  const sidebarEntry = path.join(repoRoot, "src/.vuepress/sidebar.ts");
  const result = await build({
    entryPoints: [sidebarEntry],
    bundle: true,
    write: false,
    format: "esm",
    platform: "node",
  });
  const code = result.outputFiles[0].text;
  const encoded = Buffer.from(code).toString("base64");
  const module = await import(`data:text/javascript;base64,${encoded}`);

  return module.default;
};

const resolveSidebarLink = (basePath, prefix, value) => {
  const link = typeof value === "string" ? value : value.link;

  if (link === undefined || /^(?:https?:)?\/\//.test(link)) return undefined;

  const withoutHash = link.split("#")[0];
  if (!withoutHash) {
    return `src/${posixJoin(trimSlashes(basePath), prefix)}README.md`;
  }

  if (withoutHash.endsWith(".html")) {
    const pagePath = `src/${trimSlashes(withoutHash).replace(/\.html$/, ".md")}`;
    const indexPath = `src/${trimSlashes(withoutHash).replace(
      /\.html$/,
      "/README.md",
    )}`;

    return exists(pagePath) ? pagePath : indexPath;
  }

  if (withoutHash.endsWith(".md")) {
    return `src/${trimSlashes(withoutHash)}`;
  }

  const route = withoutHash.startsWith("/")
    ? trimSlashes(withoutHash)
    : posixJoin(trimSlashes(basePath), prefix, withoutHash);

  return withoutHash.endsWith("/")
    ? `src/${route}/README.md`
    : `src/${route}.md`;
};

const collectSidebarReferences = (sidebar) => {
  const references = [];

  const walk = (basePath, items, prefix = "") => {
    for (const item of items) {
      if (typeof item === "string") {
        const relativePath = resolveSidebarLink(basePath, prefix, item);
        if (relativePath) references.push(relativePath);
        continue;
      }

      if (!item || typeof item !== "object") continue;

      const relativePath = resolveSidebarLink(basePath, prefix, item);
      if (relativePath) references.push(relativePath);

      if (Array.isArray(item.children)) {
        walk(basePath, item.children, posixJoin(prefix, item.prefix ?? ""));
      }
    }
  };

  for (const [basePath, items] of Object.entries(sidebar)) {
    if (sidebarVirtualRoutes.has(basePath)) continue;
    walk(basePath, items);
  }

  // src/private/ 是本地私有笔记（已 gitignore），线上不发布，
  // 因此不纳入 sidebar 可达性、frontmatter 与 prev/next 链路的校验范围。
  return [...new Set(references)]
    .filter((relativePath) => !relativePath.startsWith("src/private/"))
    .sort();
};

const resolveSiteLink = (fromRelativePath, link) => {
  if (!link || /^(?:https?:)?\/\//.test(link) || link.startsWith("mailto:")) {
    return undefined;
  }

  const withoutHash = link.split("#")[0];
  if (!withoutHash) return undefined;

  if (withoutHash.endsWith(".html")) {
    const pagePath = `src/${trimSlashes(withoutHash).replace(/\.html$/, ".md")}`;
    const indexPath = `src/${trimSlashes(withoutHash).replace(
      /\.html$/,
      "/README.md",
    )}`;

    return exists(pagePath) ? pagePath : indexPath;
  }

  if (withoutHash.startsWith("/")) {
    const route = trimSlashes(withoutHash);
    if (route.endsWith(".html")) {
      const pagePath = `src/${route.replace(/\.html$/, ".md")}`;
      const indexPath = `src/${route.replace(/\.html$/, "/README.md")}`;

      return exists(pagePath) ? pagePath : indexPath;
    }

    return withoutHash.endsWith("/")
      ? `src/${route}/README.md`
      : `src/${route.replace(/\.md$/, "")}.md`;
  }

  const fromDir = path.posix.dirname(fromRelativePath);
  const route = path.posix.normalize(path.posix.join(fromDir, withoutHash));

  return route.endsWith("/")
    ? `${route}README.md`
    : route.replace(/\.html$/, ".md");
};

test("navbar exposes domain-first knowledge sections and a separate blog entry", () => {
  const navbar = read("src/.vuepress/navbar.ts");

  for (const label of [
    "面试准备",
    "Java",
    "数据库",
    "系统设计",
    "工具实践",
    "博客",
  ]) {
    assert.match(navbar, new RegExp(label));
  }

  for (const legacyLabel of ["专题", "题库", "心路历程"]) {
    assert.doesNotMatch(navbar, new RegExp(legacyLabel));
  }
});

test("desktop navbar expands the mobile More group via ResponsiveNavbarLinks", () => {
  const navbar = read("src/.vuepress/navbar.ts");
  const theme = read("src/.vuepress/theme.ts");
  const client = read("src/.vuepress/client.ts");

  assert.match(navbar, /text:\s*"更多"/);
  assert.equal(
    exists("src/.vuepress/components/ResponsiveNavbarLinks.vue"),
    true,
  );
  assert.match(theme, /navbarLayout:\s*\{/);
  assert.match(theme, /center:\s*\["ResponsiveNavbarLinks"\]/);
  assert.match(
    client,
    /app\.component\("ResponsiveNavbarLinks",\s*ResponsiveNavbarLinks\)/,
  );
});

test("new domain entry pages exist", () => {
  for (const relativePath of [
    "src/interview-preparation/README.md",
    "src/java/README.md",
    "src/database/README.md",
    "src/system-design/README.md",
    "src/tools/README.md",
    "src/blog/README.md",
  ]) {
    assert.equal(exists(relativePath), true, `${relativePath} should exist`);
  }
});

test("published markdown inventory matches the committed manifest", () => {
  const actual = collectPublishedMarkdown(repoRoot);
  const expected = readContentManifest(repoRoot);

  const actualSet = new Set(actual);
  const expectedSet = new Set(expected);

  const added = actual.filter((file) => !expectedSet.has(file));
  const removed = expected.filter((file) => !actualSet.has(file));

  const hint = `内容清单已过期，请运行 \`npm run manifest:update\` 刷新 ${MANIFEST_RELATIVE_PATH}`;

  assert.deepEqual(
    added,
    [],
    `${hint}\n新增但未登记的笔记：\n${added.join("\n")}`,
  );
  assert.deepEqual(
    removed,
    [],
    `${hint}\n清单中存在但文件已消失：\n${removed.join("\n")}`,
  );
});

test("sidebar is modularized behind the stable compatibility entry", () => {
  const sidebarEntry = read("src/.vuepress/sidebar.ts");
  const sidebarIndex = read("src/.vuepress/sidebar/index.ts");

  assert.match(
    sidebarEntry,
    /export \{ default \} from "\.\/sidebar\/index\.js"/,
  );
  assert.match(sidebarIndex, /knowledgeSidebar/);
  assert.match(sidebarIndex, /navigationSidebar/);
  assert.equal(exists("src/.vuepress/sidebar/knowledge.ts"), true);
  assert.equal(exists("src/.vuepress/sidebar/navigation.ts"), true);
});

test("sidebar references resolve to existing markdown files", async () => {
  const sidebar = await loadSidebar();
  const references = collectSidebarReferences(sidebar);

  assert.ok(
    references.includes("src/java/concurrent/java-concurrency-thread-pool.md"),
  );
  assert.ok(references.includes("src/database/mysql/mysql-locks.md"));
  assert.ok(
    references.includes("src/database/redis/redis-cache-consistency.md"),
  );
  assert.ok(
    references.includes(
      "src/high-availability/high-availability-rate-limiting.md",
    ),
  );
  assert.ok(
    references.includes(
      "src/high-performance/high-performance-mq-selection.md",
    ),
  );
  assert.ok(references.includes("src/database/sql/sql-window-functions.md"));
  assert.ok(references.includes("src/database/elasticsearch/es-query-dsl.md"));
  assert.ok(references.includes("src/database/mongodb/mongodb-data-model.md"));

  for (const relativePath of references) {
    assert.equal(exists(relativePath), true, `${relativePath} should exist`);
  }
});

test("public markdown files are discoverable from sidebar", async () => {
  const sidebar = await loadSidebar();
  const references = new Set(collectSidebarReferences(sidebar));
  const allowedOrphans = new Set([
    "src/README.md",
    "src/database/mysql/_article-footer.snippet.md",
    "src/distributed-system/_article-footer.snippet.md",
  ]);
  const markdownFiles = collectMarkdownFiles(path.join(repoRoot, "src"));

  for (const relativePath of markdownFiles) {
    if (allowedOrphans.has(relativePath)) continue;
    assert.equal(
      references.has(relativePath),
      true,
      `${relativePath} should be reachable from sidebar`,
    );
  }
});

test("sidebar article frontmatter keeps required note fields", async () => {
  const sidebar = await loadSidebar();
  const references = collectSidebarReferences(sidebar).filter(
    (relativePath) =>
      !relativePath.endsWith("/README.md") &&
      !relativePath.startsWith("src/blog/"),
  );

  for (const relativePath of references) {
    const frontmatter = parseFrontmatter(read(relativePath));

    for (const field of markdownFrontmatterFields) {
      assert.ok(
        Object.hasOwn(frontmatter, field),
        `${relativePath} frontmatter should include ${field}`,
      );
    }

    assert.equal(
      Array.isArray(frontmatter.category),
      true,
      `${relativePath} category should be a YAML array`,
    );
    assert.equal(
      Array.isArray(frontmatter.tag),
      true,
      `${relativePath} tag should be a YAML array`,
    );
  }
});

test("article prev and next links point to existing markdown files", async () => {
  const sidebar = await loadSidebar();
  const references = collectSidebarReferences(sidebar).filter(
    (relativePath) =>
      !relativePath.endsWith("/README.md") &&
      !relativePath.startsWith("src/blog/"),
  );

  for (const relativePath of references) {
    const frontmatter = parseFrontmatter(read(relativePath));

    for (const field of ["prev", "next"]) {
      assert.ok(
        frontmatter[field]?.link,
        `${relativePath} frontmatter should include ${field}.link`,
      );
      assert.equal(
        typeof frontmatter[field].link,
        "string",
        `${relativePath} frontmatter ${field}.link should be a string`,
      );

      const target = resolveSiteLink(relativePath, frontmatter[field].link);
      assert.equal(
        exists(target),
        true,
        `${relativePath} ${field}.link should resolve to ${target}`,
      );
    }
  }
});

test("adjacent article prev/next links stay bidirectionally consistent", async () => {
  const sidebar = await loadSidebar();
  const references = collectSidebarReferences(sidebar).filter(
    (relativePath) => !relativePath.startsWith("src/blog/"),
  );

  // 把仓库相对路径映射成站点 route（README -> 目录路径，其余 -> .html）
  const toRoute = (relativePath) => {
    const withoutSrc = relativePath.replace(/^src\//, "/");
    return withoutSrc.endsWith("/README.md")
      ? withoutSrc.replace(/README\.md$/, "")
      : withoutSrc.replace(/\.md$/, ".html");
  };
  const routeToPath = (link) => resolveSiteLink("src/x.md", link);

  const nextOf = new Map();
  const prevOf = new Map();
  for (const relativePath of references) {
    const frontmatter = parseFrontmatter(read(relativePath));
    const route = toRoute(relativePath);
    if (frontmatter.next?.link) nextOf.set(route, frontmatter.next.link);
    if (frontmatter.prev?.link) prevOf.set(route, frontmatter.prev.link);
  }

  // 只校验「文章 -> 文章」的相邻对（两端都是 .html）：这类必须严格双向对称，
  // A.next 指向 B，则 B.prev 必须指回 A。指向/来自专题 README 的接驳链不在此列。
  for (const [routeA, nextLink] of nextOf) {
    if (!routeA.endsWith(".html")) continue;
    const nextPath = routeToPath(nextLink);
    if (!nextPath || !nextPath.endsWith(".md")) continue;
    if (nextPath.endsWith("/README.md")) continue;

    const bRoute = toRoute(nextPath);
    const bPrev = prevOf.get(bRoute);
    assert.ok(bPrev, `${bRoute} 应有 prev（因为 ${routeA} 的 next 指向它）`);
    const bPrevPath = routeToPath(bPrev);
    assert.equal(
      toRoute(bPrevPath),
      routeA,
      `prev/next 链断裂：${routeA} 的 next 指向 ${bRoute}，但 ${bRoute} 的 prev 指向 ${toRoute(bPrevPath)}`,
    );
  }
});

test("home page links point to new domain and blog entries instead of legacy sections", () => {
  const home = read("src/README.md");

  for (const link of [
    "/interview-preparation/",
    "/java/",
    "/database/",
    "/blog/",
  ]) {
    assert.match(home, new RegExp(link.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }

  for (const legacyLink of ["/topics/", "/questions/", "/journey/"]) {
    assert.doesNotMatch(
      home,
      new RegExp(legacyLink.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
    );
  }
});

test("theme overrides slimsearch custom fields with plain string formatters", () => {
  const theme = read("src/.vuepress/theme.ts");

  assert.doesNotMatch(theme, /search:\s*false/);
  assert.match(theme, /slimsearch:\s*\{/);
  assert.match(theme, /customFields:\s*\[/);
  assert.match(theme, /const toSlimsearchFieldValue =/);
  assert.match(
    theme,
    /getter:\s*\(page\)\s*=>\s*toSlimsearchFieldValue\(page\.frontmatter\.category\)/,
  );
  assert.match(
    theme,
    /getter:\s*\(page\)\s*=>\s*toSlimsearchFieldValue\(page\.frontmatter\.tag\)/,
  );
  assert.match(theme, /formatter:\s*"分类: \$content"/);
  assert.match(theme, /formatter:\s*"标签: \$content"/);
});

test("theme config enables richer markdown and blog intro capabilities", () => {
  const theme = read("src/.vuepress/theme.ts");

  for (const snippet of [
    "codeTabs: true",
    "mermaid: true",
    "gfm: true",
    "tasklist: true",
    'intro: "/about-the-author/"',
    "medias:",
  ]) {
    assert.match(
      theme,
      new RegExp(snippet.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
    );
  }

  assert.match(theme, /include:\s*\{/);
  assert.match(theme, /const includeBaseDir = cwd \?\? __dirname/);
  assert.match(theme, /return path\.resolve\(includeBaseDir, file\)/);
});

test("site config and theme expose SEO and JSON-LD hooks", () => {
  const theme = read("src/.vuepress/theme.ts");
  const config = read("src/.vuepress/config.ts");

  assert.match(theme, /seo:\s*\{/);
  assert.match(theme, /canonical:/);
  assert.match(theme, /jsonLd:/);
  assert.match(theme, /customHead:/);
  assert.match(config, /mobile-web-app-capable/);
  assert.doesNotMatch(config, /apple-mobile-web-app-capable/);
});

test("about author page and immersive mode client files exist", () => {
  for (const relativePath of [
    "src/about-the-author/README.md",
    "src/.vuepress/client.ts",
    "src/.vuepress/components/DeferredLayoutToggle.vue",
  ]) {
    assert.equal(exists(relativePath), true, `${relativePath} should exist`);
  }

  const styles = read("src/.vuepress/styles/index.scss");
  assert.match(styles, /html\.layout-hidden/);
});

test("package manifest includes runtime support for search and mermaid features", () => {
  const pkg = readJson("package.json");

  assert.equal(
    pkg.devDependencies?.["@vuepress/plugin-slimsearch"] !== undefined,
    true,
    "package.json should include @vuepress/plugin-slimsearch",
  );
  assert.equal(
    pkg.devDependencies?.mermaid !== undefined ||
      pkg.dependencies?.mermaid !== undefined,
    true,
    "package.json should include mermaid",
  );
});

test("client enhancements keep lazy mermaid aliasing without duplicate component registration", () => {
  const client = read("src/.vuepress/client.ts");
  const config = read("src/.vuepress/config.ts");

  for (const snippet of [
    "ClickImagePreview",
    "router.onError",
    "CHUNK_LOAD_ERROR_PATTERN",
  ]) {
    assert.match(
      client,
      new RegExp(snippet.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
    );
  }

  assert.doesNotMatch(client, /app\.component\("Mermaid",\s*LazyMermaid\)/);
  assert.match(config, /realMermaidComponentPath/);
  assert.match(config, /lazyMermaidComponentPath/);
  assert.match(config, /"@site\/real-mermaid"/);

  for (const relativePath of [
    "src/.vuepress/components/ClickImagePreview.vue",
    "src/.vuepress/components/LazyMermaid.vue",
  ]) {
    assert.equal(exists(relativePath), true, `${relativePath} should exist`);
  }
});

test("search modal styles disable heavy backdrop blur and long open animations", () => {
  const styles = read("src/.vuepress/styles/index.scss");

  for (const snippet of [
    ".slimsearch-mask",
    "backdrop-filter: none",
    "-webkit-backdrop-filter: none",
    ".slimsearch-modal",
    "animation: none",
  ]) {
    assert.match(
      styles,
      new RegExp(snippet.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
    );
  }
});
