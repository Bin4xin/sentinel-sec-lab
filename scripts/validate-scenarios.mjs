/**
 * scripts/validate-scenarios.mjs
 *
 * 校验场景数据的完整性与一致性：
 *  1. src/data/scenarios/meta.json  —— 符合 meta.schema.json
 *  2. 每个场景 JSON                —— 符合 scenario.schema.json
 *  3. 跨文件一致性                  —— id 与文件名一致、id 全局唯一、分类目录与 meta 对齐
 *
 * 运行方式：
 *   node scripts/validate-scenarios.mjs
 *
 * 退出码：0 = 全部通过；1 = 存在错误
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC_SCENARIOS = path.join(ROOT, "src", "data", "scenarios");
const META_PATH = path.join(SRC_SCENARIOS, "meta.json");

/** 哨兵博客的基础域名，用于校验 article.url */
const BLOG_BASE_URL = (() => {
  try {
    const cfg = JSON.parse(
      fs.readFileSync(path.join(__dirname, "blog.config.json"), "utf-8")
    );
    return String(cfg.baseUrl || "").replace(/\/+$/, "") + "/";
  } catch {
    return "https://bin4xin.github.io/";
  }
})();

const errors = [];
const warnings = [];

/** 全局统计，供 report() 使用 */
const stats = { scenarioCount: 0 };

function fail(file, msg) {
  errors.push(`${file}: ${msg}`);
}
function warn(file, msg) {
  warnings.push(`${file}: ${msg}`);
}

/* ------------------------------------------------------------------ *
 * 极简 JSON Schema 校验器（支持本项目用到的 draft-07 子集）
 * ------------------------------------------------------------------ */

const TYPE_CHECKS = {
  object: (v) => v !== null && typeof v === "object" && !Array.isArray(v),
  array: (v) => Array.isArray(v),
  string: (v) => typeof v === "string",
  integer: (v) => typeof v === "number" && Number.isInteger(v),
  number: (v) => typeof v === "number",
  boolean: (v) => typeof v === "boolean",
  null: (v) => v === null,
};

function resolveRef(root, ref) {
  if (!ref.startsWith("#/")) throw new Error(`不支持的 $ref: ${ref}`);
  let node = root;
  for (const part of ref.slice(2).split("/")) {
    node = node[part.replace(/~1/g, "/").replace(/~0/g, "~")];
  }
  return node;
}

function validate(value, schema, root, pathStr = "$") {
  const errorsHere = [];

  if (schema.$ref) {
    return validate(value, resolveRef(root, schema.$ref), root, pathStr);
  }

  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    const ok = types.some((t) => TYPE_CHECKS[t] && TYPE_CHECKS[t](value));
    if (!ok) {
      errorsHere.push(`${pathStr}: 期望类型 ${types.join("|")}，实际 ${Array.isArray(value) ? "array" : value === null ? "null" : typeof value}`);
      return errorsHere;
    }
  }

  if (schema.enum && !schema.enum.includes(value)) {
    errorsHere.push(`${pathStr}: 值 ${JSON.stringify(value)} 不在允许列表 [${schema.enum.join(", ")}] 中`);
  }

  if ("const" in schema && value !== schema.const) {
    errorsHere.push(`${pathStr}: 值 ${JSON.stringify(value)} 不等于常量 ${JSON.stringify(schema.const)}`);
  }

  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      errorsHere.push(`${pathStr}: 字符串长度不足 (minLength=${schema.minLength})`);
    }
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
      errorsHere.push(`${pathStr}: 不匹配 pattern ${schema.pattern}`);
    }
  }

  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) {
      errorsHere.push(`${pathStr}: 数值小于最小值 ${schema.minimum}`);
    }
  }

  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      errorsHere.push(`${pathStr}: 数组元素不足 (minItems=${schema.minItems})`);
    }
    if (schema.items) {
      value.forEach((item, i) => {
        errorsHere.push(...validate(item, schema.items, root, `${pathStr}[${i}]`));
      });
    }
  }

  if (TYPE_CHECKS.object(value)) {
    for (const key of schema.required || []) {
      if (!(key in value)) errorsHere.push(`${pathStr}: 缺少必填字段 "${key}"`);
    }
    if (schema.additionalProperties === false && schema.properties) {
      for (const key of Object.keys(value)) {
        if (!(key in schema.properties)) {
          errorsHere.push(`${pathStr}: 出现未定义字段 "${key}"`);
        }
      }
    }
    for (const [key, subSchema] of Object.entries(schema.properties || {})) {
      if (key in value) {
        errorsHere.push(...validate(value[key], subSchema, root, `${pathStr}.${key}`));
      }
    }
    if (schema.allOf) {
      for (const cond of schema.allOf) {
        if (cond.if) {
          const ifErrors = validate(value, cond.if, root, pathStr);
          if (ifErrors.length === 0) {
            errorsHere.push(...validate(value, cond.then, root, pathStr));
          }
        } else {
          errorsHere.push(...validate(value, cond, root, pathStr));
        }
      }
    }
  }

  return errorsHere;
}

