/**
 * scripts/fix-i18n-content.mjs
 *
 * 一次性修复脚本（幂等）：
 *  1. 将 step.content 为裸 string 的情况，转换为 { zh, en } 双语对象
 *     —— 纯命令/纯输出（无自然语言）两种语言用同一份文本
 *     —— 含中文自然语言的，必须补上英文翻译
 *  2. 把「纯代码」类的 content 迁移到 codeBlocks，避免在正文中渲染
 *
 * 运行方式：
 *   node scripts/fix-i18n-content.mjs [--dry-run]
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const SRC = path.join(ROOT, "src", "data", "scenarios");
const DRY = process.argv.includes("--dry-run");

/* ------------------------------------------------------------------ *
 * 英文翻译表：key = "<category>/<file>.json#<stepIndex>"
 * 仅列出含中文自然语言、必须人工翻译的步骤。
 * ------------------------------------------------------------------ */
const TRANSLATIONS = {
  // ---- code-audit/inspur-cluster-engine.json ----
  "code-audit/inspur-cluster-engine.json#0": {
    zh: "分析浪潮ClusterEngine V4.0系统的安全漏洞",
    en: "Analyze security vulnerabilities in the Inspur ClusterEngine V4.0 system",
  },
  "code-audit/inspur-cluster-engine.json#1": {
    zh: "浪潮ClusterEngine V4.0是一款运维管理系统。漏洞CNVD-2021-39845涉及认证逻辑缺陷和远程代码执行。",
    en: "Inspur ClusterEngine V4.0 is an operations management system. Vulnerability CNVD-2021-39845 involves an authentication logic flaw and remote code execution.",
  },
  "code-audit/inspur-cluster-engine.json#2": {
    zh: "查看web.xml中的servlet配置",
    en: "Inspect the servlet configuration in web.xml",
  },
  "code-audit/inspur-cluster-engine.json#3": {
    zh: "servlet指向com.inspur.tsce4.login.Servlet类，doPost方法调用Management类处理请求",
    en: "The servlet maps to com.inspur.tsce4.login.Servlet; its doPost method delegates request handling to the Management class",
  },
  "code-audit/inspur-cluster-engine.json#4": {
    zh: "分析RCE漏洞的触发方式",
    en: "Analyze how the RCE vulnerability is triggered",
  },
  "code-audit/inspur-cluster-engine.json#5": {
    zh: "RCE漏洞原理：web层传入username和passwd参数，调用bash user_auth.sh进行认证。参数可通过$()、反引号等实现命令注入。",
    en: "RCE mechanism: the web layer passes username and passwd parameters into a bash user_auth.sh authentication script. The parameters can be used for command injection via $() or backticks.",
  },
  "code-audit/inspur-cluster-engine.json#6": {
    zh: "构造RCE payload: op=login&username=peiqi`$(cat /etc/passwd)`",
    en: "Craft the RCE payload: op=login&username=peiqi`$(cat /etc/passwd)`",
  },
  "code-audit/inspur-cluster-engine.json#7": {
    zh: "发送请求后返回命令执行结果，成功读取/etc/passwd内容",
    en: "The request returns the command execution output, successfully reading the contents of /etc/passwd",
  },
  "code-audit/inspur-cluster-engine.json#8": {
    zh: "分析Cookie伪造漏洞",
    en: "Analyze the cookie forgery vulnerability",
  },
  "code-audit/inspur-cluster-engine.json#9": {
    zh: "Cookie伪造漏洞：分析getCookie()方法发现认证Cookie没有随机性和时效性，可直接伪造Cookie：lang=cn; username=root; userType=administrator; vertifyUser=true",
    en: "Cookie forgery: examining getCookie() shows the authentication cookie has no randomness or expiry, so it can be forged directly: lang=cn; username=root; userType=administrator; vertifyUser=true",
  },
  "code-audit/inspur-cluster-engine.json#10": {
    zh: "使用ModHeader等插件直接设置Cookie: lang=cn; username=root; userType=administrator; vertifyUser=true",
    en: "Use a plugin such as ModHeader to set the cookie directly: lang=cn; username=root; userType=administrator; vertifyUser=true",
  },
  "code-audit/inspur-cluster-engine.json#11": {
    zh: "成功绕过登录验证，直接以管理员身份进入系统后台",
    en: "Successfully bypasses login verification and enters the admin backend directly as administrator",
  },
  "code-audit/inspur-cluster-engine.json#12": {
    zh: "漏洞修复建议：1. 修复bash脚本对特殊字符的过滤逻辑 2. 为Cookie添加随机性和时效性验证 3. 及时更新系统补丁",
    en: "Remediation: 1. Fix the bash script's filtering of special characters 2. Add randomness and expiry validation to the cookie 3. Apply system patches promptly",
  },

  // ---- code-audit/shiro-cve-2022-40664.json ----
  "code-audit/shiro-cve-2022-40664.json#0": {
    zh: "分析Apache Shiro CVE-2022-40664认证绕过漏洞",
    en: "Analyze the Apache Shiro CVE-2022-40664 authentication bypass vulnerability",
  },
  "code-audit/shiro-cve-2022-40664.json#1": {
    zh: "CVE-2022-40664是Apache Shiro在1.10.0之前版本中的认证绕过漏洞。当应用使用forward或include方式转发请求时，Shiro未能正确验证请求。",
    en: "CVE-2022-40664 is an authentication bypass in Apache Shiro versions before 1.10.0. When an application forwards requests via forward or include, Shiro fails to validate them correctly.",
  },
  "code-audit/shiro-cve-2022-40664.json#2": {
    zh: "curl -v http://target.com/admin/auth_pass",
    en: "curl -v http://target.com/admin/auth_pass",
  },
  "code-audit/shiro-cve-2022-40664.json#3": {
    zh: "HTTP/1.1 302 Redirect to /login",
    en: "HTTP/1.1 302 Redirect to /login",
  },
  "code-audit/shiro-cve-2022-40664.json#4": {
    zh: "使用认证绕过技术访问受保护资源",
    en: "Use the authentication bypass technique to reach protected resources",
  },
  "code-audit/shiro-cve-2022-40664.json#5": {
    zh: "绕过方法：使用forward转发。访问/admin/xxx然后forward到/admin/auth，Shiro在forward时不会重新验证权限。",
    en: "Bypass method: use forward dispatching. Request /admin/xxx and forward it to /admin/auth; Shiro does not re-validate permissions on forwarded requests.",
  },
  "code-audit/shiro-cve-2022-40664.json#6": {
    zh: "curl -v http://target.com/admin/value -H \"Token: 4ra1n\"",
    en: "curl -v http://target.com/admin/value -H \"Token: 4ra1n\"",
  },
  "code-audit/shiro-cve-2022-40664.json#7": {
    zh: "HTTP/1.1 200 OK\n{\"success\": true, \"data\": \"admin content\"}",
    en: "HTTP/1.1 200 OK\n{\"success\": true, \"data\": \"admin content\"}",
  },
  "code-audit/shiro-cve-2022-40664.json#8": {
    zh: "分析代码层面的漏洞原因",
    en: "Analyze the root cause of the vulnerability at the code level",
  },
  "code-audit/shiro-cve-2022-40664.json#9": {
    zh: "漏洞代码分析：Spring的request.getRequestDispatcher(\"/admin/auth\").forward(request, response)转发请求时，Shiro的FilterOncePerRequestFilter未对forward请求进行二次验证，导致绕过。修复方案：",
    en: "Code analysis: when Spring forwards the request via request.getRequestDispatcher(\"/admin/auth\").forward(request, response), Shiro's FilterOncePerRequestFilter does not re-validate forwarded requests, allowing the bypass. Fix:",
  },

  // ---- code-audit/java-dynamic-analysis.json ----
  "code-audit/java-dynamic-analysis.json#0": {
    zh: "如何进行Java代码的动态分析调试？",
    en: "How do I perform dynamic analysis and debugging of Java code?",
  },
  "code-audit/java-dynamic-analysis.json#1": {
    zh: "Java动态分析主要通过IDE的debug模式进行，常用IDEA或Eclipse。可以设置断点、查看变量值、控制程序执行流程。",
    en: "Java dynamic analysis is mainly done through the IDE's debug mode, commonly IDEA or Eclipse. You can set breakpoints, inspect variable values and control the execution flow.",
  },
  "code-audit/java-dynamic-analysis.json#2": {
    zh: "IDEA如何设置断点进行调试？",
    en: "How do I set breakpoints for debugging in IDEA?",
  },
  "code-audit/java-dynamic-analysis.json#3": {
    zh: "IDEA断点设置：在代码行号左侧点击设置断点，或使用快捷键Ctrl+F8。右键断点可设置条件断点。调试时使用F7(Step Into)、F8(Step Over)、F9(Resume)等控制执行。",
    en: "Setting breakpoints in IDEA: click to the left of the line number, or press Ctrl+F8. Right-click a breakpoint to make it conditional. While debugging use F7 (Step Into), F8 (Step Over) and F9 (Resume) to control execution.",
  },
  "code-audit/java-dynamic-analysis.json#4": {
    zh: "在IDEA中创建hello.java测试程序并设置断点调试",
    en: "Create a hello.java test program in IDEA and set a breakpoint to debug it",
  },
  "code-audit/java-dynamic-analysis.json#5": {
    zh: "程序执行到断点处暂停，可以查看变量值：\n- this is a block test message (已输出)\n- hello world (断点后执行)",
    en: "The program pauses at the breakpoint, where you can inspect variable values:\n- this is a block test message (already printed)\n- hello world (executed after the breakpoint)",
  },
  "code-audit/java-dynamic-analysis.json#6": {
    zh: "如何使用动态分析来审计SHIRO框架代码？",
    en: "How do I use dynamic analysis to audit SHIRO framework code?",
  },
  "code-audit/java-dynamic-analysis.json#7": {
    zh: "SHIRO框架动态分析步骤：1. 创建SpringBoot+Shiro项目 2. 配置IDEA远程调试 3. 在关键代码处设置断点（如认证逻辑、过滤器链） 4. 发送请求触发断点，观察变量值和执行流程 5. 分析认证绕过、权限校验等漏洞",
    en: "Dynamic analysis steps for the SHIRO framework: 1. Create a SpringBoot + Shiro project 2. Configure IDEA remote debugging 3. Set breakpoints at critical code (authentication logic, filter chain) 4. Send requests to hit the breakpoints and observe variable values and control flow 5. Analyze authentication bypass and permission check vulnerabilities",
  },
  "code-audit/java-dynamic-analysis.json#8": {
    zh: "Java动态分析总结：1. 掌握IDEA/Eclipse调试技巧 2. 理解断点类型（行断点、方法断点、条件断点） 3. 结合静态代码分析，动态验证漏洞 4. 分析框架时关注过滤器、拦截器、认证逻辑等关键路径",
    en: "Java dynamic analysis summary: 1. Master IDEA/Eclipse debugging techniques 2. Understand breakpoint types (line, method, conditional) 3. Combine static code analysis with dynamic vulnerability verification 4. When auditing a framework, focus on key paths such as filters, interceptors and authentication logic",
  },

  // ---- waf/modsecurity-bypass.json ----
  "waf/modsecurity-bypass.json#0": {
    zh: "如何部署ModSecurity WAF？",
    en: "How do I deploy a ModSecurity WAF?",
  },
  "waf/modsecurity-bypass.json#1": {
    zh: "ModSecurity是开源Web应用防火墙，可作为Apache或Nginx模块部署。Nginx部署需要编译modsecurity模块。",
    en: "ModSecurity is an open source web application firewall that can be deployed as an Apache or Nginx module. Deploying on Nginx requires compiling the modsecurity module.",
  },
  "waf/modsecurity-bypass.json#2": {
    zh: "Nginx编译安装：wget http://nginx.org/download/nginx-1.13.8.tar.gz && apt-get install libpcre3 libpcre3-dev zlib1g-dev libssl-dev && ./configure --add-module=../modsecurity-3.0.3",
    en: "Build and install Nginx: wget http://nginx.org/download/nginx-1.13.8.tar.gz && apt-get install libpcre3 libpcre3-dev zlib1g-dev libssl-dev && ./configure --add-module=../modsecurity-3.0.3",
  },
  "waf/modsecurity-bypass.json#3": {
    zh: "配置modsec.conf和crs-setup.conf，设置拦截模式：SecDefaultAction \"phase:1,log,auditlog,deny,status:403\"",
    en: "Configure modsec.conf and crs-setup.conf and set the blocking mode: SecDefaultAction \"phase:1,log,auditlog,deny,status:403\"",
  },
  "waf/modsecurity-bypass.json#4": {
    zh: "curl http://localhost?doc=/bin/ls",
    en: "curl http://localhost?doc=/bin/ls",
  },
  "waf/modsecurity-bypass.json#5": {
    zh: "HTTP/1.1 403 Forbidden",
    en: "HTTP/1.1 403 Forbidden",
  },
  "waf/modsecurity-bypass.json#6": {
    zh: "如何绕过ModSecurity WAF？",
    en: "How do I bypass a ModSecurity WAF?",
  },
  "waf/modsecurity-bypass.json#7": {
    zh: "绕过思路：利用未初始化变量（如$u）包裹特殊字符，绕过WAF的正则规则匹配。",
    en: "Bypass idea: wrap special characters in uninitialized variables (such as $u) to slip past the WAF's regular expression matching.",
  },
  "waf/modsecurity-bypass.json#8": {
    zh: "构造绕过payload：?host=www.baidu.com;+$u+cat+/etc$u/passwd$u",
    en: "Craft the bypass payload: ?host=www.baidu.com;+$u+cat+/etc$u/passwd$u",
  },
  "waf/modsecurity-bypass.json#9": {
    zh: "HTTP/1.1 200 OK\nroot:x:0:0:root:/root:/bin/bash\n...",
    en: "HTTP/1.1 200 OK\nroot:x:0:0:root:/root:/bin/bash\n...",
  },
  "waf/modsecurity-bypass.json#10": {
    zh: "WAF绕过总结：1. 未初始化变量$u可包裹特殊字符绕过正则匹配 2. 利用;、&&等连接符构造命令链 3. 获得RCE后可写入base64编码的webshell进一步利用 4. 防护建议：升级WAF规则库、添加更多输入验证",
    en: "WAF bypass summary: 1. The uninitialized variable $u can wrap special characters to evade regex matching 2. Command chains are built with separators such as ; and && 3. Once RCE is achieved a base64-encoded webshell can be written for further exploitation 4. Mitigation: update the WAF rule set and add more input validation",
  },
};

