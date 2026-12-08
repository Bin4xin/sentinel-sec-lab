/**
 * scripts/generate-manifest.mjs
 *
 * 扫描 src/data/scenarios 目录，生成：
 * 1. public/data/scenarios-manifest.json — 分类与场景索引（含标题、描述、排序）
 * 2. public/data/scenarios/<category>/<id>.json — 场景数据副本
 *
 * 设计要点：
 * - src/data/scenarios/meta.json 是分类元数据的唯一来源
 * - 输出目录先清空再写入，杜绝残留孤儿文件
 * - 场景 id 即文件名（不含 .json），URL 友好且可预测
 *
 * 运行方式：
 *   node scripts/generate-manifest.mjs
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC_SCENARIOS = path.join(ROOT, "src", "data", "scenarios");
const PUBLIC_DATA = path.join(ROOT, "public", "data");
const PUBLIC_SCENARIOS = path.join(PUBLIC_DATA, "scenarios");
const MANIFEST_PATH = path.join(PUBLIC_DATA, "scenarios-manifest.json");

function main() {
  console.log("🔍 Scanning scenarios...\n");

  const meta = JSON.parse(fs.readFileSync(path.join(SRC_SCENARIOS, "meta.json"), "utf-8"));

  // ---- 清空输出目录，避免残留孤儿文件 ----
  if (fs.existsSync(PUBLIC_SCENARIOS)) {
    fs.rmSync(PUBLIC_SCENARIOS, { recursive: true, force: true });
  }
  fs.mkdirSync(PUBLIC_SCENARIOS, { recursive: true });

  const categories = [];
  const dirNames = new Set(
    fs
      .readdirSync(SRC_SCENARIOS, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
  );

  // 按 meta.json 的 order 排序
  const sortedMeta = [...meta.categories].sort((a, b) => a.order - b.order);

  for (const cat of sortedMeta) {
    const srcDir = path.join(SRC_SCENARIOS, cat.id);
    if (!fs.existsSync(srcDir)) {
      console.warn(`  ⚠️  ${cat.id}: 目录不存在，跳过`);
      continue;
    }

    const destDir = path.join(PUBLIC_SCENARIOS, cat.id);
    fs.mkdirSync(destDir, { recursive: true });

    const scenarios = [];

    for (const fileName of fs.readdirSync(srcDir).filter((f) => f.endsWith(".json")).sort()) {
      const src = path.join(srcDir, fileName);
      const data = JSON.parse(fs.readFileSync(src, "utf-8"));
      const id = fileName.replace(/\.json$/, "");

      // 复制到 public
      fs.copyFileSync(src, path.join(destDir, fileName));

      scenarios.push({
        id,
        file: `${cat.id}/${fileName}`,
        title: data.title,
        description: data.description,
        steps: Array.isArray(data.steps) ? data.steps.length : 0,
        tags: data.tags || [],
      });
    }

    categories.push({
      id: cat.id,
      name: cat.name,
      description: cat.description,
      icon: cat.icon || null,
      order: cat.order,
      scenarios,
    });

    console.log(`  ✅ ${cat.id}: ${scenarios.length} scenarios`);
  }

  // ---- 检查未在 meta 中声明的目录 ----
  const declared = new Set(meta.categories.map((c) => c.id));
  for (const dir of dirNames) {
    if (!declared.has(dir)) {
      console.warn(`  ⚠️  ${dir}: 目录未在 meta.json 中声明，已忽略`);
    }
  }

  const manifest = {
    version: 2,
    totalCategories: categories.length,
    totalScenarios: categories.reduce((sum, c) => sum + c.scenarios.length, 0),
    categories,
  };

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n", "utf-8");

  console.log(`\n✨ Generated manifest: ${path.relative(ROOT, MANIFEST_PATH)}`);
  console.log(
    `📦 ${manifest.totalCategories} categories, ${manifest.totalScenarios} scenarios\n`
  );
}

main();
