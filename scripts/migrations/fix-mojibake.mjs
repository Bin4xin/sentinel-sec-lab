/**
 * scripts/migrations/fix-mojibake.mjs
 *
 * 修复场景数据里的乱码。
 *
 * ## 背景
 *
 * 早期数据生成时，部分代码块里的中文注释被以 GBK 解读 UTF-8 字节，
 * 变成了「浠ヤ笅鍥涙潯鍛戒护…」这样的乱码。
 * 乱码发生在**字符层面**，少数情况下字节还会被吞掉（留下 `?` 标记），
 * 甚至把原文的换行/引号一并吞掉。
 *
 * 哨兵博客仓库（bin4xin.github.io）保存着同一批代码块的**原始正确文本**，
 * 因此它就是权威来源。
 *
 * ## 检测
 *
 * 单靠「某个字看着奇怪」并不可靠 —— 中文里生僻字很多。这里用**语料统计**：
 *
 *   1. 从哨兵博客（干净语料）统计所有出现过的汉字 → clean 集合；
 *   2. 把同一批干净文本按 UTF-8 编码后用 GBK 解码，
 *      得到「乱码时可能出现的字」→ mangled 集合；
 *   3. mangled \ clean = **乱码字符表**（正常中文里不会出现这些字）；
 *   4. 一行满足以下任一条件即判定为乱码：
 *      - 某个连续汉字片段里，乱码字占比 ≥ 0.6；
 *      - 出现「汉字 + ?」模式（`?` 是被吞字节留下的标记）。
 *
 * ## 修复（两级）
 *
 *   1. **行级 iconv 逆变换** —— 字节未丢失时，
 *      「按 GBK 编码回去再按 UTF-8 解码」就能完全还原；
 *   2. **块级博客还原** —— 字节已丢失时，一行原始文字会被**压成一行**
 *      （甚至吞掉换行/引号），行号对不上，只能整块替换：
 *      - 在博客的代码块里按 ASCII 骨架找最佳匹配；
 *      - 校验「场景独有字符 ⊆ 博客字符」且相似度 ≥ 0.98，
 *        确认场景代码块是博客代码块的无损复制；
 *      - 用博客原文整块替换。
 *
 * ## 运行方式
 *
 *   node scripts/migrations/fix-mojibake.mjs            # 直接修复
 *   node scripts/migrations/fix-mojibake.mjs --dry-run   # 只报告
 *
 * 幂等：修复完成后重跑不会产生任何改动。
 */

import fs from "fs";
import path from "path";
import { execFileSync, spawnSync } from "child_process";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const SRC = path.join(ROOT, "src", "data", "scenarios");
const DRY = process.argv.includes("--dry-run");

const BLOG_POSTS = path.join(
  JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", "blog.config.json"), "utf-8")).repo,
  "_posts"
);

const CJK_RE = /[一-鿿]/;

/* ------------------------------------------------------------------ */
/* 语料统计                                                            */
/* ------------------------------------------------------------------ */

function readBlogPosts() {
  const out = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".md"))
        out.push({ file: full, text: fs.readFileSync(full, "utf-8") });
    }
  };
  walk(BLOG_POSTS);
  return out;
}

/** 用 iconv 把 UTF-8 字节按 GBK 解码（用于反推乱码字符表） */
function decodeGbkLossy(bytes) {
  const res = spawnSync("iconv", ["-c", "-f", "GBK", "-t", "UTF-8"], {
    input: bytes,
    maxBuffer: 64 * 1024 * 1024,
  });
  return res.stdout ? res.stdout.toString("utf-8") : "";
}

/** 乱码字符表 = (GBK 解码产生的字) - (干净语料里出现过的字) */
function buildMojibakeAlphabet(posts) {
  const clean = new Set();
  for (const p of posts) for (const ch of p.text) if (CJK_RE.test(ch)) clean.add(ch);

  const mangled = new Map();
  for (const p of posts) {
    for (const ch of decodeGbkLossy(Buffer.from(p.text, "utf-8"))) {
      if (CJK_RE.test(ch)) mangled.set(ch, (mangled.get(ch) || 0) + 1);
    }
  }
  return new Set(
    [...mangled].filter(([ch, n]) => n >= 5 && !clean.has(ch)).map(([ch]) => ch)
  );
}

/* ------------------------------------------------------------------ */
/* 检测                                                                */
/* ------------------------------------------------------------------ */

/** 某个连续汉字片段里，乱码字的最大占比 */
function maxArtifactDensity(line, alphabet) {
  const runs = line.match(/[一-鿿]+/g) || [];
  let max = 0;
  for (const run of runs) {
    const hits = [...run].filter((c) => alphabet.has(c)).length;
    max = Math.max(max, hits / run.length);
  }
  return max;
}

