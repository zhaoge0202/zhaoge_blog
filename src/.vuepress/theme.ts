import { getDirname, path } from "vuepress/utils";
import { hopeTheme } from "vuepress-theme-hope";
import navbar from "./navbar.js";
import sidebar from "./sidebar.js";
import {
  applySeoJsonLd,
  buildSeoDescription,
  siteBase,
  defaultOgImage,
} from "./seo.js";

const __dirname = getDirname(import.meta.url);
const hostname = process.env.VUEPRESS_HOSTNAME || "https://zhaoge.si/";
const authorName = "zhaoge";
const toSlimsearchFieldValue = (
  value: unknown,
): string | string[] | undefined => {
  if (typeof value === "string") return value;

  if (Array.isArray(value)) {
    const strings = value.filter(
      (item): item is string => typeof item === "string",
    );

    return strings.length > 0 ? strings : undefined;
  }

  return undefined;
};

export default hopeTheme({
  hostname,
  logo: "https://media.zhaoge.si/blog/2026/07/30/20260730-v001-favicon-zg.svg",
  favicon:
    "https://media.zhaoge.si/blog/2026/07/30/20260730-v001-favicon-zg.svg",
  author: {
    name: authorName,
  },
  repo: "https://github.com/zhaoge0202/zhaoge_blog",
  docsDir: "src",
  navbar,
  navbarLayout: {
    start: ["Brand"],
    center: ["ResponsiveNavbarLinks"],
    end: ["Language", "Repo", "Outlook", "Search"],
  },
  sidebar,
  hideSiteNameOnMobile: false,
  pure: true,
  focus: false,
  darkmode: "toggle",
  breadcrumb: true,
  lastUpdated: true,
  contributors: false,
  editLink: false,
  print: false,
  displayFooter: true,
  footer:
    '<a href="/roadmap/">学习路线</a> · <a href="/feeds/">订阅动态</a> · <a href="/about-the-author/">关于作者</a> · <a href="/rss.xml">RSS</a>',
  copyright: "拾级 · 持续校验与修订的后端知识库",
  pageInfo: ["Date", "Category", "Tag", "ReadingTime"],
  blog: {
    intro: "/about-the-author/",
    medias: {
      Github: "https://github.com/zhaoge0202",
      Email: "mailto:zhaoge0202@gmail.com",
      RSS: `${hostname.replace(/\/$/, "")}${siteBase}rss.xml`,
    },
  },
  markdown: {
    align: true,
    attrs: true,
    codeTabs: true,
    mermaid: true,
    gfm: true,
    mark: true,
    spoiler: true,
    sub: true,
    sup: true,
    tabs: true,
    include: {
      resolvePath: (file, cwd) => {
        if (file.startsWith("@")) {
          return path.resolve(
            __dirname,
            "../snippets",
            file.replace("@", "./"),
          );
        }

        const includeBaseDir = cwd ?? __dirname;
        return path.resolve(includeBaseDir, file);
      },
    },
    tasklist: true,
  },
  plugins: {
    blog: true,
    feed: {
      atom: true,
      json: true,
      rss: true,
    },
    icon: {
      assets: "iconify",
    },
    photoSwipe: false,
    slimsearch: {
      // 关闭输入联想。开启时建议框作为 root 组件每页挂载、onMounted 即创建 2.6MB 搜索 worker，
      // 拖累首屏 LCP；关闭后 worker 改由 SearchResult 懒加载 chunk 在用户真正打开搜索时才创建，
      // 全文搜索能力不受影响（仍按输入实时返回结果）。
      suggestion: false,
      // 注意：搜索索引的字段裁剪与中文分词修复不能在插件选项里做。
      // 插件把 `fields: ["h","t","c"]` 硬编码在 indexOptions 展开之后，此处配 indexOptions 会被覆盖。
      // 实际处理在 scripts/optimize-search-worker.mjs（build 后处理 worker 产物）：
      //   - 删掉正文(t)倒排，term 18611 -> 3918，worker 10MB -> 2.3MB（gzip 3.09MB -> 0.77MB）
      //   - 注入与索引端一致的 Intl.Segmenter 分词，修复中文双字以上词搜不到的问题
      // 需要保留正文召回时用 `SEARCH_INDEX_CONTENT=1 npm run build`。
      customFields: [
        {
          getter: (page) => toSlimsearchFieldValue(page.frontmatter.category),
          formatter: "分类: $content",
        },
        {
          getter: (page) => toSlimsearchFieldValue(page.frontmatter.tag),
          formatter: "标签: $content",
        },
      ],
    },
    seo: {
      canonical: `${hostname.replace(/\/$/, "")}${siteBase}`.replace(/\/$/, ""),
      ogp: (ogp, page) => {
        const image = ogp["og:image"] || defaultOgImage;

        return {
          ...ogp,
          "og:description": buildSeoDescription(page),
          "og:image": image,
          ...(ogp["og:image"]
            ? {}
            : { "og:image:width": "1200", "og:image:height": "630" }),
        };
      },
      jsonLd: (jsonLD, page) => ({
        ...jsonLD,
        description: buildSeoDescription(page),
      }),
      customHead: (head, page) => {
        applySeoJsonLd(head, page, hostname, authorName);
      },
    },
  },
});
