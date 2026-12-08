/**
 * 修正 cobalt-strike/beacon-bypass.json 的标题与描述：
 *  - title.en 误填为中文
 *  - description 是无信息量的占位符「Cobalt Strike」
 *
 * 运行方式：node scripts/fix-beacon-bypass.mjs
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const FILE = path.join(
  ROOT,
  "src",
  "data",
  "scenarios",
  "cobalt-strike",
  "beacon-bypass.json"
);
const DRY = process.argv.includes("--dry-run");

const data = JSON.parse(fs.readFileSync(FILE, "utf-8"));

data.title = {
  zh: "CS 上线木马免杀入门",
  en: "Getting Started with Beacon Antivirus Evasion",
};

data.description = {
  zh: "Cobalt Strike 上线木马的免杀入门：准备 Go / Python 环境与 CS-Loader，通过关闭 Defender 自动提交样本、编译 Golang 加载器并使用 RC4 加密的 shellcode 绕过检测",
  en: "An introduction to evading antivirus detection for Cobalt Strike beacons: preparing the Go and Python environment and CS-Loader, disabling Defender's automatic sample submission, compiling the Golang loader, and bypassing detection with an RC4-encrypted shellcode",
};

if (!DRY) {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2) + "\n", "utf-8");
}

console.log(DRY ? "🔍 DRY RUN" : "✅ 已修正", path.relative(ROOT, FILE));
console.log("   title:", JSON.stringify(data.title));
console.log("   desc :", JSON.stringify(data.description));
