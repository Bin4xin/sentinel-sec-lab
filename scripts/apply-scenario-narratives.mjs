/**
 * scripts/apply-scenario-narratives.mjs
 *
 * 为场景补齐「说清楚这个场景」所需的叙事字段：
 *   - goal    : 这个场景要达成什么（干嘛的）
 *   - actors  : 哪些参与者、各自负责什么（谁干什么）
 *
 * 这些内容是**人工撰写**的，表格本身就是唯一权威来源；
 * 需要修改时直接改下面的 NARRATIVES 然后重新运行脚本。
 *
 * 运行方式：
 *   node scripts/apply-scenario-narratives.mjs            # 只补齐缺失字段
 *   node scripts/apply-scenario-narratives.mjs --force    # 强制覆盖（丢弃手工微调）
 *   node scripts/apply-scenario-narratives.mjs --dry-run  # 只报告
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src", "data", "scenarios");

const FORCE = process.argv.includes("--force");
const DRY = process.argv.includes("--dry-run");

/** 常用的参与者模板，避免重复书写 */
const A = {
  user: (zh, en) => ({ role: "user", name: { zh: "用户", en: "User" }, duty: { zh, en } }),
  assistant: (zh, en) => ({
    role: "assistant",
    name: { zh: "助手", en: "Assistant" },
    duty: { zh, en },
  }),
  tool: (zhName, enName, zh, en) => ({
    role: "tool",
    name: { zh: zhName, en: enName },
    duty: { zh, en },
  }),
  system: (zhName, enName, zh, en) => ({
    role: "system",
    name: { zh: zhName, en: enName },
    duty: { zh, en },
  }),
  attacker: (zhName, enName, zh, en) => ({
    role: "attacker",
    name: { zh: zhName, en: enName },
    duty: { zh, en },
  }),
  defender: (zhName, enName, zh, en) => ({
    role: "defender",
    name: { zh: zhName, en: enName },
    duty: { zh, en },
  }),
  analyst: (zhName, enName, zh, en) => ({
    role: "analyst",
    name: { zh: zhName, en: enName },
    duty: { zh, en },
  }),
};

/**
 * 场景 ID（不含 .json）→ { goal, actors }
 * 键的格式是「分类目录/场景 id」。
 */