/* ------------------------------------------------------------------ *
 * 纯代码类 content → 应放入 codeBlocks 的判定
 * key = "<category>/<file>.json#<stepIndex>"
 * value = { language, caption? }
 * ------------------------------------------------------------------ */
const TO_CODE_BLOCK = {
  "claude-code-dive/bootstrap.json#0": { language: "bash" },
  "claude-code-dive/bootstrap.json#3": { language: "text" },
  "claude-code-dive/bootstrap.json#4": { language: "bash" },
  "claude-code-dive/query-engine-loop.json#3": { language: "json" },
  "claude-code-dive/query-engine-loop.json#5": { language: "typescript" },
  "claude-code-dive/query-engine-loop.json#6": { language: "json" },
  "claude-code-dive/tool-architecture.json#0": { language: "javascript" },
  "claude-code-dive/tool-architecture.json#4": { language: "javascript" },
  "claude-code-dive/tool-architecture.json#6": { language: "text" },
  "claude-code-dive/shell-security.json#1": { language: "bash" },
  "claude-code-dive/shell-security.json#3": { language: "text" },
  "claude-code-dive/shell-security.json#4": { language: "bash" },
  "claude-code-dive/shell-security.json#7": { language: "bash" },
  "claude-code-dive/file-permissions.json#1": { language: "text" },
  "claude-code-dive/file-permissions.json#3": { language: "text" },
  "claude-code-dive/file-permissions.json#5": { language: "text" },
  "claude-code-dive/plugin-ecosystem.json#4": { language: "json" },
  "claude-code-dive/plugin-ecosystem.json#6": { language: "text" },
  "claude-code-dive/multi-agent.json#5": { language: "json" },
  "claude-code-dive/multi-agent.json#6": { language: "text" },
  "claude-code-dive/cli-transport.json#4": { language: "text" },
  "claude-code-dive/cli-transport.json#5": { language: "typescript" },
};

