/**
 * scripts/link-blog-posts.mjs
 *
 * 把 `src/data/scenarios/**\/*.json` 里的场景与哨兵博客（bin4xin.github.io）
 * 的文章对应起来，为每个场景写入结构化的 `article` 字段：
 *
 *   "article": {
 *     "title":   "Apache Log4J2 RCE复现历程",
 *     "url":     "https://bin4xin.github.io/about/Apache-Log4j2-RCE-WalkThrough/",
 *     "path":    "_posts/about/Apache-Log4j2/2021-12-15-Apache-Log4j2-RCE-WalkThrough.md",
 *     "date":    "2021-12-15",
 *     "author":  "Bin4xin",
 *     "category":"about/Apache-Log4j2",
 *     "summary": "「Apache Log4j2」"
 *   }
 *
 * 同时把历史遗留、路径不准确的 `source` 字段统一改写成文章的真实仓库路径。
 *
 * 匹配策略（优先级从高到低）：
 *   1. EXPLICIT_MAP —— 人工确认过的映射（唯一权威来源）
 *   2. 旧 `source` 字段的 basename 精确匹配
 *   3. 旧 `source` 字段的 basename 模糊匹配（忽略大小写/中文/连字符差异）
 *
 * 运行方式：
 *   node scripts/link-blog-posts.mjs            # 写入
 *   node scripts/link-blog-posts.mjs --dry-run  # 只报告
 *   node scripts/link-blog-posts.mjs --report   # 报告未匹配的场景 + 未使用的文章
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src", "data", "scenarios");

const config = JSON.parse(
  fs.readFileSync(path.join(__dirname, "blog.config.json"), "utf-8")
);
const BLOG_REPO = config.repo;
const BASE_URL = config.baseUrl.replace(/\/+$/, "");
const POSTS_DIR = config.postsDir;
const RESEARCH_ROOT = config.researchRoot;

const DRY = process.argv.includes("--dry-run");
const REPORT = process.argv.includes("--report");

/**
 * 人工确认过的「场景 id → 文章在 _posts 下的相对路径」映射。
 * 键为场景 id（不含分类目录），值为相对 _posts 的路径。
 *
 * 多个场景可以指向同一篇文章 —— 例如 claude-code-dive 下的 13 个细分场景
 * 都来自《ai-cli》这篇 Claude Code 深度剖析文章。
 */