function isMojibakeLine(line, alphabet) {
  if (!CJK_RE.test(line)) return false;
  if (/[一-鿿]\?/.test(line)) return true;
  return maxArtifactDensity(line, alphabet) >= 0.6;
}

/* ------------------------------------------------------------------ */
/* 博客索引                                                            */
/* ------------------------------------------------------------------ */

/** 宽字符范围：CJK 统一表意文字 + CJK 标点 + 全角形式 */
const WIDE = "⺀-鿿　-〿＀-￯";

/**
 * ASCII 骨架：删掉「宽字符 + 其后紧跟的 ?」，再删掉其余非 ASCII，
 * 最后删掉全部空白。乱码只影响宽字符，ASCII 骨架保持稳定。
 */
function skeleton(code) {
  return code
    .replace(new RegExp(`[${WIDE}]+\\?`, "g"), "")
    .replace(/[^\x00-\x7F]/g, "")
    .replace(/\s+/g, "");
}

/** 行级骨架：保留行内空白结构 */
function lineSkeleton(line) {
  return line
    .replace(new RegExp(`[${WIDE}]+`, "g"), "")
    .replace(/[^\x00-\x7F]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** 归一化 Levenshtein 相似度 */
function similarity(a, b) {
  if (a === b) return 1;
  const A = a.split("");
  const B = b.split("");
  const dp = Array.from({ length: A.length + 1 }, (_, i) => [i, ...Array(B.length).fill(0)]);
  for (let j = 0; j <= B.length; j++) dp[0][j] = j;
  for (let i = 1; i <= A.length; i++) {
    for (let j = 1; j <= B.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1)
      );
    }
  }
  return 1 - dp[A.length][B.length] / Math.max(A.length, B.length, 1);
}

