/**
 * 修正 claude-code-dive 分类中标题与描述错位的场景。
 *
 * 背景：原始 chNN.json 序列中，title 与 description 整体错位了若干位
 * （例如 ch03 的 description 讲的是 System Prompt 组装，title 却写着「工具架构」）。
 * 现文件名（slug）已依据 description 归位，此脚本仅把 title 对齐到同一语义。
 *
 * 运行方式：node scripts/fix-dive-titles.mjs
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const DIR = path.join(ROOT, "src", "data", "scenarios", "claude-code-dive");

/** slug → 正确的标题（与该文件 description 语义一致） */
const TITLES = {
  "bootstrap": { zh: "启动流程", en: "Bootstrap" },
  "query-engine-loop": { zh: "Agent 核心循环", en: "Agent Core Loop" },
  "prompt-engineering": { zh: "提示词工程", en: "Prompt Engineering" },
  "tool-architecture": { zh: "工具架构", en: "Tool Architecture" },
  "shell-security": { zh: "Shell 安全体系", en: "Shell Security" },
  "file-permissions": { zh: "文件操作与权限", en: "File Operations & Permissions" },
  "context-compression": { zh: "上下文压缩策略", en: "Context Compression" },
  "mcp-protocol": { zh: "MCP 协议", en: "MCP Protocol" },
  "plugin-ecosystem": { zh: "插件生态", en: "Plugin Ecosystem" },
  "multi-agent": { zh: "多 Agent 协作", en: "Multi-Agent Collaboration" },
  "cli-transport": { zh: "CLI 传输层", en: "CLI Transport" },
  "production-patterns": { zh: "生产级工程模式", en: "Production Patterns" },
  "hidden-features": { zh: "隐藏功能", en: "Hidden Features" },
};

let changed = 0;
for (const [slug, title] of Object.entries(TITLES)) {
  const file = path.join(DIR, `${slug}.json`);
  if (!fs.existsSync(file)) {
    console.warn(`⚠️  ${slug}.json 不存在，跳过`);
    continue;
  }
  const data = JSON.parse(fs.readFileSync(file, "utf-8"));
  if (data.title?.zh === title.zh && data.title?.en === title.en) continue;
  console.log(`   ${slug}: "${data.title?.zh}" → "${title.zh}"`);
  data.title = title;
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf-8");
  changed++;
}

console.log(`\n✅ 修正 ${changed} 个标题\n`);