const EXPLICIT_MAP = {
  // ---- ai-cli ----
  "ai-cli/claude-code-zh-cn": "about/AI-CLI/2026-03-26-zh-cn.md",
  "ai-cli/claude-code-cve-2025-59828-65099":
    "about/AI-CLI/claude-code/2026-03-26-claude-code-CVE-2025-59828-and-CVE-2025-65099.md",

  // ---- Claude Code 深度剖析（13 个细分场景，均源自《ai-cli》）----
  "claude-code-dive/bootstrap": "about/AI-CLI/2026-03-26-zh-cn.md",
  "claude-code-dive/query-engine-loop": "about/AI-CLI/2026-03-26-zh-cn.md",
  "claude-code-dive/prompt-engineering": "about/AI-CLI/2026-03-26-zh-cn.md",
  "claude-code-dive/tool-architecture": "about/AI-CLI/2026-03-26-zh-cn.md",
  "claude-code-dive/shell-security": "about/AI-CLI/2026-03-26-zh-cn.md",
  "claude-code-dive/file-permissions": "about/AI-CLI/2026-03-26-zh-cn.md",
  "claude-code-dive/context-compression": "about/AI-CLI/2026-03-26-zh-cn.md",
  "claude-code-dive/mcp-protocol": "about/AI-CLI/2026-03-26-zh-cn.md",
  "claude-code-dive/plugin-ecosystem": "about/AI-CLI/2026-03-26-zh-cn.md",
  "claude-code-dive/multi-agent": "about/AI-CLI/2026-03-26-zh-cn.md",
  "claude-code-dive/cli-transport": "about/AI-CLI/2026-03-26-zh-cn.md",
  "claude-code-dive/production-patterns": "about/AI-CLI/2026-03-26-zh-cn.md",
  "claude-code-dive/hidden-features": "about/AI-CLI/2026-03-26-zh-cn.md",

  // ---- apache-log4j2 ----
  "apache-log4j2/log4j2-rce-walkthrough":
    "about/Apache-Log4j2/2021-12-15-Apache-Log4j2-RCE-WalkThrough.md",
  "apache-log4j2/log4j2-jdk-version-bypass":
    "about/Apache-Log4j2/2022-07-09-Apache-log4j2-affect-By-JDK-version-walkthrough.md",

  // ---- apereo-cas ----
  "apereo-cas/apereo-cas-rce": "about/Apereo-CAS/2022-06-06-Apereo-CAS-LessThan-4-2-x-RCE.md",

  // ---- binfiles ----
  "binfiles/router-firmware-extraction": "about/Binfiles/2021-07-08-Router-BinFile-Analysis.md",
  "binfiles/hikvision-config-decryption":
    "about/Binfiles/2021-06-29-Hikvision-BinConfigurationFiles-decrypter.md",

  // ---- burp ----
  "burp/burp-captcha-bypass": "about/2021-11-23-CAPTCHA-BYPASS-WALKTHROUGH.md",

  // ---- cobalt-strike ----
  "cobalt-strike/server-build": "about/CobaltStrike/2022-02-15-Cobalt-Stike-Server-build-walkthrough.md",
  "cobalt-strike/hidden-real-ip": "about/CobaltStrike/2022-02-19-Cobalt-Stike-hidden-true-ip.md",
  "cobalt-strike/beacon-bypass": "about/CobaltStrike/2022-02-24-Cobalt-Stike-beacon-bypass-walkthrough.md",

  // ---- code-audit ----
  "code-audit/java-dynamic-analysis": "about/code-audit/2020-12-30-Dynamic-analysis-of-java-framework-code.md",
  "code-audit/maven-build-errors": "about/code-audit/2021-03-10-ALL-mvn-build-errors.md",
  "code-audit/inspur-cluster-engine":
    "about/code-audit/2021-05-21-inspur-Cluster-Engine-V4.0-code-aduit-walkthrough.md",
  "code-audit/shiro-cve-2022-40664": "about/code-audit/2022-10-26-CVE-2022-40664-Research-Walkthrough.md",

  // ---- ctf ----
  "ctf/code-audit": "about/CTF/2021-07-27-CTF-Code-Audit-WalkThrough.md",
  "ctf/crypto": "about/CTF/2021-07-29-CTF-Crypto-WalkThrough.md",
  "ctf/misc": "about/CTF/2021-07-29-CTF-Misc-WalkThrough.md",
  "ctf/wangding-ctf-2022": "about/CTF/2022-09-07-WANGDINGCTF2022-Walkthrough.md",
  "ctf/2022-qiangwangbei-findit": "about/CTF/2022-09-21-2022-网鼎杯-玄武-WEB-FindIT.md",
  "ctf/2022-qiangwangbei-ezjava": "about/CTF/2022-11-05-2022-网鼎杯-玄武-WEB-ezJava.md",
  "ctf/2024-qiangwangbei": "about/CTF/2024-12-15-2024-网鼎杯-白虎-walkthrough.md",
  "ctf/pattern-password-marshmallow": "about/CTF/2025-02-18-Pattern-Password-in-Marshmallow.md",

  // ---- cve-polkit ----
  "cve-polkit/cve-2021-3560": "about/Polkit/2021-06-16-CVE-2021-3560-distributions.md",
  "cve-polkit/cve-2021-4034-pwnkit": "about/Polkit/2022-02-09-CVE-2021-4034-复现.md",

  // ---- deser-walkthrough ----
  "deser-walkthrough/shiro-deserialization": "about/Deser-Walkthrough/2020-05-18-ShiroDeser.md",
  "deser-walkthrough/java-deserialization-basics": "about/Deser-Walkthrough/2020-06-07-javaDeser.md",
  "deser-walkthrough/jrmp-gadget": "about/2021-06-30-JRMP-Gadget.md",
  "deser-walkthrough/shiro-memory-webshell":
    "about/2021-03-10-Research-on-Webshell-Attack-of-Shiro-Framework-Based-on-Memory.md",
  "deser-walkthrough/struts2-deser": "about/2020-11-07-Struts2Deser.md",

  // ---- gitlab ----
  "gitlab/cve-2020-10977-lfr": "about/Gitlab/2022-04-29-Gitlab-LFR-CVE-2020-10977.md",
  "gitlab/cve-2020-10977-rce": "about/Gitlab/2022-05-05-GitLab-CVE-2020-10977-RCE.md",
  "gitlab/cve-2021-22205-rce": "about/Gitlab/2022-05-18-Gitlab-RCE-with-snippet-function.md",

  // ---- jmreport ----
  "jmreport/code-execute-vuln": "about/JMReport/2024-08-01-JMReport-Code-Execute-Vuln.md",

  // ---- openlitespeed ----
  "openlitespeed/cve-2022-0072": "about/OpenliteSpeed/2022-11-23-openlitespeed-cve-vuln-walkthrough.md",

  // ---- phishing ----
  "phishing/harpoon-strategy": "about/鱼叉攻击策略/2022-05-16-Harpoon-strategy-attack-from-0-to-1.md",
  "phishing/harpoon-email-gateway": "about/鱼叉攻击策略/2022-05-17-Harpoon-strategy-attack-EmailGateway-usage.md",

  // ---- spring ----
  "spring-boot/heapdump-analysis": "about/spring/sping_boot/2020-11-24-SpringBoot-Memory-files-heapdump-Analysis.md",
  "spring-cloud/cve-2022-22947-gateway": "about/spring/spring_cloud/2022-03-15-CVE-2022-22947-Spring-Cloud-Gateway-RCE.md",

  // ---- sql-injection ----
  "sql-injection/oracle-analysis": "about/2020-10-29-SQL-INJECTION.md",

  // ---- todo-oa ----
  "todo-oa/tongda-oa-poc": "about/2021-05-19-ToDa-OA-VulnPoc-by-java-analysis.md",

  // ---- tools ----
  "tools/scylla-proxy-pool": "about/2021-06-04-Red-team-penetration-agent-pool-based-on-scylla.md",

  // ---- waf ----
  "waf/modsecurity-bypass": "about/WAF/2021-01-10-Modsec-WAF-bypass.md",
  "waf/cloudflare-deployment": "about/WAF/2021-07-22-WAF-developed-by-Grayscale-forwarding.md",

  // ---- wechat-miniapp-reverse ----
  "wechat-miniapp-reverse/beginner-cache-unpack":
    "about/wechat-miniapps/2026-01-26-wechat-miniapp-reverse-beginner-2026-full.md",
  "wechat-miniapp-reverse/frida-hook-crypto":
    "about/wechat-miniapps/2026-01-26-wechat-miniapp-reverse-intermediate-frida-hook-2026.md",
  "wechat-miniapp-reverse/killwxapkg-toolchain":
    "about/wechat-miniapps/2026-01-26-wechat-miniapp-reverse-advanced-toolchain-2026.md",
  "wechat-miniapp-reverse/bytecode-vm-bypass":
    "about/wechat-miniapps/2026-01-26-wechat-miniapp-reverse-expert-vm-bypass-2026.md",
  "wechat-miniapp-reverse/hardening-guide":
    "about/wechat-miniapps/2026-01-26-protect-wechat-miniapp-from-reverse-engineering-2026.md",
};