/** 博客里的所有代码块 */
function collectBlogBlocks(posts) {
  const blocks = [];
  for (const p of posts) {
    let inFence = false;
    let fence = "";
    let cur = [];
    for (const line of p.text.split(/\r?\n/)) {
      const m = /^\s*```(\w*)/.exec(line);
      if (m) {
        if (inFence) {
          blocks.push({ code: cur.join("\n"), lang: fence, file: p.file });
          cur = [];
        } else fence = m[1] || "";
        inFence = !inFence;
        continue;
      }
      if (inFence) cur.push(line);
    }
    if (cur.length) blocks.push({ code: cur.join("\n"), lang: fence, file: p.file });
  }
  return blocks;
}

/** 博客里所有含中文的行 → 行级骨架 → 原文 */
function buildBlogLineIndex(posts) {
  const index = new Map();
  for (const p of posts) {
    for (const line of p.text.split(/\r?\n/)) {
      if (!CJK_RE.test(line)) continue;
      const key = lineSkeleton(line);
      if (!key) continue;
      if (!index.has(key)) index.set(key, []);
      const list = index.get(key);
      if (!list.includes(line)) list.push(line);
    }
  }
  return index;
}

/* ------------------------------------------------------------------ */
/* 修复手段                                                            */
/* ------------------------------------------------------------------ */

/** iconv：把乱码按 GBK 编码回字节再按 UTF-8 解码；字节丢失则返回 null */
function gbkRoundTrip(str) {
  try {
    const bytes = execFileSync("iconv", ["-f", "UTF-8", "-t", "GBK"], {
      input: Buffer.from(str, "utf-8"),
      stdio: ["pipe", "pipe", "ignore"],
    });
    const fixed = bytes.toString("utf-8");
    if (fixed.includes("\uFFFD")) return null;
    return fixed;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */

function listScenarioFiles() {
  const out = [];
  for (const dir of fs.readdirSync(SRC, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const dirPath = path.join(SRC, dir.name);
    for (const file of fs.readdirSync(dirPath).filter((f) => f.endsWith(".json"))) {
      out.push({ rel: `${dir.name}/${file}`, abs: path.join(dirPath, file) });
    }
  }
  return out;
}

/**
 * 整块还原的安全性校验：
 *   - 骨架相似度 ≥ 0.98
 *   - 场景 ASCII 骨架是博客 ASCII 骨架的子序列（场景没有博客之外的内容）
 */
function canRestoreWholeBlock(scenarioCode, blogCode) {
  const s = skeleton(scenarioCode);
  const b = skeleton(blogCode);
  const score = similarity(s, b);
  if (score < 0.98) return { ok: false, score, reason: `相似度过低 (${score.toFixed(4)})` };

  // 场景骨架必须是博客骨架的子序列
  let i = 0;
  for (const ch of b) {
    if (i < s.length && s[i] === ch) i++;
  }
  if (i !== s.length) {
    return { ok: false, score, reason: "场景含有博客里没有的内容" };
  }
  return { ok: true, score };
}

function main() {
  console.log(DRY ? "🔍 DRY RUN（不加 --dry-run 才会写入）\n" : "🚧 Fixing mojibake...\n");

  const posts = readBlogPosts();
  const alphabet = buildMojibakeAlphabet(posts);
  const blogIndex = buildBlogLineIndex(posts);
  const blogBlocks = collectBlogBlocks(posts);
  const blogSkels = blogBlocks.map((b) => skeleton(b.code));

  console.log(`   乱码字符表: ${alphabet.size} 字`);
  console.log(`   博客行索引: ${blogIndex.size} 条`);
  console.log(`   博客代码块: ${blogBlocks.length} 个\n`);

  const stats = { lineIconv: 0, lineBlog: 0, blockRestore: 0, files: 0 };
  const unresolved = [];

  for (const f of listScenarioFiles()) {
    const data = JSON.parse(fs.readFileSync(f.abs, "utf-8"));
    let dirty = false;

    /* --- 手段 1：块级还原（优先，能连被吞掉的换行/引号一起找回） --- */
    (data.steps || []).forEach((step, si) => {
      (step.codeBlocks || []).forEach((cb, bi) => {
        if (!cb.code.split("\n").some((l) => isMojibakeLine(l, alphabet))) return;

        const sSkel = skeleton(cb.code);
        let bestIdx = -1;
        let bestScore = 0;
        for (let i = 0; i < blogSkels.length; i++) {
          const v = similarity(sSkel, blogSkels[i]);
          if (v > bestScore) {
            bestScore = v;
            bestIdx = i;
          }
        }
        if (bestIdx < 0) {
          unresolved.push({
            where: `${f.rel} step${si}.cb${bi}`,
            reason: "博客里找不到匹配的代码块",
          });
          return;
        }

        const blog = blogBlocks[bestIdx];
        const check = canRestoreWholeBlock(cb.code, blog.code);
        if (!check.ok) {
          unresolved.push({
            where: `${f.rel} step${si}.cb${bi}`,
            reason: `${check.reason}（候选 ${path.basename(blog.file)}）`,
          });
          return;
        }

        console.log(`   ✓ ${f.rel} step${si}.cb${bi}`);
        console.log(`     来源: ${path.basename(blog.file)}  相似度 ${check.score.toFixed(4)}`);
        cb.code = blog.code;
        stats.blockRestore++;
        dirty = true;
      });
    });

    /* --- 手段 2：行级修复（含 codeBlock 之外的文本） --- */
    const repairText = (text) => {
      const out = text.split("\n").map((line) => {
        if (!isMojibakeLine(line, alphabet)) return line;

        // 1a. iconv 逆变换
        const inverted = gbkRoundTrip(line);
        if (inverted && inverted !== line) {
          stats.lineIconv++;
          dirty = true;
          return inverted;
        }

        // 1b. 博客原文（按行级骨架）
        const candidates = blogIndex.get(lineSkeleton(line));
        const fromBlog = candidates?.find((c) => c !== line);
        if (fromBlog) {
          stats.lineBlog++;
          dirty = true;
          return fromBlog;
        }

        unresolved.push({ where: `${f.rel}`, reason: line.trim().slice(0, 90) });
        return line;
      });
      return out.join("\n");
    };

    const walkText = (node) => {
      if (typeof node === "string") return repairText(node);
      if (Array.isArray(node)) {
        node.forEach((v, i) => {
          node[i] = walkText(v);
        });
        return node;
      }
      if (node && typeof node === "object") {
        for (const key of Object.keys(node)) node[key] = walkText(node[key]);
        return node;
      }
      return node;
    };

    walkText(data);

    if (dirty) {
      stats.files++;
      if (!DRY) fs.writeFileSync(f.abs, JSON.stringify(data, null, 2) + "\n", "utf-8");
    }
  }

  console.log(`   行级 iconv 还原: ${stats.lineIconv}`);
  console.log(`   行级博客还原:   ${stats.lineBlog}`);
  console.log(`   块级博客还原:   ${stats.blockRestore}`);
  console.log(`   受影响文件:     ${stats.files}`);

  if (unresolved.length) {
    console.log(`\n   ⚠️  需要人工处理 (${unresolved.length}):`);
    unresolved.forEach((u) => console.log(`      ${u.where}: ${u.reason}`));
  }

  console.log(`\n${DRY ? "🔍 DRY RUN complete" : "✅ Done"}\n`);
}

main();
