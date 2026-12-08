/**
 * scripts/fix-empty-captions.mjs
 *
 * 一次性清理脚本（幂等）：
 *  移除 codeBlocks 中 caption 为空的占位对象（{"zh":"","en":""}）。
 *
 *  运行方式：
 *    node scripts/fix-empty-captions.mjs [--dry-run]
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const SRC = path.join(ROOT, "src", "data", "scenarios");
const DRY = process.argv.includes("--dry-run");

/** 判断 caption 是否为空占位 */
function isEmptyCaption(caption) {
  if (caption === undefined || caption === null) return false;
  if (typeof caption === "string") return caption.trim() === "";
  if (typeof caption !== "object") return false;
  const values = Object.values(caption);
  if (values.length === 0) return true;
  return values.every((v) => typeof v === "string" && v.trim() === "");
}

function main() {
  console.log(DRY ? "🔍 DRY RUN\n" : "🚧 Removing empty captions...\n");

  let removed = 0;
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
        if (!Array.isArray(step.codeBlocks)) continue;
        // 只移除空的 caption 字段本身，**保留 codeBlock**
        for (const block of step.codeBlocks) {
          if (isEmptyCaption(block.caption)) {
            delete block.caption;
            removed++;
            dirty = true;
          }
        }
      }

      if (dirty) {
        files++;
        if (!DRY) {
          fs.writeFileSync(fullPath, JSON.stringify(data, null, 2) + "\n", "utf-8");
        }
      }
    }
  }

  console.log(`   removed empty captions: ${removed}`);
  console.log(`   files touched:          ${files}`);
  console.log(`\n${DRY ? "🔍 DRY RUN complete" : "✅ Done"}\n`);
}

main();