/* ------------------------------------------------------------------ */
/* 博客侧工具                                                          */
/* ------------------------------------------------------------------ */

/** 递归收集目录下所有 .md 文件 */
/**
 * 博客文章的正文扩展名。
 *
 * Jekyll 同时接受 `.md` 与 `.markdown`，哨兵博客里两种都有
 * （`blog/` 目录下有 43 篇 `.markdown`），只扫 `.md` 会漏掉一整批文章，
 * 导致「未引用文章」统计偏小、场景关联找不到最佳匹配。
 */
const ARTICLE_EXTENSIONS = [".md", ".markdown"];

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (ARTICLE_EXTENSIONS.some((ext) => entry.name.endsWith(ext))) acc.push(full);
  }
  return acc;
}

/** 去掉正文扩展名，得到纯文件名 */
function stripExtension(fileName) {
  for (const ext of ARTICLE_EXTENSIONS) {
    if (fileName.endsWith(ext)) return fileName.slice(0, -ext.length);
  }
  return fileName;
}

/**
 * 极简 YAML front-matter 解析（只处理 `key: value` 顶层键 + 顶层数组）。
 *
 * `categories` 在博客里写成 YAML 列表（`- blog`），这里单独还原成数组，
 * 供推导默认 permalink 用。
 */
function parseFrontMatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const out = {};
  const lines = m[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const km = line.match(/^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/);
    if (!km) continue;
    let value = km[2].trim();
    // 去掉一层引号
    if (/^".*"$/.test(value) || /^'.*'$/.test(value)) value = value.slice(1, -1);

    // 空值 + 下面跟着「- item」→ YAML 数组
    if (!value) {
      const items = [];
      let j = i + 1;
      for (; j < lines.length; j++) {
        const item = lines[j].match(/^\s*-\s+(.*)$/);
        if (!item) break;
        let v = item[1].trim();
        if (/^".*"$/.test(v) || /^'.*'$/.test(v)) v = v.slice(1, -1);
        items.push(v);
      }
      if (items.length) {
        out[km[1]] = items;
        i = j - 1;
        continue;
      }
    }

    out[km[1]] = value;
  }
  return out;
}