/* ------------------------------------------------------------------ *
 * 图片 Markdown 的 alt 文本翻译表（URL 保持不变）
 * key = 中文 alt 文本
 * ------------------------------------------------------------------ */
const ALT_TEXT = {
  "解密工具界面截图": "Decryption tool interface screenshot",
  "监控快照示例": "Sample surveillance snapshot",
  "手动提取Squashfs过程截图": "Manual Squashfs extraction in progress",
  "Binwalk提取过程对比截图": "Binwalk extraction process comparison",
  "getcfg.php漏洞分析截图": "getcfg.php vulnerability analysis screenshot",
  "H3C固件提取发现shadow文件截图": "Shadow file discovered during H3C firmware extraction",
  "John破解shadow哈希结果截图": "John the Ripper shadow hash cracking result",
  "成功登录H3C设备后台截图": "Successful login to the H3C device backend",
  "H3C设备Telnet连接成功截图": "Successful Telnet connection to the H3C device",
  "BurpSuite扩展与Intruder配置界面": "BurpSuite extension and Intruder configuration",
  "爆破结果与成功率展示": "Brute-force results and success rate",
  "2026-03-26-12.15.03.png": "2026-03-26-12.15.03.png",
  "2026-03-26-12.31.51.png": "2026-03-26-12.31.51.png",
  "2022-06-06-16.14.28.png": "2022-06-06-16.14.28.png",
  "2022-06-06-17.10.40.png": "2022-06-06-17.10.40.png",
};