/* ------------------------------------------------------------------ *
 * 主流程
 * ------------------------------------------------------------------ */

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf-8"));
  } catch (e) {
    fail(path.relative(ROOT, file), `JSON 解析失败: ${e.message}`);
    return null;
  }
}

async function main() {
  console.log("🔍 Validating scenarios...\n");

  const metaSchema = readJson(path.join(SRC_SCENARIOS, "meta.schema.json"));
  const scenarioSchema = readJson(path.join(SRC_SCENARIOS, "scenario.schema.json"));
  const meta = readJson(META_PATH);

  if (!metaSchema || !scenarioSchema || !meta) {
    report();
    return;
  }

  // 1. meta.json
  const metaErrors = validate(meta, metaSchema, metaSchema);
  metaErrors.forEach((e) => fail("src/data/scenarios/meta.json", e));

  // 2. 收集分类
  const declaredIds = new Set((meta.categories || []).map((c) => c.id));
  const seenScenarioIds = new Map();
  const dirIds = new Set();
  const supportedLangs = await loadHighlightLanguages();

  const entries = fs
    .readdirSync(SRC_SCENARIOS, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  for (const dirName of entries) {
    dirIds.add(dirName);
    const dirPath = path.join(SRC_SCENARIOS, dirName);
    const relDir = `src/data/scenarios/${dirName}`;

    if (!declaredIds.has(dirName)) {
      fail(relDir, `目录未在 meta.json 中声明（请补充 categories 条目）`);
    }

    const files = fs
      .readdirSync(dirPath)
      .filter((f) => f.endsWith(".json"))
      .sort();

    for (const fileName of files) {
      const fullPath = path.join(dirPath, fileName);
      const relPath = `${relDir}/${fileName}`;
      const scenario = readJson(fullPath);
      if (!scenario) continue;

      const schemaErrors = validate(scenario, scenarioSchema, scenarioSchema);
      schemaErrors.forEach((e) => fail(relPath, e));

      // id 与文件名一致
      const expectedId = fileName.replace(/\.json$/, "");
      if (scenario.id && scenario.id !== expectedId) {
        fail(relPath, `id "${scenario.id}" 与文件名不一致，应为 "${expectedId}"`);
      }

      // id 全局唯一
      if (scenario.id) {
        if (seenScenarioIds.has(scenario.id)) {
          fail(relPath, `id "${scenario.id}" 与 ${seenScenarioIds.get(scenario.id)} 重复`);
        } else {
          seenScenarioIds.set(scenario.id, relPath);
        }
      }

      // 关联文章：URL 必须指向哨兵博客域名，且路径与 source 一致
      if (scenario.article) {
        const a = scenario.article;
        if (a.url && !a.url.startsWith(BLOG_BASE_URL)) {
          fail(
            relPath,
            `article.url "${a.url}" 不在哨兵博客域名下（应以 ${BLOG_BASE_URL} 开头）`
          );
        }
        if (a.path && !a.path.startsWith("_posts/")) {
          fail(relPath, `article.path "${a.path}" 应为博客仓库内路径（以 _posts/ 开头）`);
        }
        if (scenario.source && a.path && scenario.source !== a.path.replace(/^_posts\//, "")) {
          fail(
            relPath,
            `source "${scenario.source}" 与 article.path "${a.path}" 不一致`
          );
        }
        if (a.date && !/^\d{4}-\d{2}-\d{2}$/.test(a.date)) {
          fail(relPath, `article.date "${a.date}" 格式应为 YYYY-MM-DD`);
        }
      }

      // 场景目标与参与者：属于"说清楚这个场景"的关键信息，缺失时给出警告
      if (!scenario.goal) {
        warn(relPath, "缺少 goal（场景目标），播放时无法说明这个场景要达成什么");
      }
      if (!scenario.actors || scenario.actors.length === 0) {
        warn(relPath, "缺少 actors（参与者分工），播放时无法说明谁在做什么");
      } else {
        // user / assistant / system / attacker / defender / analyst 各自唯一；
        // tool 可以有多个（场景常常涉及多个工具）
        const SINGULAR = new Set([
          "user",
          "assistant",
          "system",
          "attacker",
          "defender",
          "analyst",
        ]);
        const roles = new Map();
        scenario.actors.forEach((actor, ai) => {
          if (!SINGULAR.has(actor.role)) return;
          if (roles.has(actor.role)) {
            fail(
              relPath,
              `actors[${ai}].role "${actor.role}" 重复（${roles.get(actor.role)} 与 actors[${ai}]）`
            );
          }
          roles.set(actor.role, `actors[${ai}]`);
        });
      }

      // 步骤内容建议
      (scenario.steps || []).forEach((step, i) => {
        const hasContent = step.content !== undefined;
        const hasCode = Array.isArray(step.codeBlocks) && step.codeBlocks.length > 0;
        if (!hasContent && !hasCode) {
          fail(relPath, `steps[${i}] 既没有 content 也没有 codeBlocks`);
        }
        if (step.type === "tool_result" && !step.toolName) {
          warn(relPath, `steps[${i}] tool_result 建议提供 toolName`);
        }
        // language 必须是高亮器真正支持的语法，否则会退化成纯文本
        (step.codeBlocks || []).forEach((block, j) => {
          if (!block.language) return;
          if (block.language === "text") return; // text 表示不高亮，是合法取值
          if (supportedLangs && !supportedLangs.has(block.language)) {
            fail(
              relPath,
              `steps[${i}].codeBlocks[${j}].language "${block.language}" 不是受支持的语法高亮语言`
            );
          }
        });
      });
    }
  }

  // 3. meta 中声明但无目录
  for (const id of declaredIds) {
    if (!dirIds.has(id)) {
      fail("src/data/scenarios/meta.json", `声明了分类 "${id}" 但目录不存在`);
    }
  }

  // 4. 分类 order 唯一性
  const orders = new Map();
  for (const cat of meta.categories || []) {
    if (orders.has(cat.order)) {
      fail("src/data/scenarios/meta.json", `分类 "${cat.id}" 的 order ${cat.order} 与 "${orders.get(cat.order)}" 重复`);
    }
    orders.set(cat.order, cat.id);
  }

  // 5. 图标名必须是 lucide-react 中真实存在的图标
  const lucide = await loadLucideIcons();
  if (lucide) {
    for (const cat of meta.categories || []) {
      if (!cat.icon) continue;
      const pascal = toPascalCase(cat.icon);
      if (!lucide.has(pascal)) {
        fail(
          "src/data/scenarios/meta.json",
          `分类 "${cat.id}" 的 icon "${cat.icon}" 在 lucide-react 中不存在（应写作 "${pascal}"）`
        );
      }
    }
  } else {
    warn("src/data/scenarios/meta.json", "未能加载 lucide-react，跳过图标名校验");
  }

  stats.scenarioCount = seenScenarioIds.size;

  report();
}

/**
 * kebab-case 图标名 → lucide-react 的 PascalCase 导出名。
 * "alert-triangle" → "AlertTriangle"，"leaf" → "Leaf"
 */
function toPascalCase(name) {
  return name
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

/**
 * 加载 lucide-react 导出的图标名集合（用于校验 meta.json 的 icon 字段）。
 * 依赖未安装时返回 null，跳过校验而不是让整个校验失败。
 */
async function loadLucideIcons() {
  try {
    const mod = await import("lucide-react");
    return new Set(Object.keys(mod));
  } catch {
    return null;
  }
}

/**
 * 加载语法高亮器支持的语言名集合。
 *
 * react-syntax-highlighter 的 prism 导出实际使用 **refractor** 作为 AST 引擎，
 * 它注册了 367 种语言；而包里的 `supportedLanguages` 只是一个人工维护的子集
 * （缺 xml / html 等），用它做校验会产生误报。
 * 因此这里直接问 refractor 本人 —— 与运行时渲染行为完全一致。
 */
async function loadHighlightLanguages() {
  try {
    const mod = await import("refractor");
    const refractor = mod.default ?? mod;
    const langs = refractor?.listLanguages?.();
    return Array.isArray(langs) ? new Set(langs) : null;
  } catch {
    return null;
  }
}

function report() {
  const scenarioCount = stats.scenarioCount;

  if (warnings.length) {
    console.log("⚠️  Warnings:");
    warnings.forEach((w) => console.log(`   ${w}`));
    console.log("");
  }

  if (errors.length) {
    console.log(`❌ Validation failed with ${errors.length} error(s):\n`);
    errors.forEach((e) => console.log(`   ${e}`));
    console.log("");
    process.exit(1);
  }

  console.log(`✅ Validation passed — ${scenarioCount} scenarios, all valid.\n`);
}

main();