/** 归一化：去掉扩展名、目录、大小写与标点差异，用于模糊匹配 */
function normalizeKey(s) {
  return path
    .basename(String(s || ""))
    .replace(/\.(md|markdown)$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "");
}

/**
 * 推导 Jekyll 的默认 permalink。
 *
 * 哨兵博客的 `_config.yml` 里是 `permalink: "/:categories/:year/:title/"`，
 * 所以没有显式 `permalink` 的文章并不是「没有 URL」，而是走默认规则。
 * 不推导的话，报告里会误标成「无 permalink」，链接巡检也会漏掉它们。
 *
 * 规则：
 *   - `:categories` → front-matter 的第一个 category，没有则取 _posts 下的一级目录
 *   - `:year`      → 发布年份
 *   - `:title`     → 文件名去掉日期前缀后的 slug
 */
function resolveDefaultPermalink(fm, postsRel, date) {
  // :categories —— front-matter 优先（front-matter 的 categories 可能是 YAML 数组）
  let categories = "";
  const rawCats = fm.categories;
  if (Array.isArray(rawCats) && rawCats.length) {
    categories = String(rawCats[0]).trim();
  } else if (typeof rawCats === "string" && rawCats.trim()) {
    categories = rawCats.trim().split(/[,\s]+/)[0];
  } else if (fm.category && fm.category.trim()) {
    categories = fm.category.trim();
  } else {
    // 退回目录结构：_posts/<一级目录>/...
    categories = postsRel.split("/")[0] || "blog";
  }
  if (!categories) categories = "blog";

  // :title —— 文件名去掉「YYYY-MM-DD-」前缀
  const base = stripExtension(path.basename(postsRel));
  const slug = base.replace(/^\d{2,4}-\d{1,2}-\d{1,2}-/, "");

  // :year
  const year = (date || "").slice(0, 4) || "1970";

  return `/${categories}/${year}/${slug}/`;
}

