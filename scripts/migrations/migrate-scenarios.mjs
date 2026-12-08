/**
 * scripts/migrate-scenarios.mjs
 *
 * 一次性迁移脚本（可重复执行，幂等）：
 *  1. 重命名场景文件：chNN.json → 语义化 slug.json（取自 version 字段，已人工规范化）
 *  2. 场景 JSON 内 version → id
 *  3. 补齐缺失的 annotation
 *  4. 补齐缺失的 toolName
 *  5. 修正 claude-code-dive 标题/描述错位
 *
 * 运行方式：
 *   node scripts/migrate-scenarios.mjs [--dry-run]
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const SRC = path.join(ROOT, "src", "data", "scenarios");
const DRY = process.argv.includes("--dry-run");

/* ------------------------------------------------------------------ *
 * 1. 旧文件名 → 新 slug 映射
 *    key: "<category>/<old-file>.json"
 * ------------------------------------------------------------------ */
const RENAME_MAP = {
  // ---- ai-cli ----
  "ai-cli/ch01.json": "claude-code-zh-cn",
  "ai-cli/ch02.json": "claude-code-cve-2025-59828-65099",

  // ---- apache-log4j2 ----
  "apache-log4j2/ch01.json": "log4j2-jdk-version-bypass",
  "apache-log4j2/ch02.json": "log4j2-rce-walkthrough",

  // ---- apereo-cas ----
  "apereo-cas/ch01.json": "apereo-cas-rce",

  // ---- binfiles ----
  "binfiles/ch01.json": "router-firmware-extraction",
  "binfiles/ch02.json": "hikvision-config-decryption",

  // ---- burp ----
  "burp/ch01.json": "burp-captcha-bypass",

  // ---- claude-code-dive：标题与描述错位，此处按「描述」为准重排 slug ----
  "claude-code-dive/ch01.json": "bootstrap",
  "claude-code-dive/ch02.json": "query-engine-loop",
  "claude-code-dive/ch03.json": "prompt-engineering",
  "claude-code-dive/ch04.json": "tool-architecture",
  "claude-code-dive/ch05.json": "shell-security",
  "claude-code-dive/ch06.json": "file-permissions",
  "claude-code-dive/ch07.json": "context-compression",
  "claude-code-dive/ch08.json": "mcp-protocol",
  "claude-code-dive/ch09.json": "plugin-ecosystem",
  "claude-code-dive/ch10.json": "multi-agent",
  "claude-code-dive/ch11.json": "cli-transport",
  "claude-code-dive/ch12.json": "production-patterns",
  "claude-code-dive/ch13.json": "hidden-features",

  // ---- cobalt-strike ----
  "cobalt-strike/ch01.json": "server-build",
  "cobalt-strike/ch02.json": "hidden-real-ip",
  "cobalt-strike/ch03.json": "beacon-bypass",

  // ---- code-audit ----
  "code-audit/ch01.json": "inspur-cluster-engine",
  "code-audit/ch02.json": "shiro-cve-2022-40664",
  "code-audit/ch03.json": "java-dynamic-analysis",
  "code-audit/ch04.json": "maven-build-errors",

  // ---- ctf ----
  "ctf/ch01.json": "2022-qiangwangbei-findit",
  "ctf/ch02.json": "2022-qiangwangbei-ezjava",
  "ctf/ch03.json": "wangding-ctf-2022",
  "ctf/ch04.json": "2024-qiangwangbei",
  "ctf/ch05.json": "crypto",
  "ctf/ch06.json": "code-audit",
  "ctf/ch07.json": "misc",
  "ctf/ch08.json": "pattern-password-marshmallow",

  // ---- cve-Polkit → cve-polkit ----
  "cve-Polkit/ch01.json": "cve-2021-3560",
  "cve-Polkit/ch02.json": "cve-2021-4034-pwnkit",

  // ---- deser-walkthrough ----
  "deser-walkthrough/ch01.json": "jrmp-gadget",
  "deser-walkthrough/ch02.json": "shiro-deserialization",
  "deser-walkthrough/ch03.json": "java-deserialization-basics",
  "deser-walkthrough/ch04.json": "shiro-memory-webshell",
  "deser-walkthrough/ch05.json": "struts2-deser",

  // ---- gitlab ----
  "gitlab/ch01.json": "cve-2021-22205-rce",
  "gitlab/ch02.json": "cve-2020-10977-lfr",
  "gitlab/ch03.json": "cve-2020-10977-rce",

  // ---- jmreport ----
  "jmreport/ch01.json": "code-execute-vuln",

  // ---- openlitespeed ----
  "openlitespeed/ch01.json": "cve-2022-0072",

  // ---- phishing ----
  "phishing/ch01.json": "harpoon-strategy",
  "phishing/ch02.json": "harpoon-email-gateway",

  // ---- spring-boot ----
  "spring-boot/ch01.json": "heapdump-analysis",

  // ---- spring-cloud ----
  "spring-cloud/ch01.json": "cve-2022-22947-gateway",

  // ---- sql-injection ----
  "sql-injection/ch01.json": "oracle-analysis",

  // ---- todo-oa ----
  "todo-oa/ch01.json": "tongda-oa-poc",

  // ---- tools ----
  "tools/ch01.json": "scylla-proxy-pool",

  // ---- waf ----
  "waf/ch01.json": "cloudflare-deployment",
  "waf/ch02.json": "modsecurity-bypass",

  // ---- wechat-miniapp-reverse ----
  "wechat-miniapp-reverse/ch01.json": "frida-hook-crypto",
  "wechat-miniapp-reverse/ch02.json": "hardening-guide",
  "wechat-miniapp-reverse/ch03.json": "bytecode-vm-bypass",
  "wechat-miniapp-reverse/ch04.json": "beginner-cache-unpack",
  "wechat-miniapp-reverse/ch05.json": "killwxapkg-toolchain",
};

