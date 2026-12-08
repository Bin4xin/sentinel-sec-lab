/**
 * scripts/migrations/fix-codeblock-languages.mjs
 *
 * 规范化 codeBlocks 的 language 标识：
 *  - `console` → `text`（终端输出，与项目既有约定一致）
 *    注：Prism/refractor 没有 console 语法，注册表里查不到，
 *        渲染时会走 try/catch 兜底退化成纯文本，等于没有高亮。
 *  - `js` → `javascript`（统一写法，js 虽可用但与项目内其它文件不一致）
 *
 * 运行方式：node scripts/migrations/fix-codeblock-languages.mjs [--dry-run]
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const SRC = path.join(ROOT, "src", "data", "scenarios");
const DRY = process.argv.includes("--dry-run");

const RENAME = {
  console: "text",
  js: "javascript",
};

function main() {
  console.log(DRY ? "🔍 DRY RUN\n" : "🚧 Normalizing codeBlock languages...\n");

  const counts = {};
  let files = 0;

  const dirs = fs
    .readdirSync(SRC, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  for (const dirName of dirs) {
    const dirPath = path.join(SRC, dirName);
    for (const fileName of fs.readdirSync(dirPath).filter((f) => f.endsWith(".json"))) {
      const fullPath = path.join(dirPath, fileName);
      const data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
      let dirty = false;

      for (const step of data.steps || []) {
        for (const block of step.codeBlocks || []) {
          const target = RENAME[block.language];
          if (!target) continue;
          counts[block.language] = (counts[block.language] || 0) + 1;
          block.language = target;
          dirty = true;
        }
      }

      if (dirty) {
        files++;
        if (!DRY) fs.writeFileSync(fullPath, JSON.stringify(data, null, 2) + "\n", "utf-8");
      }
    }
  }

  for (const [from, n] of Object.entries(counts)) {
    console.log(`   ${from} → ${RENAME[from]}: ${n}`);
  }
  console.log(`   受影响文件: ${files}`);
  console.log(`\n${DRY ? "🔍 DRY RUN complete" : "✅ Done"}\n`);
}

main();