/** 解析文章的展示标题 */
function resolveTitle(fm, fallback) {
  if (fm.Researchname && fm.Researchname.trim()) return fm.Researchname.trim();
  if (fm.title && fm.title.trim()) return fm.title.trim();
  return fallback;
}

/** 解析文章摘要 */
function resolveSummary(fm) {
  if (fm.desc && fm.desc.trim()) return fm.desc.trim();
  if (fm.description && fm.description.trim()) return fm.description.trim();
  return null;
}

/** 从文件名或 front-matter 推导日期 */
function resolveDate(fm, relPath) {
  if (fm.date && /^\d{4}-\d{2}-\d{2}/.test(fm.date)) return fm.date.slice(0, 10);
  const base = path.basename(relPath);
  // 月/日允许单位数（博客里有 `2019-12-7-xxx` 这种写法）
  const m = base.match(/(\d{4})-(\d{1,2})-(\d{1,2})(?=-|.)/);
  if (m) {
    const pad = (n) => String(n).padStart(2, "0");
    return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  }
  return null;
}

/** 解析文章在博客里的分类路径（_posts 之下的目录） */
function resolveCategory(relPath) {
  const dir = path.dirname(relPath);
  return dir === "." ? "" : dir.split(path.sep).join("/");
}

/** 构建文章索引 */
function buildArticleIndex() {
  const postsRoot = path.join(BLOG_REPO, POSTS_DIR);
  if (!fs.existsSync(postsRoot)) {
    throw new Error(
      `找不到博客仓库的 _posts 目录: ${postsRoot}\n` +
        `请检查 scripts/blog.config.json 中的 "repo" 配置。`
    );
  }

    const byRelPath = new Map();
  const byPostsRel = new Map();
  const byBasename = new Map();
  const byNormalized = new Map();

  for (const abs of walk(postsRoot)) {
    const repoRel = path.relative(BLOG_REPO, abs).split(path.sep).join("/");
    const postsRel = path.relative(postsRoot, abs).split(path.sep).join("/");
    const raw = fs.readFileSync(abs, "utf-8");
    const fm = parseFrontMatter(raw);

    const permalink = (fm.permalink || "").trim();
    const date = resolveDate(fm, repoRel);
    // 没有显式 permalink 时按 Jekyll 默认规则推导（/:categories/:year/:title/）
    const effectivePermalink =
      permalink || resolveDefaultPermalink(fm, postsRel, date);
    const article = {
      path: repoRel,
      postsPath: postsRel,
      title: resolveTitle(fm, stripExtension(path.basename(repoRel))),
      url: `${BASE_URL}${effectivePermalink}`,
      permalink: effectivePermalink,
      date,
      author: (fm.author || "Bin4xin").trim(),
      category: resolveCategory(postsRel),
      summary: resolveSummary(fm),
    };

    byRelPath.set(repoRel, article);
    byPostsRel.set(postsRel, article);
    // basename 匹配用「去扩展名」的形式，.md 与 .markdown 才能互相命中
    const base = stripExtension(path.basename(repoRel));
    if (!byBasename.has(base)) byBasename.set(base, article);
    const norm = normalizeKey(base);
    if (!byNormalized.has(norm)) byNormalized.set(norm, article);
  }

  return {
    byRelPath,
    byPostsRel,
    byBasename,
    byNormalized,
    all: [...byRelPath.values()],
  };
}

/* ------------------------------------------------------------------ */
/* 场景侧工具                                                          */
/* ------------------------------------------------------------------ */