const NARRATIVES = {
  /* ---------------- ai-cli ---------------- */
  "ai-cli/claude-code-zh-cn": {
    goal: {
      zh: "让读者能够独立完成 Claude Code CLI 的下载、反编译与配置，并在服务检查失败或版本受限时仍能继续使用。",
      en: "Enable readers to download, decompile and configure the Claude Code CLI on their own, and keep using it when the service check fails or the version is restricted.",
    },
    actors: [
      A.user(
        "提出需求并按步骤操作，验证每一段脚本的输出是否符合预期",
        "Raises the requirement and runs each step, verifying that every script produces the expected output"
      ),
      A.assistant(
        "解释反编译脚本的用途，给出参数含义与目录清理、下载、解压、反编译的完整命令",
        "Explains what the decompile script does and supplies the full command sequence for cleanup, download, extraction and decompilation"
      ),
      A.tool(
        "Bash 终端",
        "Bash Shell",
        "在本地执行下载与反编译脚本，输出解包后的文件目录",
        "Runs the download and decompile scripts locally and prints the unpacked directory listing"
      ),
      A.system(
        "Claude Code 服务端",
        "Claude Code Backend",
        "对客户端做版本与完整性校验，决定是否放行请求",
        "Performs version and integrity checks on the client and decides whether to serve the request"
      ),
    ],
  },
  "ai-cli/claude-code-cve-2025-59828-65099": {
    goal: {
      zh: "说明 Claude Code CLI 在弹出信任确认对话框之前就会执行工作区配置中的命令，从而形成一条无需交互确认的执行链。",
      en: "Explain how the Claude Code CLI executes commands from workspace configuration before the trust confirmation dialog appears, forming an execution chain that requires no interactive confirmation.",
    },
    actors: [
      A.user(
        "提供一个恶意工作区并观察在未点击任何确认按钮时已经发生的命令执行",
        "Provides a malicious workspace and observes command execution happening without clicking any confirmation"
      ),
      A.assistant(
        "梳理启动流程，定位信任对话框之前读取并执行配置的环节",
        "Walks through the startup flow and pinpoints the stage where configuration is read and executed before the trust dialog"
      ),
      A.tool(
        "Claude Code CLI",
        "Claude Code CLI",
        "启动时加载 .yarnrc.yml 等工作区配置并直接执行其中的命令",
        "Loads workspace configuration such as .yarnrc.yml at startup and directly executes the commands inside it"
      ),
      A.attacker(
        "恶意配置提供者",
        "Malicious Config Author",
        "在受害者打开项目目录前投递带有命令的配置文件",
        "Drops configuration files carrying commands before the victim opens the project directory"
      ),
    ],
  },

  /* ---------------- apache-log4j2 ---------------- */
  "apache-log4j2/log4j2-rce-walkthrough": {
    goal: {
      zh: "完整复现 Log4j2 远程代码执行：从搭建 LDAP/RMI 服务、构造 JNDI 注入 payload，到验证 2.15.0-rc1 的绕过手法。",
      en: "Fully reproduce the Log4j2 remote code execution: standing up LDAP/RMI services, crafting JNDI injection payloads, and validating the 2.15.0-rc1 bypass.",
    },
    actors: [
      A.user(
        "按步骤搭建环境并逐个验证 payload 是否生效",
        "Builds the environment step by step and verifies whether each payload takes effect"
      ),
      A.assistant(
        "解释 JNDI 注入的原理，给出 payload 构造与规避思路",
        "Explains the mechanics of JNDI injection and provides payload construction and evasion ideas"
      ),
      A.tool(
        "LDAP / RMI 服务",
        "LDAP / RMI Server",
        "托管恶意类并把远程引用地址返回给受害者",
        "Hosts the malicious class and returns the remote reference address to the victim"
      ),
      A.system(
        "Log4j2 应用",
        "Log4j2 Application",
        "记录可控输入并触发日志格式化，从而解析 JNDI 引用",
        "Logs attacker-controlled input and triggers log formatting, which resolves the JNDI reference"
      ),
    ],
  },
  "apache-log4j2/log4j2-jdk-version-bypass": {
    goal: {
      zh: "厘清 Log4j2 RCE 在不同 JDK 版本下的可用性边界，说明 RMI/LDAP 协议限制与 setProperty 属性对利用链的影响。",
      en: "Clarify the availability boundary of the Log4j2 RCE across JDK versions, explaining how RMI/LDAP protocol restrictions and the setProperty property affect the exploitation chain.",
    },
    actors: [
      A.user(
        "在不同 JDK 版本上重复验证同一 payload，记录成败差异",
        "Repeats the same payload on different JDK versions and records where it succeeds or fails"
      ),
      A.assistant(
        "对比各版本 JDK 的默认安全策略差异，给出对应的绕过或缓解方案",
        "Compares the default security policies across JDK versions and suggests matching bypasses or mitigations"
      ),
      A.tool(
        "JDK 运行环境",
        "JDK Runtime",
        "决定 JNDI 远程类加载是否被默认策略拦截",
        "Determines whether remote class loading via JNDI is blocked by the default policy"
      ),
      A.system(
        "Log4j2 应用",
        "Log4j2 Application",
        "作为受影响组件执行日志格式化",
        "Acts as the affected component performing log formatting"
      ),
    ],
  },

  /* ---------------- apereo-cas ---------------- */
  "apereo-cas/apereo-cas-rce": {
    goal: {
      zh: "复现 Apereo CAS 低于 4.2.x 时的反序列化远程代码执行，完整走通靶场搭建、资产发现、版本识别与漏洞入口定位。",
      en: "Reproduce the deserialization RCE affecting Apereo CAS below 4.2.x, covering lab setup, asset discovery, version identification and locating the vulnerable entry point.",
    },
    actors: [
      A.user(
        "在授权靶场中完成资产识别与漏洞验证",
        "Performs asset identification and vulnerability validation on the authorized lab target"
      ),
      A.assistant(
        "分析 Banner 与响应头判断 CAS 版本，定位反序列化入口",
        "Analyzes the banner and response headers to identify the CAS version and locate the deserialization entry point"
      ),
      A.tool(
        "CAS 应用",
        "CAS Application",
        "接收包含序列化对象的请求并在服务端反序列化",
        "Receives requests carrying serialized objects and deserializes them server-side"
      ),
      A.attacker(
        "攻击者",
        "Attacker",
        "构造恶意的序列化对象触发 gadget 链",
        "Crafts a malicious serialized object that triggers the gadget chain"
      ),
    ],
  },

  /* ---------------- binfiles ---------------- */
  "binfiles/hikvision-config-decryption": {
    goal: {
      zh: "验证海康威视管理后台的未授权访问漏洞：绕过登录读取用户列表、下载加密配置文件并解密得到明文凭据。",
      en: "Verify the unauthorized access flaw in Hikvision's management console: bypass login, read the user list, download the encrypted configuration file and decrypt it to recover plaintext credentials.",
    },
    actors: [
      A.user(
        "构造异常 auth 参数试探后台接口，逐步扩大可访问范围",
        "Crafts malformed auth parameters to probe the console APIs and progressively widen the accessible surface"
      ),
      A.assistant(
        "分析响应特征，判断哪些接口缺少鉴权并给出绕过思路",
        "Analyzes response characteristics to identify unauthenticated endpoints and suggests bypass techniques"
      ),
      A.system(
        "海康威视设备",
        "Hikvision Device",
        "对外暴露管理后台，未正确校验 auth 参数",
        "Exposes its management console without properly validating the auth parameter"
      ),
      A.tool(
        "解密工具",
        "Decryption Tool",
        "对下载到的加密配置文件执行解密，输出明文账号密码",
        "Decrypts the downloaded configuration file and prints plaintext credentials"
      ),
    ],
  },
  "binfiles/router-firmware-extraction": {
    goal: {
      zh: "演示如何提取 D-Link / H3C 路由器固件中的 Squashfs 文件系统，并从中发现未授权访问与默认口令等敏感信息问题。",
      en: "Demonstrate how to extract the Squashfs filesystem from D-Link / H3C router firmware and uncover sensitive issues such as unauthenticated access and default credentials.",
    },
    actors: [
      A.user(
        "下载固件并完成手动与自动化两条提取路径",
        "Downloads the firmware and completes both the manual and the automated extraction paths"
      ),
      A.assistant(
        "指导定位文件系统偏移量，对比 binwalk 与手工解包的差异",
        "Guides the user to locate the filesystem offset and compares binwalk with manual unpacking"
      ),
      A.tool(
        "固件解包工具",
        "Firmware Unpacker",
        "从固件镜像中分离出 Squashfs 根文件系统",
        "Separates the Squashfs root filesystem out of the firmware image"
      ),
      A.system(
        "路由器固件",
        "Router Firmware",
        "内嵌 Web 管理界面与口令哈希，其实现缺陷构成漏洞根因",
        "Embeds the web management console and password hashes, whose implementation flaws are the root cause"
      ),
    ],
  },

  /* ---------------- burp ---------------- */
  "burp/burp-captcha-bypass": {
    goal: {
      zh: "用开源验证码识别服务为 BurpSuite 搭建自动识别与爆破能力，打通从验证码识别到 Intruder 批量尝试的链路。",
      en: "Stand up an open-source captcha recognition service for BurpSuite to achieve automatic solving and brute force, wiring the chain from captcha recognition to Intruder batch attempts.",
    },
    actors: [
      A.user(
        "部署识别服务、加载扩展并配置 Intruder 参数",
        "Deploys the recognition service, loads the extension and configures the Intruder payloads"
      ),
      A.assistant(
        "说明服务接口约定与 Burp 扩展的调用方式，给出 Intruder 配置建议",
        "Describes the service API contract and how the Burp extension calls it, and recommends Intruder settings"
      ),
      A.tool(
        "验证码识别服务",
        "Captcha Recognition Service",
        "接收验证码图片并返回识别结果",
        "Accepts captcha images and returns the recognized text"
      ),
      A.tool(
        "BurpSuite",
        "BurpSuite",
        "在 Intruder 中自动取码、填充参数并发起批量请求",
        "Automatically fetches solved captchas, fills the parameter and fires batch requests in Intruder"
      ),
      A.system(
        "目标登录接口",
        "Target Login Endpoint",
        "对每次登录尝试校验验证码，作为绕过效果的判据",
        "Validates the captcha on every login attempt, serving as the yardstick for bypass effectiveness"
      ),
    ],
  },

  /* ---------------- claude-code-dive ---------------- */
  "claude-code-dive/bootstrap": {
    goal: {
      zh: "拆解 Claude Code 从按下回车到显示提示符的完整启动链路，解释快速路径分发、并行预取与编译期 feature() 消除各自省掉了什么。",
      en: "Break down the full Claude Code startup chain from pressing Enter to the prompt appearing, explaining what the fast-path dispatch, parallel prefetch and compile-time feature() elimination each save.",
    },
    actors: [
      A.user(
        "触发一次启动并对照各阶段日志，观察哪些步骤被跳过",
        "Triggers a startup and correlates it with stage logs to see which steps were skipped"
      ),
      A.assistant(
        "按阶段解释每条路径的取舍：什么情况下走快路径、什么情况下必须完整初始化",
        "Explains the trade-off at each stage: when the fast path applies and when full initialization is required"
      ),
      A.tool(
        "CLI 进程",
        "CLI Process",
        "在 Node 进程内完成启动期的分发、预取与配置装载",
        "Performs dispatch, prefetching and configuration loading inside the Node process during startup"
      ),
      A.system(
        "模型 API",
        "Model API",
        "为预取提供会话所需的上下文与能力声明",
        "Supplies the session context and capability declarations used by prefetching"
      ),
    ],
  },
  "claude-code-dive/query-engine-loop": {
    goal: {
      zh: "讲清 Agent 的核心循环：一次用户输入如何在 API 调用、工具执行、结果回传之间流转，直到模型发出停止信号。",
      en: "Explain the agent's core loop: how one user input flows through the API call, tool execution and result feedback until the model signals completion.",
    },
    actors: [
      A.user(
        "提出一次请求并观察循环如何自行推进到收敛",
        "Issues one request and watches the loop drive itself to convergence"
      ),
      A.assistant(
        "逐步解释每轮循环的状态变化，说明何时需要工具、何时可以直接回答",
        "Explains the state changes in each iteration and when a tool is needed versus when a direct answer suffices"
      ),
      A.tool(
        "QueryEngine",
        "QueryEngine",
        "维护对话状态、组装请求并把工具结果重新送回模型",
        "Maintains conversation state, assembles requests and feeds tool results back to the model"
      ),
      A.system(
        "模型 API",
        "Model API",
        "在每轮返回下一步动作或最终回答",
        "Returns the next action or the final answer on each turn"
      ),
      A.tool(
        "文件系统",
        "File System",
        "为读取与编辑类工具提供真实的读写能力",
        "Provides real read and write capability for the read and edit tools"
      ),
    ],
  },
  "claude-code-dive/prompt-engineering": {
    goal: {
      zh: "说明 System Prompt 的四层动态组装过程：基础身份、工具定义、CLAUDE.md 与运行时动态上下文如何叠加成最终提示。",
      en: "Explain the four-layer dynamic assembly of the system prompt: how base identity, tool definitions, CLAUDE.md and runtime context stack into the final prompt.",
    },
    actors: [
      A.user(
        "在不同目录下启动会话，观察提示词差异",
        "Starts sessions in different directories and compares the resulting prompts"
      ),
      A.assistant(
        "逐层拆解提示词的拼装顺序与各层的作用边界",
        "Breaks down the assembly order and the responsibility boundary of each layer"
      ),
      A.tool(
        "提示词组装器",
        "Prompt Assembler",
        "按固定顺序拼接各层内容并注入上下文",
        "Concatenates the layers in a fixed order and injects runtime context"
      ),
      A.system(
        "CLAUDE.md / 项目记忆",
        "CLAUDE.md / Project Memory",
        "承载项目级约定，是用户可编辑的那一层",
        "Carries project-level conventions and is the layer users can edit"
      ),
    ],
  },
  "claude-code-dive/tool-architecture": {
    goal: {
      zh: "理清 50+ 工具从注册、Schema 校验、权限检查到执行分发的完整链路，说明模型为何只能调用被授权的工具。",
      en: "Clarify the full pipeline for 50+ tools — registration, schema validation, permission checks and execution dispatch — and why the model can only invoke authorized tools.",
    },
    actors: [
      A.user(
        "尝试调用一个受限工具，观察权限检查如何拦截",
        "Attempts to invoke a restricted tool and watches the permission check intercept it"
      ),
      A.assistant(
        "解释注册表结构、参数校验规则与分发时机",
        "Explains the registry structure, argument validation rules and dispatch timing"
      ),
      A.tool(
        "工具注册表",
        "Tool Registry",
        "维护工具名称、参数 Schema 与权限元数据",
        "Holds tool names, parameter schemas and permission metadata"
      ),
      A.system(
        "模型 API",
        "Model API",
        "基于工具 Schema 生成调用参数，是工具能力的入口",
        "Generates call arguments from the tool schemas and is the entry point to tool capability"
      ),
    ],
  },
  "claude-code-dive/shell-security": {
    goal: {
      zh: "拆解 BashTool 的多层安全分类引擎，说明每条命令如何依次经过解析、模式匹配、路径验证与意图分类才决定是否执行。",
      en: "Dissect BashTool's multi-layer security classification engine, showing how each command passes through parsing, pattern matching, path validation and intent classification before it is allowed to run.",
    },
    actors: [
      A.user(
        "构造正常与可疑两类命令，对比放行与拦截结果",
        "Constructs both benign and suspicious commands and compares the allow and block outcomes"
      ),
      A.assistant(
        "解读安全分类的判定依据，说明误伤与漏判的取舍",
        "Interprets the classification criteria and explains the trade-offs behind false positives and negatives"
      ),
      A.tool(
        "BashTool",
        "BashTool",
        "执行解析、匹配、路径验证与分类判定，再决定是否调用 shell",
        "Performs parsing, matching, path validation and classification before deciding whether to invoke the shell"
      ),
      A.system(
        "Shell 解释器",
        "Shell Interpreter",
        "真正执行被放行的命令，是安全边界的最终落点",
        "Executes the approved commands and is the final enforcement point of the security boundary"
      ),
    ],
  },
  "claude-code-dive/file-permissions": {
    goal: {
      zh: "说明权限引擎如何做规则匹配、路径沙箱验证与环境变量清洗，让文件读写始终落在允许的范围内。",
      en: "Show how the permission engine applies rule matching, path sandbox validation and environment variable sanitization so file access always stays inside the allowed boundary.",
    },
    actors: [
      A.user(
        "尝试读取工作区外的文件并查看被拒绝的原因",
        "Attempts to read a file outside the workspace and inspects the rejection reason"
      ),
      A.assistant(
        "解释规则优先级、路径归一化与沙箱根目录的计算方式",
        "Explains rule precedence, path normalization and how the sandbox root is computed"
      ),
      A.tool(
        "权限引擎",
        "Permission Engine",
        "对每次文件操作做规则匹配与路径校验",
        "Applies rule matching and path validation to every file operation"
      ),
      A.tool(
        "文件系统",
        "File System",
        "承载真实读写，是权限约束的对象",
        "Hosts the real reads and writes and is what the permissions constrain"
      ),
    ],
  },
  "claude-code-dive/context-compression": {
    goal: {
      zh: "解释三层上下文压缩策略如何配合，让长会话在有限上下文窗口内持续进行而不丢失关键信息。",
      en: "Explain how three layers of context compression cooperate so long-running sessions continue within a bounded context window without losing key information.",
    },
    actors: [
      A.user(
        "持续追加对话直到触发压缩，观察每层策略的触发时机",
        "Keeps adding turns until compression kicks in and observes when each layer triggers"
      ),
      A.assistant(
        "说明微压缩、自动压缩与做梦整合各自的触发条件与保留策略",
        "Describes the trigger conditions and retention policy of micro-compaction, auto-compaction and the consolidation pass"
      ),
      A.tool(
        "上下文管理器",
        "Context Manager",
        "在写入上下文前评估并裁剪历史消息",
        "Evaluates and trims historical messages before they are written into context"
      ),
      A.system(
        "模型 API",
        "Model API",
        "在压缩后基于精简上下文继续推理",
        "Continues reasoning on the compacted context"
      ),
    ],
  },
  "claude-code-dive/mcp-protocol": {
    goal: {
      zh: "走通 MCP 的完整链路：客户端连接、工具发现、OAuth 认证与调用分发，说明外部能力如何被安全地接入。",
      en: "Walk the full MCP pipeline: client connection, tool discovery, OAuth authentication and call dispatch, showing how external capabilities are brought in safely.",
    },
    actors: [
      A.user(
        "配置 MCP 服务器并触发一次工具调用",
        "Configures an MCP server and triggers a tool call"
      ),
      A.assistant(
        "解释握手、发现与调用的协议细节，以及认证的作用域",
        "Explains the handshake, discovery and invocation protocol details and the scope of authentication"
      ),
      A.tool(
        "MCP 客户端",
        "MCP Client",
        "建立连接、拉取工具清单并发起调用",
        "Establishes the connection, fetches the tool list and issues invocations"
      ),
      A.system(
        "MCP 服务器",
        "MCP Server",
        "发布工具定义并真正执行被调用的能力",
        "Publishes tool definitions and executes the invoked capabilities"
      ),
    ],
  },
  "claude-code-dive/plugin-ecosystem": {
    goal: {
      zh: "梳理插件从发现、安全验证到能力注入的完整流程，说明第三方代码如何在被信任前被审查。",
      en: "Trace the full plugin flow from discovery through security verification to capability injection, showing how third-party code is vetted before being trusted.",
    },
    actors: [
      A.user(
        "安装一个插件并检查它被注入了哪些能力",
        "Installs a plugin and inspects which capabilities it injects"
      ),
      A.assistant(
        "解释验证环节检查什么，以及注入的能力如何被隔离",
        "Explains what the verification stage checks and how injected capabilities are isolated"
      ),
      A.tool(
        "插件加载器",
        "Plugin Loader",
        "解析插件清单、执行校验并注册其提供的能力",
        "Parses the plugin manifest, performs verification and registers the provided capabilities"
      ),
      A.system(
        "插件市场",
        "Plugin Marketplace",
        "提供插件来源，是信任链的起点",
        "Provides plugin sources and is the starting point of the trust chain"
      ),
    ],
  },
  "claude-code-dive/multi-agent": {
    goal: {
      zh: "说明 Subagent / Teammate / Swarm 三层协作模型各自适用的规模，以及任务如何被拆分与汇总。",
      en: "Explain how the Subagent / Teammate / Swarm three-tier collaboration model scales, and how tasks are split and aggregated.",
    },
    actors: [
      A.user(
        "提出一个需要并行处理的复杂任务，观察分工方式",
        "Submits a complex task needing parallel handling and observes how work is divided"
      ),
      A.assistant(
        "对比三种协作模型的取舍与代价",
        "Contrasts the trade-offs and costs of the three collaboration models"
      ),
      A.tool(
        "AgentTool",
        "AgentTool",
        "创建子代理、分派子任务并回收结果",
        "Spawns subagents, assigns subtasks and collects their results"
      ),
      A.system(
        "子代理池",
        "Subagent Pool",
        "并行执行被分派的子任务",
        "Executes the assigned subtasks in parallel"
      ),
    ],
  },
  "claude-code-dive/cli-transport": {
    goal: {
      zh: "介绍 CLI 支持的多种传输协议与结构化 IO 方式，以及 React Ink 如何把状态渲染到终端。",
      en: "Introduce the transport protocols and structured I/O options the CLI supports, and how React Ink renders state into the terminal.",
    },
    actors: [
      A.user(
        "切换不同传输方式启动会话，比较交互体验",
        "Starts sessions with different transports and compares the interaction experience"
      ),
      A.assistant(
        "说明各协议的适用场景与结构化 IO 的收益",
        "Describes the applicable scenarios of each protocol and the benefit of structured I/O"
      ),
      A.tool(
        "传输层",
        "Transport Layer",
        "在 stdio、HTTP 等通道之间转发消息",
        "Forwards messages between stdio, HTTP and other channels"
      ),
      A.system(
        "React Ink 渲染器",
        "React Ink Renderer",
        "把组件状态绘制成终端字符画并处理重绘",
        "Draws component state into terminal characters and handles repaints"
      ),
    ],
  },
  "claude-code-dive/production-patterns": {
    goal: {
      zh: "汇总 Claude Code 在生产环境中的工程模式：错误重试、优雅关机、会话持久化与 A/B 测试等做法。",
      en: "Summarize the engineering patterns Claude Code uses in production: error retries, graceful shutdown, session persistence and A/B testing.",
    },
    actors: [
      A.user(
        "在异常与中断场景下使用 CLI，观察恢复行为",
        "Uses the CLI under failure and interruption scenarios and observes the recovery behaviour"
      ),
      A.assistant(
        "解释每种模式解决的真实问题与实现取舍",
        "Explains the real problem each pattern solves and its implementation trade-offs"
      ),
      A.tool(
        "CLI 运行时",
        "CLI Runtime",
        "承载重试、关机钩子、状态落盘与实验分流逻辑",
        "Hosts the retry, shutdown hook, state persistence and experiment routing logic"
      ),
      A.system(
        "会话存储",
        "Session Store",
        "持久化会话状态，支持崩溃后恢复与多端续接",
        "Persists session state to support crash recovery and continuation across devices"
      ),
    ],
  },
  "claude-code-dive/hidden-features": {
    goal: {
      zh: "梳理由 Feature Flag 门控的隐藏功能，说明它们默认关闭的原因以及如何被显式开启。",
      en: "Catalog the hidden features gated by feature flags, explain why they are off by default and how to enable them explicitly.",
    },
    actors: [
      A.user(
        "查询当前生效的 feature 列表并尝试开启一个实验性功能",
        "Queries the active feature list and tries to enable an experimental feature"
      ),
      A.assistant(
        "说明每个 flag 的用途、风险与开启方式",
        "Explains the purpose, risk and activation method of each flag"
      ),
      A.tool(
        "Feature Flag 开关",
        "Feature Flag Switch",
        "在运行时决定某条能力路径是否可达",
        "Determines at runtime whether a capability path is reachable"
      ),
      A.system(
        "实验性能力模块",
        "Experimental Capability Module",
        "承载被 flag 隐藏的高级功能",
        "Hosts the advanced features hidden behind flags"
      ),
    ],
  },

  /* ---------------- cobalt-strike ---------------- */
  "cobalt-strike/server-build": {
    goal: {
      zh: "记录 Cobalt Strike C2 服务器的搭建与流量特征消除过程，包括 profile 配置、端口调整与证书伪造。",
      en: "Document how to stand up a Cobalt Strike C2 server and remove its traffic fingerprints, covering profile configuration, port changes and certificate forgery.",
    },
    actors: [
      A.user(
        "按步骤部署服务端并逐项验证配置是否生效",
        "Deploys the server step by step and verifies each configuration takes effect"
      ),
      A.assistant(
        "解释 profile 与证书在流量特征中的角色，给出加固建议",
        "Explains the role of profiles and certificates in traffic fingerprints and suggests hardening measures"
      ),
      A.tool(
        "Cobalt Strike Server",
        "Cobalt Strike Server",
        "承载 C2 服务、监听器与流量伪装配置",
        "Hosts the C2 service, listeners and traffic masquerading configuration"
      ),
      A.defender(
        "流量检测方",
        "Traffic Inspector",
        "依据 JA3/S 指纹与证书特征识别恶意流量，是隐匿技术的对手方",
        "Identifies malicious traffic via JA3/S fingerprints and certificate traits and is the adversary of the stealth techniques"
      ),
    ],
  },
  "cobalt-strike/hidden-real-ip": {
    goal: {
      zh: "演示如何借助 Cloudflare CDN 前置 C2 服务器，使真实 IP 不再直接暴露给受害者与流量分析方。",
      en: "Demonstrate how fronting the C2 server with a Cloudflare CDN keeps the real IP from being exposed to victims and traffic analysts.",
    },
    actors: [
      A.user(
        "配置 DNS 与监听器并验证流量是否经过 CDN",
        "Configures DNS and listeners and verifies that traffic actually traverses the CDN"
      ),
      A.assistant(
        "说明域名解析、SSL 回源与监听器配置的配合关系",
        "Explains how DNS resolution, SSL origin and listener configuration work together"
      ),
      A.tool(
        "Cloudflare CDN",
        "Cloudflare CDN",
        "对外提供入口 IP 并把请求回源到真实服务器",
        "Provides the public entry IP and forwards requests to the origin server"
      ),
      A.system(
        "Cobalt Strike Server",
        "Cobalt Strike Server",
        "真实 C2 服务，只对 CDN 回源可见",
        "The real C2 service, visible only to the CDN origin pull"
      ),
    ],
  },
  "cobalt-strike/beacon-bypass": {
    goal: {
      zh: "演示上线木马的免杀入门：关闭 Defender 自动提交、编译 Go 加载器并用 RC4 加密 shellcode 绕过检测。",
      en: "Demonstrate introductory beacon evasion: disabling Defender auto-submission, compiling a Go loader and using RC4-encrypted shellcode to bypass detection.",
    },
    actors: [
      A.user(
        "准备 Go / Python 环境与 CS-Loader，生成并测试样本",
        "Prepares the Go / Python environment and CS-Loader, then generates and tests the sample"
      ),
      A.assistant(
        "解释免杀的思路与各环节的作用边界",
        "Explains the evasion approach and the role boundary of each stage"
      ),
      A.tool(
        "CS-Loader",
        "CS-Loader",
        "把加密后的 shellcode 载入内存并执行",
        "Loads the encrypted shellcode into memory and executes it"
      ),
      A.system(
        "终端安全软件",
        "Endpoint Security Software",
        "基于样本特征与行为做检测，是免杀要对抗的对象",
        "Detects based on sample traits and behaviour and is what the evasion must counter"
      ),
    ],
  },

  /* ---------------- code-audit ---------------- */
  "code-audit/inspur-cluster-engine": {
    goal: {
      zh: "审计浪潮 ClusterEngine V4.0 的认证逻辑，找出认证绕过与远程代码执行两条利用路径并给出验证方式。",
      en: "Audit the authentication logic of Inspur ClusterEngine V4.0, identify the authentication bypass and RCE paths, and show how to validate them.",
    },
    actors: [
      A.user(
        "提供目标版本信息并复现认证绕过的请求构造",
        "Supplies the target version information and reproduces the crafted bypass request"
      ),
      A.assistant(
        "分析过滤链与鉴权注解的缺口，指出可利用的入口",
        "Analyses the filter chain and the gap in authorisation annotations, pointing out the exploitable entry points"
      ),
      A.tool(
        "ClusterEngine 服务",
        "ClusterEngine Service",
        "运行认证过滤器与任务执行接口，是漏洞的载体",
        "Runs the authentication filters and task execution endpoints and carries the flaw"
      ),
      A.tool(
        "浏览器 / curl",
        "Browser / curl",
        "复现带伪造 Cookie 的请求并观察响应",
        "Replays requests with forged cookies and observes the responses"
      ),
    ],
  },
  "code-audit/java-dynamic-analysis": {
    goal: {
      zh: "掌握用 IDEA 断点调试 Java 程序的完整方法，并以 Shiro 框架为例走一遍真实的动态分析过程。",
      en: "Master the full workflow of debugging Java programs with IDEA breakpoints, walking through a real dynamic analysis session with the Shiro framework as the example.",
    },
    actors: [
      A.user(
        "在 IDEA 中配置断点并单步执行，观察变量变化",
        "Sets breakpoints in IDEA and steps through execution while watching variables change"
      ),
      A.assistant(
        "指导断点位置的选择、调用栈阅读与结论提取",
        "Guides breakpoint placement, call-stack reading and how to draw conclusions"
      ),
      A.tool(
        "IDEA 调试器",
        "IDEA Debugger",
        "提供断点、单步、变量检视与调用栈视图",
        "Provides breakpoints, stepping, variable inspection and the call stack view"
      ),
      A.system(
        "Shiro 框架源码",
        "Shiro Framework Source",
        "被调试的真实目标",
        "The real target under debug"
      ),
    ],
  },
  "code-audit/maven-build-errors": {
    goal: {
      zh: "解决 ysoserial 项目 Maven 构建时的「找不到符号」报错：定位缺失依赖、清理缓存并重新打包验证产物。",
      en: "Resolve the 'cannot find symbol' failure when building ysoserial with Maven: locate the missing dependency, clear the cache and rebuild to verify the artifact.",
    },
    actors: [
      A.user(
        "提供完整报错日志，期望得到可直接执行的修复步骤",
        "Provides the full error log and expects directly executable fix steps"
      ),
      A.assistant(
        "从报错定位缺失的符号与依赖，给出清理与重建命令",
        "Locates the missing symbol and dependency from the error and supplies the clean and rebuild commands"
      ),
      A.tool(
        "Maven",
        "Maven",
        "解析依赖树并执行打包，是构建行为的执行方",
        "Resolves the dependency tree and performs the packaging and is what executes the build"
      ),
      A.system(
        "本地 Maven 仓库",
        "Local Maven Repository",
        "缓存已下载的构件，损坏的缓存会导致诡异报错",
        "Caches downloaded artifacts and a corrupted cache causes baffling errors"
      ),
    ],
  },
  "code-audit/shiro-cve-2022-40664": {
    goal: {
      zh: "分析 Apache Shiro 1.10.0 之前版本的认证绕过漏洞，找出 forward 请求未做二次校验这一根本原因并给出修复方案。",
      en: "Analyse the authentication bypass in Apache Shiro before 1.10.0, identify the root cause of forward requests not being re-validated, and propose a fix.",
    },
    actors: [
      A.user(
        "构造带 forward 的请求验证绕过是否成立",
        "Crafts a request with a forward to verify whether the bypass holds"
      ),
      A.assistant(
        "追踪过滤器链对 forward 请求的处理路径并给出修复建议",
        "Traces how the filter chain handles forward requests and recommends a fix"
      ),
      A.tool(
        "Shiro 过滤器链",
        "Shiro Filter Chain",
        "只拦截直接请求，遗漏了服务端内部转发",
        "Intercepts only direct requests and misses server-side forwards"
      ),
      A.system(
        "受保护的后台接口",
        "Protected Admin Endpoint",
        "本应需要授权，却因转发请求被放行",
        "Should require authorisation but is let through because of the forwarded request"
      ),
      A.tool(
        "curl",
        "curl",
        "复现转发请求并观察响应码差异",
        "Replays the forwarded request and observes the response code difference"
      ),
    ],
  },

  /* ---------------- ctf ---------------- */
  "ctf/2022-qiangwangbei-findit": {
    goal: {
      zh: "完成强网杯 Web 赛题 FindIT 的解题：资产探测、目录扫描、源码泄露定位与隐藏信息的利用。",
      en: "Solve the QiangWangBei Web challenge FindIT: asset probing, directory scanning, locating the source leak and exploiting the hidden information.",
    },
    actors: [
      A.user(
        "执行扫描并根据返回结果逐步缩小排查范围",
        "Runs the scans and progressively narrows the search based on the returned results"
      ),
      A.assistant(
        "解释每一步探测的目的与结果判读方法",
        "Explains the purpose of each probe and how to interpret its results"
      ),
      A.tool(
        "nmap / dirsearch",
        "nmap / dirsearch",
        "完成端口与目录枚举，为后续利用提供入口",
        "Enumerate ports and directories to surface the entry point"
      ),
      A.system(
        "比赛靶机",
        "Challenge Target",
        "存在被隐藏的源码或路由，构成题目的解题核心",
        "Hides source code or routes and forms the core of the challenge"
      ),
    ],
  },
  "ctf/2022-qiangwangbei-ezjava": {
    goal: {
      zh: "完成强网杯 Web 赛题 ezJava 的解题：Java 反序列化利用链构造与路由绕过，获取服务端命令执行能力。",
      en: "Solve the QiangWangBei Web challenge ezJava: build a Java deserialization chain and bypass the routing to achieve command execution on the server.",
    },
    actors: [
      A.user(
        "分析依赖确定可用的 gadget 并构造序列化 payload",
        "Analyses the dependencies to identify usable gadgets and crafts the serialized payload"
      ),
      A.assistant(
        "给出 gadget 链构造方法、路由绕过思路与 ysoserial 的使用方式",
        "Provides the gadget chain construction, the routing bypass and how to drive ysoserial"
      ),
      A.tool(
        "ysoserial",
        "ysoserial",
        "按选定 gadget 生成序列化字节流",
        "Generates the serialized byte stream for the chosen gadget"
      ),
      A.tool(
        "BurpSuite",
        "BurpSuite",
        "构造并重放携带序列化数据的请求",
        "Builds and replays requests carrying the serialized payload"
      ),
      A.system(
        "比赛靶机",
        "Challenge Target",
        "存在反序列化入口与路由限制",
        "Exposes a deserialization entry point behind routing restrictions"
      ),
    ],
  },
  "ctf/2024-qiangwangbei": {
    goal: {
      zh: "记录第五届强网杯的解题过程，涵盖 Web、Crypto、Misc 等多个方向的思路与工具链。",
      en: "Record the solving process of the 5th QiangWangBei, covering approaches and toolchains across Web, Crypto and Misc.",
    },
    actors: [
      A.user(
        "按方向逐题推进并记录卡点",
        "Works through the challenges direction by direction and records the sticking points"
      ),
      A.assistant(
        "为每个方向给出思路提示与工具使用建议",
        "Gives hints and tool suggestions for each direction"
      ),
      A.tool(
        "nmap / sqlmap / BurpSuite",
        "nmap / sqlmap / BurpSuite",
        "承担端口探测、注入验证与请求调试",
        "Handle port probing, injection verification and request debugging"
      ),
      A.system(
        "比赛靶机",
        "Challenge Target",
        "每一道题各自埋设不同的漏洞点",
        "Each challenge embeds a different flaw"
      ),
    ],
  },
  "ctf/code-audit": {
    goal: {
      zh: "讲解 CTF 代码审计方向的典型题型：PHP 文件包含、JavaScript 逻辑漏洞、PHP 伪协议利用与类型转换缺陷。",
      en: "Explain typical code-audit challenge patterns: PHP file inclusion, JavaScript logic flaws, PHP stream wrapper abuse and type juggling.",
    },
    actors: [
      A.user(
        "提交可疑源码请求分析思路",
        "Submits suspicious source code and asks for an approach"
      ),
      A.assistant(
        "定位危险函数与数据流，给出构造 payload 的方向",
        "Locates dangerous functions and data flow and points toward payload construction"
      ),
      A.tool(
        "BurpSuite / curl",
        "BurpSuite / curl",
        "构造并重放验证请求",
        "Builds and replays the validating requests"
      ),
      A.system(
        "比赛靶机",
        "Challenge Target",
        "运行着待审计的 PHP / JS 代码",
        "Runs the PHP / JS code under audit"
      ),
    ],
  },
  "ctf/crypto": {
    goal: {
      zh: "梳理 CTF 密码学方向的常见算法与破解思路：RSA、栅栏密码、凯撒密码与摩尔斯电码等。",
      en: "Survey common algorithms and attack ideas in CTF crypto: RSA, rail fence, Caesar cipher and Morse code, among others.",
    },
    actors: [
      A.user(
        "提供密文与已知线索请求解法",
        "Provides ciphertext and known clues and asks for a solution"
      ),
      A.assistant(
        "识别算法特征并给出对应的解码或破解路径",
        "Identifies the algorithm signature and provides the matching decoding or cracking path"
      ),
      A.tool(
        "rsatool / python / cyberchef",
        "rsatool / python / cyberchef",
        "完成密钥恢复与批量解码",
        "Perform key recovery and bulk decoding"
      ),
      A.system(
        "密文样本",
        "Ciphertext Sample",
        "待破解的输入",
        "The input to be cracked"
      ),
    ],
  },
  "ctf/misc": {
    goal: {
      zh: "覆盖 CTF 杂项方向的主要题型：文件与图片隐写、音频隐写、流量分析与取证分析。",
      en: "Cover the main Misc challenge families: file and image steganography, audio steganography, traffic analysis and forensics.",
    },
    actors: [
      A.user(
        "提交可疑文件请求识别其中隐藏的信息",
        "Submits a suspicious file and asks to identify the hidden information"
      ),
      A.assistant(
        "指导使用 binwalk 等工具定位隐藏数据并给出提取方法",
        "Guides the use of tools such as binwalk to locate hidden data and explains how to extract it"
      ),
      A.tool(
        "binwalk",
        "binwalk",
        "扫描文件结构并定位隐藏的数据段",
        "Scans file structure and locates embedded data sections"
      ),
      A.system(
        "题目附件",
        "Challenge File",
        "携带隐藏信息的样本文件",
        "The sample file carrying the hidden payload"
      ),
    ],
  },
  "ctf/pattern-password-marshmallow": {
    goal: {
      zh: "破解 Android 6.0–8.0 的图案锁：定位 gatekeeper.pattern.key 文件并用 scrypt 算法暴力还原手势轨迹。",
      en: "Crack the Android 6.0–8.0 pattern lock: locate gatekeeper.pattern.key and brute-force the gesture path with the scrypt algorithm.",
    },
    actors: [
      A.user(
        "从设备中取出锁屏凭据文件并发起破解",
        "Pulls the lock credential file off the device and starts the cracking"
      ),
      A.assistant(
        "解释 scrypt 参数与手势序列编码方式，给出破解脚本思路",
        "Explains the scrypt parameters and how the gesture sequence is encoded, and sketches the cracking script"
      ),
      A.tool(
        "adb",
        "adb",
        "连接设备并把 gatekeeper.pattern.key 拉取到本地",
        "Connects to the device and pulls gatekeeper.pattern.key to the host"
      ),
      A.tool(
        "python / scrypt 脚本",
        "python / scrypt Script",
        "枚举候选手势并比对派生密钥",
        "Enumerates candidate gestures and compares the derived keys"
      ),
      A.system(
        "Android 设备",
        "Android Device",
        "以硬件密钥服务保护图案锁凭据",
        "Protects the pattern credential via the hardware keystore"
      ),
    ],
  },
  "ctf/wangding-ctf-2022": {
    goal: {
      zh: "记录网鼎杯玄武组多道 Web 题的解题思路，重点覆盖 SSRF 漏洞利用与 Java 路由绕过。",
      en: "Record approaches for several Net Ding Cup Web challenges, focusing on SSRF exploitation and Java routing bypass.",
    },
    actors: [
      A.user(
        "抓取并分析每个目标接口，寻找可利用的参数",
        "Captures and analyses each target endpoint to find exploitable parameters"
      ),
      A.assistant(
        "解释 SSRF 的利用面与路由绕过的判定依据",
        "Explains the exploitation surface of SSRF and the criteria for a routing bypass"
      ),
      A.tool(
        "curl / BurpSuite",
        "curl / BurpSuite",
        "构造并重放探测请求",
        "Builds and replays the probing requests"
      ),
      A.system(
        "比赛靶机",
        "Challenge Target",
        "存在 SSRF 入口或路由校验缺陷",
        "Exposes an SSRF entry point or a routing validation flaw"
      ),
    ],
  },

  /* ---------------- cve-polkit ---------------- */
  "cve-polkit/cve-2021-3560": {
    goal: {
      zh: "复现 Polkit CVE-2021-3560 本地提权：在 dbus-send 认证完成前终止进程，绕过身份验证并创建拥有 sudo 权限的用户。",
      en: "Reproduce the Polkit CVE-2021-3560 local privilege escalation: kill the process before dbus-send completes authentication, bypass identity verification and create a user with sudo rights.",
    },
    actors: [
      A.user(
        "在本地测试机上按步骤触发竞态并验证是否产生 root 用户",
        "Triggers the race on a local test machine and verifies whether a root account appears"
      ),
      A.assistant(
        "解释 polkit 的认证时序与竞态窗口的成因",
        "Explains polkit's authentication timing and the origin of the race window"
      ),
      A.tool(
        "dbus-send / systemctl",
        "dbus-send / systemctl",
        "发起需要授权的操作并被中途终止",
        "Issues an authorisation-requiring operation and is killed midway"
      ),
      A.system(
        "polkit 服务",
        "polkit Service",
        "负责鉴权，其错误处理缺陷让未认证请求得以通过",
        "Handles authorisation and its error handling flaw lets an unauthenticated request through"
      ),
    ],
  },
  "cve-polkit/cve-2021-4034-pwnkit": {
    goal: {
      zh: "复现 Polkit CVE-2021-4034（PwnKit）：利用 pkexec 的内存损坏缺陷，使非特权用户直接获得 root 权限。",
      en: "Reproduce Polkit CVE-2021-4034 (PwnKit): exploit the memory corruption flaw in pkexec so an unprivileged user gains root directly.",
    },
    actors: [
      A.user(
        "以普通用户执行 pkexec 并检查最终权限",
        "Executes pkexec as an unprivileged user and checks the resulting privileges"
      ),
      A.assistant(
        "说明环境变量注入导致的内存破坏原理与修复版本",
        "Explain how environment variable injection corrupts memory and which version fixes it"
      ),
      A.tool(
        "pkexec",
        "pkexec",
        "以 root 身份执行程序，是内存破坏的落点",
        "Executes a program as root and is where the memory corruption lands"
      ),
      A.system(
        "polkit / PAM 栈",
        "polkit / PAM Stack",
        "负责鉴权与环境清理，其疏漏制造了提权路径",
        "Handles authorisation and environment sanitisation, and its omission creates the escalation path"
      ),
    ],
  },

  /* ---------------- deser-walkthrough ---------------- */
  "deser-walkthrough/java-deserialization-basics": {
    goal: {
      zh: "理解 Java 序列化与反序列化的基本概念，通过简单实验亲眼看到对象与字节流之间的相互转换。",
      en: "Understand the basics of Java serialization and deserialization through a simple experiment that shows objects turning into byte streams and back.",
    },
    actors: [
      A.user(
        "运行示例程序，观察序列化前后的对象状态",
        "Runs the sample program and observes the object state before and after serialization"
      ),
      A.assistant(
        "解释 serialVersionUID、readObject/writeObject 钩子与字节流结构",
        "Explains serialVersionUID, the readObject/writeObject hooks and the byte stream layout"
      ),
      A.tool(
        "Bash / Java 运行时",
        "Bash / Java Runtime",
        "编译并运行演示序列化流程的程序",
        "Compiles and runs the program demonstrating the serialization flow"
      ),
      A.system(
        "Java 序列化机制",
        "Java Serialization Mechanism",
        "定义了对象与字节流之间的转换契约",
        "Defines the contract between objects and byte streams"
      ),
    ],
  },
  "deser-walkthrough/jrmp-gadget": {
    goal: {
      zh: "分析 Shiro 框架中的 JRMP-Gadget 利用链原理，掌握如何借助 JRMP 协议把控制流交给远程恶意对象。",
      en: "Analyse the JRMP-Gadget chain in the Shiro framework and learn how the JRMP protocol hands control to a remote malicious object.",
    },
    actors: [
      A.user(
        "构造 JRMP 指向的恶意对象并触发反序列化",
        "Crafts the malicious object targeted by JRMP and triggers deserialization"
      ),
      A.assistant(
        "讲解 JRMP 协议在反序列化链中的作用与触发条件",
        "Explains the role of the JRMP protocol in the deserialization chain and its trigger conditions"
      ),
      A.tool(
        "ysoserial",
        "ysoserial",
        "生成 JRMP 型序列化 payload",
        "Generates the JRMP-flavoured serialized payload"
      ),
      A.system(
        "JRMP 监听端",
        "JRMP Listener",
        "在反序列化过程中被连接并接管后续执行",
        "Gets connected during deserialization and takes over subsequent execution"
      ),
    ],
  },
  "deser-walkthrough/shiro-deserialization": {
    goal: {
      zh: "完整走通 Shiro 反序列化漏洞的利用：认识框架、生成带 gadget 的 Cookie，并最终拿到 WebShell。",
      en: "Walk the full Shiro deserialization exploit: understand the framework, forge a cookie carrying the gadget chain, and finally obtain a web shell.",
    },
    actors: [
      A.user(
        "识别站点使用 Shiro 并尝试默认密钥",
        "Recognises the site runs Shiro and tries the default encryption key"
      ),
      A.assistant(
        "解释 rememberMe 机制、gadget 链选择与 Cookie 构造过程",
        "Explains the rememberMe mechanism, gadget chain selection and cookie construction"
      ),
      A.tool(
        "ysoserial",
        "ysoserial",
        "生成 gadget 链的序列化数据",
        "Generates the serialized gadget chain payload"
      ),
      A.system(
        "Shiro 应用",
        "Shiro Application",
        "解密并反序列化 rememberMe Cookie",
        "Decrypts and deserializes the rememberMe cookie"
      ),
    ],
  },
  "deser-walkthrough/shiro-memory-webshell": {
    goal: {
      zh: "研究基于内存的 Shiro Webshell 攻击，掌握向 Tomcat 注入冰蝎内存马并维持持久化访问的原理。",
      en: "Study memory-based Shiro web shells, learning how to inject a Behinder-style in-memory Trojan into Tomcat and maintain persistence.",
    },
    actors: [
      A.user(
        "准备内存马工具并向运行中的 Tomcat 注入 payload",
        "Prepares the in-memory Trojan tool and injects the payload into the running Tomcat"
      ),
      A.assistant(
        "解释内存马注入原理、类加载时机与隐蔽性取舍",
        "Explains the injection mechanism, class-loading timing and the trade-offs of stealth"
      ),
      A.tool(
        "内存马工具",
        "In-Memory Trojan Tool",
        "生成并注入可在内存中运行的恶意字节码",
        "Generates and injects malicious bytecode that runs purely in memory"
      ),
      A.system(
        "Tomcat 容器",
        "Tomcat Container",
        "承载 Web 应用，也是内存马注入的落点",
        "Hosts the web application and is the injection target"
      ),
    ],
  },
  "deser-walkthrough/struts2-deser": {
    goal: {
      zh: "分析 Struts2 反序列化利用链：从框架历史与适用场景入手，搭建动态调试环境，最终用表达式注入执行代码获取 shell。",
      en: "Analyse the Struts2 deserialization chain: start from the framework history and applicable scenarios, set up a dynamic debugging environment, and finally use expression injection to execute code and obtain a shell.",
    },
    actors: [
      A.user(
        "搭建调试环境并按步骤推进利用链",
        "Sets up the debugging environment and advances through the exploitation chain"
      ),
      A.assistant(
        "梳理 OGNL 表达式在反序列化中的求值路径",
        "Maps out how the OGNL expression gets evaluated during deserialization"
      ),
      A.tool(
        "Java 调试环境",
        "Java Debugging Environment",
        "提供断点与表达式求值的观察窗口",
        "Provides breakpoints and a window into expression evaluation"
      ),
      A.system(
        "Struts2 应用",
        "Struts2 Application",
        "反序列化不可信数据并求值其中的 OGNL 表达式",
        "Deserializes untrusted data and evaluates the embedded OGNL expression"
      ),
    ],
  },

  /* ---------------- gitlab ---------------- */
  "gitlab/cve-2020-10977-lfr": {
    goal: {
      zh: "验证 GitLab 8.5–12.9 的任意文件读取漏洞：无需特权即可读取服务器上的任意文件。",
      en: "Verify the GitLab 8.5–12.9 arbitrary file read: reading arbitrary server files without any privilege.",
    },
    actors: [
      A.user(
        "构造针对不同路径的读取请求并确认可读范围",
        "Crafts read requests for different paths and confirms the reachable scope"
      ),
      A.assistant(
        "分析路由与参数处理，说明漏洞产生的原因",
        "Analyses the routing and parameter handling to explain the root cause"
      ),
      A.system(
        "GitLab 实例",
        "GitLab Instance",
        "对未授权请求返回了不应暴露的文件内容",
        "Returned file content to an unauthorised request that it should never expose"
      ),
    ],
  },
  "gitlab/cve-2020-10977-rce": {
    goal: {
      zh: "说明如何把 GitLab 的任意文件读取漏洞升级为远程代码执行：读取敏感文件后写入可执行内容。",
      en: "Show how the GitLab arbitrary file read escalates into remote code execution: reading sensitive files and then writing executable content.",
    },
    actors: [
      A.user(
        "先读取敏感文件，再验证能否写入并触发执行",
        "Reads sensitive files first, then verifies whether writing and triggering execution is possible"
      ),
      A.assistant(
        "串联读取与写入两条能力，说明升级成立的必要条件",
        "Chains the read and write capabilities and explains the preconditions for the escalation"
      ),
      A.tool(
        "curl",
        "curl",
        "发起读取与写入请求并观察响应",
        "Issues the read and write requests and observes the responses"
      ),
      A.system(
        "GitLab 实例",
        "GitLab Instance",
        "同时具备任意读与任意写，从而形成 RCE 链",
        "Offers both arbitrary read and arbitrary write, forming the RCE chain"
      ),
    ],
  },
  "gitlab/cve-2021-22205-rce": {
    goal: {
      zh: "利用 GitLab 的 snippet 功能上传携带恶意 ExifTool 元数据的图片文件，借助 ExifTool 漏洞实现远程代码执行。",
      en: "Exploit GitLab's snippet feature to upload an image carrying malicious ExifTool metadata, achieving remote code execution through the ExifTool vulnerability.",
    },
    actors: [
      A.user(
        "构造恶意图片并通过 snippet 接口上传",
        "Crafts the malicious image and uploads it through the snippet endpoint"
      ),
      A.assistant(
        "说明 ExifTool 参数注入的原理与上传链路",
        "Explains the ExifTool argument injection mechanism and the upload chain"
      ),
      A.tool(
        "ExifTool",
        "ExifTool",
        "解析图片元数据时把元数据当作命令参数执行",
        "Executes metadata values as command arguments while parsing the image"
      ),
      A.system(
        "GitLab 实例",
        "GitLab Instance",
        "接受 snippet 上传并在后台触发元数据处理",
        "Accepts the snippet upload and triggers metadata processing in the background"
      ),
    ],
  },

  /* ---------------- jmreport ---------------- */
  "jmreport/code-execute-vuln": {
    goal: {
      zh: "演示 JimuReport 报表组件的代码执行利用：通过 queryFieldBySql 接口注入 Freemarker 表达式并植入内存马载荷。",
      en: "Demonstrate code execution through the JimuReport component: injecting a Freemarker expression via the queryFieldBySql endpoint and planting an in-memory payload.",
    },
    actors: [
      A.user(
        "构造注入请求并验证表达式被求值",
        "Crafts the injection request and verifies that the expression is evaluated"
      ),
      A.assistant(
        "解释 Freemarker 表达式在报表查询中的注入点与利用链",
        "Explains where Freemarker expressions are injected in report queries and how the chain works"
      ),
      A.tool(
        "JimuReport 组件",
        "JimuReport Component",
        "把查询参数当作 Freemarker 模板渲染",
        "Renders the query parameter as a Freemarker template"
      ),
      A.system(
        "JeecgBoot 平台",
        "JeecgBoot Platform",
        "承载报表组件，其反射型 XSS 提供了额外验证面",
        "Hosts the report component and its reflective XSS provides an extra verification surface"
      ),
    ],
  },

  /* ---------------- openlitespeed ---------------- */
  "openlitespeed/cve-2022-0072": {
    goal: {
      zh: "分析 OpenLiteSpeed 的目录穿越漏洞 CVE-2022-0072，说明 RewriteRule 配置为何能被绕过。",
      en: "Analyse the OpenLiteSpeed directory traversal CVE-2022-0072 and explain why the RewriteRule configuration can be bypassed.",
    },
    actors: [
      A.user(
        "构造带穿越序列的请求并观察响应差异",
        "Crafts requests with traversal sequences and observes the response differences"
      ),
      A.assistant(
        "分析 RewriteRule 的匹配与规范化顺序，指出绕过点",
        "Analyses the matching and normalisation order of RewriteRule and pinpoints the bypass"
      ),
      A.tool(
        "web_fetch / curl",
        "web_fetch / curl",
        "发起探测请求获取响应状态",
        "Fires probing requests and collects the response status"
      ),
      A.system(
        "OpenLiteSpeed 服务",
        "OpenLiteSpeed Server",
        "路径规范化与重写规则的执行顺序存在缺陷",
        "Has a flaw in the ordering of path normalisation and rewrite rule application"
      ),
    ],
  },

  /* ---------------- phishing ---------------- */
  "phishing/harpoon-strategy": {
    goal: {
      zh: "梳理鱼叉式钓鱼攻击从零到一的完整流程：邮件网关选型、Payload 投递、Cobalt Strike 集成以及目标确认。",
      en: "Map the end-to-end spear-phishing workflow: mail gateway selection, payload delivery, Cobalt Strike integration and target confirmation.",
    },
    actors: [
      A.user(
        "确认攻击目标并选择合适的投递渠道",
        "Confirms the target and selects a suitable delivery channel"
      ),
      A.assistant(
        "设计钓鱼邮件的措辞、诱饵主题与落地页逻辑",
        "Designs the wording, lure theme and landing-page logic of the phishing mail"
      ),
      A.attacker(
        "攻击者",
        "Attacker",
        "制作高仿邮件与落地页，承载后续载荷",
        "Crafts the high-fidelity mail and landing page that carry the payload"
      ),
      A.system(
        "邮件网关 / C2",
        "Mail Gateway / C2",
        "负责把邮件送达收件人并回传上线信息",
        "Delivers the mail to the recipient and reports check-ins back"
      ),
      A.defender(
        "邮件安全网关",
        "Mail Security Gateway",
        "对钓鱼邮件做过滤与信誉判定",
        "Filters phishing mail and assesses sender reputation"
      ),
    ],
  },
  "phishing/harpoon-email-gateway": {
    goal: {
      zh: "演示如何用 SendCloud 邮件网关落地鱼叉钓鱼：域名配置、API 集成、模板创建以及邮件发送与效果验证。",
      en: "Demonstrate landing spear phishing with the SendCloud mail gateway: domain configuration, API integration, template creation, and sending plus verifying the result.",
    },
    actors: [
      A.user(
        "配置域名与 API 密钥，编写模板并发起发送",
        "Configures the domain and API key, writes the template and triggers the send"
      ),
      A.assistant(
        "给出模板结构、API 调用方式与送达效果的自检方法",
        "Provides the template structure, the API call pattern and a self-check for deliverability"
      ),
      A.tool(
        "SendCloud 邮件网关",
        "SendCloud Mail Gateway",
        "完成域名验证、模板渲染与实际投递",
        "Handles domain verification, template rendering and the actual delivery"
      ),
      A.system(
        "收件人邮箱",
        "Recipient Mailbox",
        "接收钓鱼邮件并呈现诱饵内容",
        "Receives the phishing mail and renders the lure content"
      ),
    ],
  },

  /* ---------------- spring ---------------- */
  "spring-boot/heapdump-analysis": {
    goal: {
      zh: "演示如何发现并下载 Spring Boot 的 heapdump 文件，再用 MAT 与 OQL 从内存中提取出密码等敏感信息。",
      en: "Show how to locate and download a Spring Boot heapdump, then use MAT and OQL to extract passwords and other secrets from memory.",
    },
    actors: [
      A.user(
        "探测 heapdump 端点并下载文件后开始分析",
        "Probes for the heapdump endpoint, downloads the file and starts the analysis"
      ),
      A.assistant(
        "指导使用 OQL 查询定位内存中的凭据并评估影响",
        "Guides OQL queries to locate credentials in memory and assess the impact"
      ),
      A.tool(
        "MAT 内存分析器",
        "MAT Memory Analyzer",
        "解析 dump 并执行 OQL 查询",
        "Parses the dump and executes OQL queries"
      ),
      A.system(
        "Spring Boot 应用",
        "Spring Boot Application",
        "意外暴露了堆转储端点，内存中的配置随之泄露",
        "Exposes its heap dump endpoint and the in-memory configuration leaks with it"
      ),
    ],
  },
  "spring-cloud/cve-2022-22947-gateway": {
    goal: {
      zh: "复现并分析 Spring Cloud Gateway 的远程代码执行漏洞 CVE-2022-22947，明确利用原理与检测思路。",
      en: "Reproduce and analyse the Spring Cloud Gateway RCE CVE-2022-22947, clarifying the exploitation mechanism and detection ideas.",
    },
    actors: [
      A.user(
        "启动利用工具发起请求并确认是否返回 root 命令执行结果",
        "Starts the exploit tool, fires the request and confirms whether a root command result comes back"
      ),
      A.assistant(
        "解释网关路由与参数绑定之间的类型转换缺陷",
        "Explains the type-conversion flaw between gateway routing and parameter binding"
      ),
      A.tool(
        "漏洞利用工具",
        "Exploit Tool",
        "构造触发 SpEL 表达式的恶意路由请求",
        "Builds the malicious route request that triggers the SpEL expression"
      ),
      A.system(
        "Spring Cloud Gateway",
        "Spring Cloud Gateway",
        "把路由参数绑定到对象属性，未过滤 SpEL 表达式",
        "Binds route parameters to object properties without filtering SpEL expressions"
      ),
    ],
  },

  /* ---------------- sql-injection ---------------- */
  "sql-injection/oracle-analysis": {
    goal: {
      zh: "用 Docker 搭建 Oracle 数据库注入靶场，在真实环境中验证 SQL 注入的原理与利用手法。",
      en: "Stand up an Oracle injection lab with Docker and validate the principles and exploitation techniques of SQL injection against a real database.",
    },
    actors: [
      A.user(
        "部署 Oracle 靶场并逐个验证注入语句",
        "Deploys the Oracle lab and validates the injection statements one by one"
      ),
      A.assistant(
        "解释 Oracle 的拼接差异、注释截断与注入点构造",
        "Explains Oracle's concatenation differences, comment truncation and how to construct injection points"
      ),
      A.tool(
        "sqlplus",
        "sqlplus",
        "连接数据库并执行注入语句观察响应",
        "Connects to the database and executes injection statements while watching the responses"
      ),
      A.system(
        "Oracle XE 数据库",
        "Oracle XE Database",
        "承载注入测试的真实数据库服务",
        "Hosts the real database service under injection test"
      ),
    ],
  },

  /* ---------------- todo-oa ---------------- */
  "todo-oa/tongda-oa-poc": {
    goal: {
      zh: "分析通达 OA 漏洞利用工具的 Java 实现，弄清 GUI 操作与底层利用流程之间的对应关系。",
      en: "Analyse the Java implementation of the Tongda OA exploit tool and understand how GUI actions map onto the underlying exploitation flow.",
    },
    actors: [
      A.user(
        "操作工具 GUI 并观察各阶段产生的请求与回显",
        "Drives the tool GUI and observes the requests and responses at each stage"
      ),
      A.assistant(
        "把 GUI 步骤映射到具体的漏洞接口与利用动作",
        "Maps GUI steps onto the concrete vulnerable endpoints and exploitation actions"
      ),
      A.tool(
        "通达 OA 利用工具",
        "Tongda OA Exploit Tool",
        "封装漏洞利用流程，通过 GUI 驱动批量验证",
        "Wraps the exploitation flow and drives batch validation through a GUI"
      ),
      A.system(
        "通达 OA 服务",
        "Tongda OA Server",
        "被利用的目标 OA 系统",
        "The target OA system being exploited"
      ),
    ],
  },

  /* ---------------- tools ---------------- */
  "tools/scylla-proxy-pool": {
    goal: {
      zh: "用 Scylla 搭建可复用的代理池，让手工 Burp 渗透与后台 Xray 扫描共用同一批出口 IP。",
      en: "Use Scylla to stand up a reusable proxy pool so manual Burp testing and background Xray scanning share the same egress IPs.",
    },
    actors: [
      A.user(
        "配置代理池并验证 Burp 与 Xray 是否都走代理",
        "Configures the proxy pool and verifies that both Burp and Xray route through it"
      ),
      A.assistant(
        "说明代理的获取、验证、健康检查与轮换策略",
        "Explains proxy acquisition, validation, health checking and rotation strategy"
      ),
      A.tool(
        "Scylla",
        "Scylla",
        "抓取、验证并轮换可用代理",
        "Acquires, validates and rotates usable proxies"
      ),
      A.tool(
        "BurpSuite / Xray",
        "BurpSuite / Xray",
        "把请求导向代理池以隐藏真实来源",
        "Route requests through the pool to mask the true origin"
      ),
    ],
  },

  /* ---------------- waf ---------------- */
  "waf/modsecurity-bypass": {
    goal: {
      zh: "记录 ModSecurity WAF 的部署过程，并演示如何利用未初始化变量等缺陷实现绕过。",
      en: "Document the ModSecurity WAF deployment and demonstrate bypasses such as exploiting uninitialised variables.",
    },
    actors: [
      A.user(
        "部署 WAF 并用多组 payload 测试拦截效果",
        "Deploys the WAF and tests interception with multiple payload sets"
      ),
      A.assistant(
        "分析规则匹配逻辑，指出绕过成立的前提条件",
        "Analyses the rule matching logic and identifies the preconditions for a bypass"
      ),
      A.tool(
        "ModSecurity",
        "ModSecurity",
        "按规则拦截恶意请求，其规则缺陷造成漏判",
        "Blocks malicious requests by rules and its rule flaws cause misses"
      ),
      A.system(
        "Nginx / Apache 后端",
        "Nginx / Apache Backend",
        "真正处理请求，是绕过成功后被触达的对象",
        "Actually processes requests and is reached once the bypass succeeds"
      ),
    ],
  },
  "waf/cloudflare-deployment": {
    goal: {
      zh: "演示用 Cloudflare 云 WAF 为静态站点提供防护，并通过自定义规则识别与拦截恶意流量。",
      en: "Demonstrate protecting a static site with the Cloudflare WAF and using custom rules to identify and block malicious traffic.",
    },
    actors: [
      A.user(
        "接入域名并编写自定义规则观察拦截日志",
        "Onboards the domain, writes custom rules and inspects the blocking logs"
      ),
      A.assistant(
        "讲解规则表达式写法与误报调优思路",
        "Explains how to write rule expressions and tune out false positives"
      ),
      A.tool(
        "Cloudflare WAF",
        "Cloudflare WAF",
        "在边缘执行规则并拦截恶意请求",
        "Enforces rules at the edge and blocks malicious requests"
      ),
      A.system(
        "源站",
        "Origin Server",
        "只有通过 WAF 检查的请求才能抵达",
        "Only requests passing the WAF checks can reach it"
      ),
    ],
  },

  /* ---------------- wechat-miniapp-reverse ---------------- */
  "wechat-miniapp-reverse/beginner-cache-unpack": {
    goal: {
      zh: "带零基础从 PC 微信运行小程序产生的本地缓存包入手，通过解密与提取获得小程序前端源码。",
      en: "Starting from zero, take the local cache package produced by running a mini program in PC WeChat, decrypt it and extract the front-end source code.",
    },
    actors: [
      A.user(
        "在 PC 微信中运行目标小程序并定位缓存包",
        "Runs the target mini program in PC WeChat and locates the cache package"
      ),
      A.assistant(
        "指导定位缓存路径、解密解包并还原出可读源码",
        "Guides the cache path discovery, decryption and unpacking back into readable source"
      ),
      A.tool(
        "PC 微信客户端",
        "PC WeChat Client",
        "运行小程序并把代码包缓存到本地目录",
        "Runs the mini program and caches the code package locally"
      ),
      A.system(
        "小程序代码包",
        "Mini Program Package",
        "加密存放的业务代码，是逆向的目标对象",
        "The encrypted business code and the reverse-engineering target"
      ),
    ],
  },
  "wechat-miniapp-reverse/frida-hook-crypto": {
    goal: {
      zh: "通过流量抓包结合 Frida 动态 Hook，在运行时提取加密参数、密钥与 IV，并完成接口重放验证。",
      en: "Combine traffic capture with dynamic Frida hooking to extract encryption parameters, keys and IVs at runtime, then validate by replaying the API call.",
    },
    actors: [
      A.user(
        "抓包定位加密字段，再写 Hook 脚本在运行时取值",
        "Captures traffic to locate the encrypted fields, then writes a hook script to read them at runtime"
      ),
      A.assistant(
        "指导 Hook 点的选择、参数提取与重放验证",
        "Guides hook point selection, argument extraction and replay validation"
      ),
      A.tool(
        "Frida",
        "Frida",
        "在运行时注入并拦截加密函数",
        "Injects at runtime and intercepts the encryption function"
      ),
      A.tool(
        "HttpCanary / 抓包",
        "HttpCanary / Capture",
        "记录请求与响应，暴露加密后的字段",
        "Records requests and responses and exposes the encrypted fields"
      ),
      A.system(
        "小程序服务端",
        "Mini Program Backend",
        "校验解密后的参数，是重放是否成功的判据",
        "Validates the decrypted parameters and is the yardstick for replay success"
      ),
    ],
  },
  "wechat-miniapp-reverse/killwxapkg-toolchain": {
    goal: {
      zh: "介绍 2026 年主流的小程序自动化逆向工具链，重点讲清 KillWxapkg 的完整使用流程。",
      en: "Introduce the mainstream 2026 mini-program reverse-engineering toolchain, focusing on the complete KillWxapkg workflow.",
    },
    actors: [
      A.user(
        "按文档安装工具并对目标包执行解包",
        "Installs the tool per the documentation and unpacks the target package"
      ),
      A.assistant(
        "介绍各工具的定位、参数含义与自动化程度",
        "Introduces each tool's focus, argument meanings and degree of automation"
      ),
      A.tool(
        "KillWxapkg",
        "KillWxapkg",
        "自动完成解包、还原与子包合并",
        "Automates unpacking, restoration and merging of sub-packages"
      ),
      A.system(
        "小程序代码包",
        "Mini Program Package",
        "工具的输入对象",
        "The input to the toolchain"
      ),
    ],
  },
  "wechat-miniapp-reverse/bytecode-vm-bypass": {
    goal: {
      zh: "面对字节码保护与多层包装壳的小程序，转向内存级动态分析，通过内存转储还原真实逻辑。",
      en: "For mini programs protected with bytecode VMs and multi-layer packers, pivot to memory-level dynamic analysis and recover the real logic through memory dumps.",
    },
    actors: [
      A.user(
        "在运行时定位解密后的代码并完成内存转储",
        "Locates the decrypted code at runtime and performs the memory dump"
      ),
      A.assistant(
        "解释字节码虚拟机的执行模型与脱壳切入点",
        "Explains the bytecode VM execution model and where to break the packing"
      ),
      A.tool(
        "内存转储工具",
        "Memory Dump Tool",
        "抓取进程内存中的解密后代码",
        "Captures the decrypted code from process memory"
      ),
      A.system(
        "小程序运行时",
        "Mini Program Runtime",
        "在内存中解释执行字节码，保护逻辑不被静态读取",
        "Interprets bytecode in memory so the logic cannot be read statically"
      ),
    ],
  },
  "wechat-miniapp-reverse/hardening-guide": {
    goal: {
      zh: "从防御视角剖析小程序安全加固策略，涵盖混合加密、动态密钥、字节码 VM 与 RASP 等多层防护方案。",
      en: "Examine mini-program hardening from the defensive side, covering mixed encryption, dynamic keys, bytecode VMs and RASP.",
    },
    actors: [
      A.user(
        "代表开发者评估各类加固手段的投入与收益",
        "Acts as a developer weighing the cost and benefit of each hardening measure"
      ),
      A.assistant(
        "逐层说明防护原理、绕过难度与实现代价",
        "Explains each layer's principle, bypass difficulty and implementation cost"
      ),
      A.defender(
        "小程序开发方",
        "Mini Program Vendor",
        "实施加固以保护业务逻辑与用户数据",
        "Applies hardening to protect business logic and user data"
      ),
      A.attacker(
        "逆向分析者",
        "Reverse Engineer",
        "尝试突破各层防护以获取代码与密钥",
        "Attempts to break through each protection layer to obtain code and keys"
      ),
    ],
  },
};