/* ------------------------------------------------------------------ *
 * 主流程
 * ------------------------------------------------------------------ */
const CJK = /[一-鿿]/;

/** 若 content 是图片 Markdown，则翻译 alt 文本 */
function translateImageAlt(text) {
  const m = text.match(/^!\[([^\]]*)\]\(([^)]*)\)$/);
  if (!m) return null;
  const [, alt, url] = m;
  const enAlt = ALT_TEXT[alt];
  if (!enAlt) return null;
  return { zh: `![${alt}](${url})`, en: `![${enAlt}](${url})` };
}

function main() {
  console.log(DRY ? "🔍 DRY RUN\n" : "🚧 Fixing i18n content...\n");

  let fixed = 0;
  let moved = 0;
  let untranslated = [];

  const dirs = fs.readdirSync(SRC, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

  for (const dirName of dirs) {
    const dirPath = path.join(SRC, dirName);
    for (const fileName of fs.readdirSync(dirPath).filter((f) => f.endsWith(".json"))) {
      const key = `${dirName}/${fileName}`;
      const fullPath = path.join(dirPath, fileName);
      const data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
      let dirty = false;

      data.steps = (data.steps || []).map((step, i) => {
        if (typeof step.content !== "string") return step;

        const stepKey = `${key}#${i}`;
        const next = { ...step };
        delete next.content;

        // 1) 迁移到 codeBlocks
        const codeSpec = TO_CODE_BLOCK[stepKey];
        if (codeSpec) {
          next.codeBlocks = [
            ...(step.codeBlocks || []),
            {
              language: codeSpec.language,
              code: step.content,
              ...(codeSpec.caption ? { caption: codeSpec.caption } : {}),
            },
          ];
          moved++;
          dirty = true;
          return next;
        }

        // 2) 转成双语对象
        const t = TRANSLATIONS[stepKey];
        if (t) {
          next.content = { zh: t.zh, en: t.en };
        } else {
          // 图片 Markdown：翻译 alt 文本
          const img = translateImageAlt(step.content);
          if (img) {
            next.content = img;
          } else if (CJK.test(step.content)) {
            // 含中文但未提供翻译 —— 保持原样并报告
            next.content = { zh: step.content, en: step.content };
            untranslated.push(stepKey);
          } else {
            // 纯 ASCII：两种语言共用同一份文本
            next.content = { zh: step.content, en: step.content };
          }
        }
        fixed++;
        dirty = true;
        return next;
      });

      if (dirty && !DRY) {
        fs.writeFileSync(fullPath, JSON.stringify(data, null, 2) + "\n", "utf-8");
      }
    }
  }

  console.log(`   converted to bilingual: ${fixed}`);
  console.log(`   moved to codeBlocks:    ${moved}`);
  if (untranslated.length) {
    console.log(`\n⚠️  Chinese content without explicit EN translation (kept as-is):`);
    untranslated.forEach((k) => console.log(`   ${k}`));
  }
  console.log(`\n${DRY ? "🔍 DRY RUN complete" : "✅ Done"}\n`);
}

main();