function listScenarioFiles() {
  const out = [];
  for (const dir of fs.readdirSync(SRC, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const dirPath = path.join(SRC, dir.name);
    for (const file of fs.readdirSync(dirPath).filter((f) => f.endsWith(".json"))) {
      out.push({
        id: `${dir.name}/${path.basename(file, ".json")}`,
        file: path.join(dirPath, file),
      });
    }
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * 为场景寻找对应文章。
 * 返回 { article, how } 或 null。
 */
function resolveArticle(scenarioId, source, index) {
  // 1. 人工映射
  const explicit = EXPLICIT_MAP[scenarioId];
  if (explicit) {
    const found = index.byPostsRel.get(explicit);
    if (found) return { article: found, how: "explicit" };
    return {
      error: `EXPLICIT_MAP 指向不存在的文件: ${explicit}（仓库 ${BLOG_REPO}）`,
    };
  }

  if (!source) return null;

  // 2. basename 精确匹配
  const base = path.basename(source);
  const exact = index.byBasename.get(base);
  if (exact) return { article: exact, how: "basename" };

  // 3. 归一化模糊匹配
  const norm = normalizeKey(base);
  const fuzzy = index.byNormalized.get(norm);
  if (fuzzy) return { article: fuzzy, how: "fuzzy" };

  return null;
}

/* ------------------------------------------------------------------ */
/* 主流程                                                              */
/* ------------------------------------------------------------------ */

function main() {
  console.log(
    `${DRY ? "🔍 DRY RUN" : REPORT ? "📋 REPORT" : "🔗 Linking blog posts..."} — ${BLOG_REPO}\n`
  );

  const index = buildArticleIndex();
  console.log(`   博客文章总数: ${index.all.length}`);

  const scenarios = listScenarioFiles();
  const usedArticles = new Set();
  const unmatched = [];
  const changed = [];

  for (const { id, file } of scenarios) {
    const data = JSON.parse(fs.readFileSync(file, "utf-8"));
    const result = resolveArticle(id, data.source, index);

    if (!result) {
      unmatched.push({ id, source: data.source || null });
      continue;
    }
    if (result.error) {
      console.error(`   ❌ ${id}: ${result.error}`);
      process.exitCode = 1;
      continue;
    }

    const a = result.article;
    usedArticles.add(a.path);

    const article = {
      title: a.title,
      url: a.url,
      path: a.path,
      date: a.date,
      author: a.author,
      category: a.category,
    };
    if (a.summary) article.summary = a.summary;

    // 统一改写 source 为仓库真实路径（保持向后兼容）
    const newSource = a.path.replace(new RegExp(`^${POSTS_DIR}/`), "");

    const before = JSON.stringify({ article: data.article, source: data.source });
    const after = JSON.stringify({ article, source: newSource });

    if (before !== after) {
      changed.push({ id, how: result.how });
      data.article = article;
      data.source = newSource;
      if (!DRY) {
        fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf-8");
      }
    }
  }

  console.log(`   已关联场景: ${scenarios.length - unmatched.length} / ${scenarios.length}`);
  console.log(`   本次变更:   ${changed.length}`);

  const howCount = changed.reduce((acc, c) => {
    acc[c.how] = (acc[c.how] || 0) + 1;
    return acc;
  }, {});
  for (const [how, n] of Object.entries(howCount)) {
    console.log(`     · ${how}: ${n}`);
  }

  if (unmatched.length) {
    console.log(`\n   ⚠️  未匹配到文章的场景 (${unmatched.length}):`);
    unmatched.forEach((u) =>
      console.log(`      ${u.id}  (source=${u.source ?? "无"})`)
    );
  }

  const unused = index.all.filter((a) => !usedArticles.has(a.path));
  if (unused.length) {
    console.log(`\n   📄 博客中尚未被任何场景引用的文章 (${unused.length}):`);
    unused.forEach((a) => console.log(`      ${a.path}  →  ${a.url ?? "(无 permalink)"}`));
  }

  console.log(
    `\n${DRY ? "🔍 DRY RUN complete" : REPORT ? "📋 REPORT complete" : "✅ Link complete"}\n`
  );
}

main();