/* ------------------------------------------------------------------ *
 * 2. 分类目录重命名
 * ------------------------------------------------------------------ */
const DIR_RENAME = {
  "cve-Polkit": "cve-polkit",
};

/* ------------------------------------------------------------------ *
 * 3. claude-code-dive 标题错位修正
 *    原文件中 title 与 description 整体错位了若干位：
 *    例如 ch03 的 description 讲的是 System Prompt 组装，title 却写着「工具架构」。
 *    此处以 description 为准，把 title 归位。
 * ------------------------------------------------------------------ */
const DIVE_TITLE_FIX = {
  "claude-code-dive/ch01.json": { zh: "启动流程", en: "Bootstrap" },
  "claude-code-dive/ch02.json": { zh: "Agent 核心循环", en: "Agent Core Loop" },
  "claude-code-dive/ch03.json": { zh: "提示词工程", en: "Prompt Engineering" },
  "claude-code-dive/ch04.json": { zh: "工具架构", en: "Tool Architecture" },
  "claude-code-dive/ch05.json": { zh: "Shell 安全体系", en: "Shell Security" },
  "claude-code-dive/ch06.json": { zh: "文件操作与权限", en: "File Operations & Permissions" },
  "claude-code-dive/ch07.json": { zh: "上下文压缩策略", en: "Context Compression" },
  "claude-code-dive/ch08.json": { zh: "MCP 协议", en: "MCP Protocol" },
  "claude-code-dive/ch09.json": { zh: "插件生态", en: "Plugin Ecosystem" },
  "claude-code-dive/ch10.json": { zh: "多 Agent 协作", en: "Multi-Agent Collaboration" },
  "claude-code-dive/ch11.json": { zh: "CLI 传输层", en: "CLI Transport" },
  "claude-code-dive/ch12.json": { zh: "生产级工程模式", en: "Production Patterns" },
  "claude-code-dive/ch13.json": { zh: "隐藏功能", en: "Hidden Features" },
};

/* ------------------------------------------------------------------ *
 * 4. 缺失 annotation 的补齐（按 step 类型给默认解读）
 * ------------------------------------------------------------------ */
