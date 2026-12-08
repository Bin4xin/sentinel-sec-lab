/**
 * scripts/check-title-alignment.mjs
 *
 * 启发式检查：标题与描述是否讲同一件事。
 * 取标题（英文）中的实词，统计有多少出现在描述（英文）中。
 * 命中 0 个的视为可疑，交由人工复核。
 *
 * 运行方式：node scripts/check-title-alignment.mjs
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src", "data", "scenarios");

const STOPWORDS = new Set([
  "the", "a", "an", "of", "and", "or", "to", "in", "for", "on", "with", "by",
  "from", "at", "is", "are", "be", "how", "what", "why", "vs", "via", "as",
  "its", "it", "do", "does", "can", "use", "using", "s",
]);

const suspect = [];
let total = 0;

const dirs = fs
  .readdirSync(SRC, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

for (const dirName of dirs) {
  const dirPath = path.join(SRC, dirName);
  for (const fileName of fs.readdirSync(dirPath).filter((f) => f.endsWith(".json")).sort()) {
    const data = JSON.parse(fs.readFileSync(path.join(dirPath, fileName), "utf-8"));
    total++;

    const titleWords = (data.title?.en ?? "")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2 && !STOPWORDS.has(w));

    const desc = (data.description?.en ?? "").toLowerCase();
    const hits = titleWords.filter((w) => desc.includes(w));

    if (titleWords.length > 0 && hits.length === 0) {
      suspect.push({
        file: `${dirName}/${fileName}`,
        title: data.title?.en,
        desc: data.description?.en,
        titleWords,
      });
    }
  }
}

console.log(`\n共检查 ${total} 个场景，${suspect.length} 个标题与描述无共同实词（需人工复核）：\n`);
for (const s of suspect) {
  console.log(`── ${s.file}`);
  console.log(`   title: ${s.title}`);
  console.log(`   desc : ${(s.desc ?? "").slice(0, 150)}`);
  console.log(`   words: ${s.titleWords.join(", ")}\n`);
}