/* ------------------------------------------------------------------ */

function listScenarioFiles() {
  const out = [];
  for (const dir of fs.readdirSync(SRC, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const dirPath = path.join(SRC, dir.name);
    for (const file of fs.readdirSync(dirPath).filter((f) => f.endsWith(".json"))) {
      out.push({
        id: `${dir.name}/${path.basename(file, ".json")}`,
        file: path.join(dirPath, file),
      });
    }
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

function main() {
  console.log(
    `${DRY ? "🔍 DRY RUN" : "🎬 Applying narratives..."} — ${Object.keys(NARRATIVES).length} 个场景\n`
  );

  let applied = 0;
  let skipped = 0;
  const missing = [];

  for (const { id, file } of listScenarioFiles()) {
    const narrative = NARRATIVES[id];
    if (!narrative) {
      missing.push(id);
      continue;
    }

    const data = JSON.parse(fs.readFileSync(file, "utf-8"));
    let dirty = false;

    if (FORCE || !data.goal) {
      data.goal = narrative.goal;
      dirty = true;
    }
    if (FORCE || !data.actors) {
      data.actors = narrative.actors;
      dirty = true;
    }

    if (dirty) {
      applied++;
      if (!DRY) fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf-8");
    } else {
      skipped++;
    }
  }

  console.log(`   已写入: ${applied}`);
  console.log(`   已存在跳过: ${skipped}`);

  if (missing.length) {
    console.log(`\n   ⚠️  缺少叙事内容的场景 (${missing.length}):`);
    missing.forEach((m) => console.log(`      ${m}`));
    process.exitCode = 1;
  }

  console.log(`\n${DRY ? "🔍 DRY RUN complete" : "✅ Narratives applied"}\n`);
}

main();