const DEFAULT_ANNOTATION = {
  user_message: { zh: "用户操作", en: "User action" },
  assistant_text: { zh: "助手响应", en: "Assistant response" },
  tool_call: { zh: "工具调用", en: "Tool call" },
  tool_result: { zh: "工具输出", en: "Tool output" },
  system_event: { zh: "系统事件", en: "System event" },
};

/* ------------------------------------------------------------------ *
 * 5. 缺失 toolName 的补齐
 * ------------------------------------------------------------------ */
const TOOLNAME_FIX = {
  "claude-code-dive/ch13.json": { 1: "Buddy", 4: "UltraPlan" },
};

/* ------------------------------------------------------------------ *
 * 主流程
 * ------------------------------------------------------------------ */
function main() {
  console.log(DRY ? "🔍 DRY RUN — no files will be modified\n" : "🚧 Migrating scenarios...\n");

  const changes = [];

  // --- 步骤 A: 重命名场景文件 + 修正内容 ---
  //     注意：目录重命名必须放在本步骤之后，否则 RENAME_MAP 中的
  //     "旧目录/旧文件" 键永远匹配不上（例如 cve-Polkit → cve-polkit）。
  const dirNames = fs
    .readdirSync(SRC, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);

  for (const dirName of dirNames) {
    const dirPath = path.join(SRC, dirName);
    const files = fs.readdirSync(dirPath).filter((f) => f.endsWith(".json"));

    for (const fileName of files) {
      const key = `${dirName}/${fileName}`;
      const fullPath = path.join(dirPath, fileName);
      const data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));

      const newSlug = RENAME_MAP[key];
      const out = {};

      // --- id ---
      out.id = newSlug || fileName.replace(/\.json$/, "");

      // --- title / description ---
      out.title = data.title;
      out.description = data.description;

      // 标题错位修正
      const titleFix = DIVE_TITLE_FIX[key];
      if (titleFix) out.title = { zh: titleFix.zh, en: titleFix.en };

      // --- source（原 _source_md）---
      if (data._source_md) out.source = data._source_md;
      else if (data.source) out.source = data.source;

      // --- steps ---
      out.steps = (data.steps || []).map((step, i) => {
        const s = {};
        s.type = step.type;

        if (step.content !== undefined) s.content = step.content;

        if (step.codeBlocks) s.codeBlocks = step.codeBlocks;

        // toolName
        if (step.toolName) {
          s.toolName = step.toolName;
        } else {
          const fix = TOOLNAME_FIX[key];
          if (fix && fix[i] !== undefined) {
            s.toolName = fix[i];
            changes.push(`${key}#${i}: toolName → ${fix[i]}`);
          }
          // 其余情况留给 validate-scenarios.mjs 报错，不写入占位值
        }

        // annotation
        if (step.annotation !== undefined) {
          s.annotation = step.annotation;
        } else {
          const def = DEFAULT_ANNOTATION[step.type] || DEFAULT_ANNOTATION.system_event;
          s.annotation = def;
          changes.push(`${key}#${i}: annotation → ${def.zh}`);
        }

        return s;
      });

      // --- 写回 ---
      const newFileName = `${out.id}.json`;
      const newPath = path.join(dirPath, newFileName);

      if (fileName !== newFileName) {
        changes.push(`file: ${key} → ${dirName}/${newFileName}`);
      }

      if (!DRY) {
        fs.writeFileSync(newPath, JSON.stringify(out, null, 2) + "\n", "utf-8");
        if (newPath !== fullPath) fs.unlinkSync(fullPath);
      }
    }
  }

  // --- 步骤 B: 重命名分类目录（必须晚于步骤 A）---
  for (const [oldName, newName] of Object.entries(DIR_RENAME)) {
    const from = path.join(SRC, oldName);
    if (!fs.existsSync(from)) continue;
    const to = path.join(SRC, newName);
    changes.push(`dir: ${oldName}/ → ${newName}/`);
    if (!DRY) fs.renameSync(from, to);
  }

  console.log(changes.length ? changes.map((c) => `   ${c}`).join("\n") : "   (no changes)");
  console.log(`\n${DRY ? "🔍 DRY RUN complete" : "✅ Migration complete"} — ${changes.length} change(s)\n`);
}

main();
