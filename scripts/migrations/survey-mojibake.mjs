/**
 * scripts/migrations/survey-mojibake.mjs
 *
 * 全量排查场景数据里的乱码。
 *
 * 遍历所有场景 JSON 的**每一个字符串字段**（不只是 codeBlocks），
 * 逐行判定是否乱码，并报告：文件、JSON 路径、行号、行内容。
 *
 * 只输出报告，不修改任何数据。
 *
 * 运行方式：node scripts/migrations/survey-mojibake.mjs
 */

import fs from "fs";
import path from "path";
import { spawnSync } from "child_process";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const SRC = path.join(ROOT, "src", "data", "scenarios");

const BLOG_POSTS = path.join(
  JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", "blog.config.json"), "utf-8")).repo,
  "_posts"
);

/* ------------------------------------------------------------------ */
/* 乱码字符表                                                          */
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

function decodeGbkLossy(bytes) {
  const res = spawnSync("iconv", ["-c", "-f", "GBK", "-t", "UTF-8"], {
    input: bytes,
    maxBuffer: 64 * 1024 * 1024,
  });
  return res.stdout ? res.stdout.toString("utf-8") : "";
}

/** 乱码字符表 = (GBK 解码产生的字) - (干净语料里出现过的字) */
function buildAlphabet(posts) {
  const clean = new Set();
  for (const p of posts) for (const ch of p.text) if (/[一-鿿]/.test(ch)) clean.add(ch);

  const mangled = new Map();
  for (const p of posts) {
    for (const ch of decodeGbkLossy(Buffer.from(p.text, "utf-8"))) {
      if (/[一-鿿]/.test(ch)) mangled.set(ch, (mangled.get(ch) || 0) + 1);
    }
  }
  return new Set(
    [...mangled].filter(([ch, n]) => n >= 5 && !clean.has(ch)).map(([ch]) => ch)
  );
}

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
  if (!/[一-鿿]/.test(line)) return false;
  if (/[一-鿿]\?/.test(line)) return true;
  return maxArtifactDensity(line, alphabet) >= 0.6;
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

function main() {
  const posts = readBlogPosts();
  const alphabet = buildAlphabet(posts);
  console.log(`乱码字符表: ${alphabet.size} 字\n`);

  const hits = [];

  for (const f of listScenarioFiles()) {
    const data = JSON.parse(fs.readFileSync(f.abs, "utf-8"));

    const walk = (node, jsonPath) => {
      if (typeof node === "string") {
        node.split("\n").forEach((line, li) => {
          if (isMojibakeLine(line, alphabet)) {
            hits.push({
              file: f.rel,
              path: jsonPath,
              lineNo: li,
              text: line,
            });
          }
        });
        return;
      }
      if (Array.isArray(node)) {
        node.forEach((v, i) => walk(v, `${jsonPath}[${i}]`));
        return;
      }
      if (node && typeof node === "object") {
        for (const key of Object.keys(node)) walk(node[key], `${jsonPath}.${key}`);
      }
    };

    walk(data, "$");
  }

  const byFile = new Map();
  for (const h of hits) {
    if (!byFile.has(h.file)) byFile.set(h.file, []);
    byFile.get(h.file).push(h);
  }

  console.log(`=== 乱码行汇总: ${hits.length} 行 / ${byFile.size} 个文件 ===\n`);
  for (const [file, list] of byFile) {
    console.log(`● ${file}  (${list.length})`);
    for (const h of list) {
      console.log(`    ${h.path} L${h.lineNo}: ${h.text.trim().slice(0, 92)}`);
    }
    console.log("");
  }
}

main();
