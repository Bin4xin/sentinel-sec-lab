# PROMPT.md — 如何向 sentinel-sec-lab 添加场景数据

本文件是**可直接投喂给 AI 助手**的操作手册，也是开发者自用的速查表。
目标：让新增场景数据不再依赖「看旧文件猜格式」，避免历史上出现过的序号命名、
中文泄漏英文界面、孤儿文件被部署上线等一系列问题。

---

## 0. 最短路径（TL;DR）

```bash
# 1. 新建文件（文件名 = id，kebab-case 语义化 slug）
#    src/data/scenarios/<分类目录>/<语义化-slug>.json
#    必填：id / title / description / goal / actors / article / steps

# 2. 登记博客文章映射
#    在 scripts/link-blog-posts.mjs 的 EXPLICIT_MAP 里加一条
node scripts/link-blog-posts.mjs --dry-run

# 3. 补齐 step 级 intent / expectation（可跳过，手写更好）
node scripts/enrich-step-intents.mjs

# 4. 校验（必须通过）
npm run validate:scenarios

# 5. 本地预览
npm run dev        # http://localhost:3201/sentinel-sec-lab/

# 6. 构建（会自动先校验再生成 manifest）
npm run build
```

> `npm run dev` 和 `npm run build` **都以内置校验为前置步骤**，
> 数据不合规会直接让命令失败 —— 不用手动记住所有规则，让校验器告诉你哪里错了。

> **每个场景必须能回答三问**：干嘛的（`goal`）、谁做什么（`actors`）、
> 每步在做什么（`step.intent` / `step.expectation`）、出处（`article`）。

---

## 1. 数据存放位置

**唯一数据源**是 `src/data/scenarios/`，纳入版本控制。

```
src/data/scenarios/
├── meta.json                 # 分类元数据（名称/描述/图标/排序）—— 手工维护
├── meta.schema.json          # meta.json 的 JSON Schema
├── scenario.schema.json      # 单个场景 JSON 的 JSON Schema
├── sql-injection/            # 分类目录：目录名 = 分类 id
│   └── oracle-analysis.json  # 场景文件：文件名 = 场景 id
└── ...
```

**`public/data/` 是构建产物，不要手工编辑**：

```
src/data/scenarios/          ← 手写这里
        │  npm run generate:manifest（每次构建前先清空再重建）
        ▼
public/data/                 ← 自动生成，已 .gitignore
        ├── scenarios-manifest.json
        └── scenarios/<分类>/<id>.json
        │  npm run build
        ▼
out/                         ← 部署到 GitHub Pages 的静态站点
```

---

## 2. 命名约定（硬性要求）

| 层级 | 规则 | 正例 | 反例 |
|:---|:---|:---|:---|
| 分类目录 | kebab-case，且必须在 `meta.json` 声明 | `sql-injection/` | `SQL_Injection/`、`cve-Polkit/` |
| 场景文件 | kebab-case **语义化 slug** | `oracle-analysis.json` | `ch01.json`、`ch13.json` |
| 场景 `id` | **必须**与文件名（去掉 `.json`）完全一致 | `"id": "oracle-analysis"` | `"id": "ch01"` |
| `id` 唯一性 | 全项目唯一（跨分类） | `cve-2021-3560` | 与别的场景重名 |

**为什么不用 `chNN.json`**：序号既不表达内容，新增场景还要人工编号并维护顺序，
一旦插入或删除就要全量重命名。语义化 slug 让文件名、URL、Git 历史三者同时表达内容。

**slug 命名建议**：`<主题>-<细分>`，例如

- `oracle-analysis`、`modsecurity-bypass`（主题 + 细分）
- `cve-2021-3560`、`cve-2022-40664`（CVE 编号）
- `shiro-memory-webshell`、`struts2-deser`（框架 + 漏洞类型）

---

## 3. 场景文件格式

```jsonc
{
  "id": "oracle-analysis",              // 必填，等于文件名（无 .json）
  "title": {                            // 必填，双语
    "zh": "SQL注入原理分析 - Oracle数据库靶场",
    "en": "SQL Injection Principle Analysis - Oracle Database Lab"
  },
  "description": {                      // 必填，双语，一句话说清这个场景在讲什么
    "zh": "使用Docker搭建Oracle数据库注入测试环境，分析SQL注入原理和 exploitation 技术。",
    "en": "Use Docker to build Oracle database injection test environment, analyze SQL injection principles and exploitation techniques."
  },
  "goal": {                             // 必填，双语：这个场景要达成什么（干嘛的）
    "zh": "梳理 SQL 注入的成因与利用链，并复现一次从注入到读库的完整过程。",
    "en": "Walk through how SQL injection arises and how it is exploited, reproducing one full run from injection to reading the database."
  },
  "actors": [                           // 必填，数组：谁在做什么（谁干什么）
    {
      "role": "user",                   // user|assistant|tool|system|attacker|defender|analyst
      "name": { "zh": "用户", "en": "User" },
      "duty": {                         // 必填，双语
        "zh": "提供注入点与期望的读库目标",
        "en": "Provides the injection point and the intended data to read"
      }
    },
    {
      "role": "assistant",
      "name": { "zh": "助手", "en": "Assistant" },
      "duty": {
        "zh": "识别注入类型并给出可复现的 payload",
        "en": "Identifies the injection type and provides a reproducible payload"
      }
    }
  ],
  "article": {                          // 必填：关联的哨兵博客文章
    "title": "SQL注入原理分析",             // 必填
    "url": "https://bin4xin.github.io/about/...",  // 必填，须以 blog.config.json 的 baseUrl 开头
    "path": "_posts/about/....md",       // 必填，须以 _posts/ 开头，与 source 一致
    "date": "2020-10-29",               // 必填，YYYY-MM-DD
    "author": "Bin4xin",                // 必填
    "category": "SQL注入",                // 必填
    "summary": "…",                     // 可选，一句话摘要
  },
  "tags": ["sqli", "oracle"],           // 可选
  "source": "sql injection/2020-10-29-SQL-INJECTION.md",  // 可选，内容出处
  "steps": [ /* 见下 */ ]
}
```

> ⚠️ Schema 开启了 `additionalProperties: false` —— **除上述字段外写入任何键都会报错**。
> 旧的 `version` / `_source_md` 字段已废弃，`_source_md` 请改用 `source`。

### 3.0 三个「说清楚」字段（新增，必填）

场景展示页要同时回答三个问题，缺一不可：

| 问题 | 字段 | 回答什么 |
|:---|:---|:---|
| **干嘛的？** | `goal` | 这个场景整体要达成什么 |
| **谁做什么？** | `actors` | 参与者有哪些、各自负责哪一段 |
| **每步干嘛？** | `step.intent` / `step.expectation` | 这一步在做什么、预期看到什么 |

#### `goal` —— 场景目标

一句话说清「这个场景结束后，读者应该掌握了什么 / 复现出了什么」。
不要复述 `title` 或 `description`，要写**目标**：

```jsonc
// ❌ 只是标题的翻译
"goal": { "zh": "SQL注入原理分析", "en": "SQL Injection Analysis" }

// ✅ 说清达成什么
"goal": {
  "zh": "梳理 SQL 注入的成因与利用链，并复现一次从注入到读库的完整过程。",
  "en": "Walk through how SQL injection arises and how it is exploited, reproducing one full run from injection to reading the database."
}
```

#### `actors` —— 角色分工

| `role` | 含义 | 数量约束 |
|:---|:---|:---|
| `user` | 提问 / 下达指令的人 | 最多 1 个 |
| `assistant` | 回答、讲解、执行的人 | 最多 1 个 |
| `tool` | 被调用的工具、脚本、平台 | **可以多个** |
| `system` | 被操作的目标系统、运行环境 | 最多 1 个 |
| `attacker` | 攻击方 | 最多 1 个 |
| `defender` | 防守方 / 检测方 | 最多 1 个 |
| `analyst` | 分析者 / 研究者 | 最多 1 个 |

> 除 `tool` 外，同一个 `role` 在一个场景里**不能重复**（校验器会报错）。
> `name` 是这个角色在该场景里的**具体名字**（如 `sqlplus`、`密文样本`、`流量检测方`），
> 不要写成泛称；`duty` 用一句话说清他负责哪一段。

```jsonc
"actors": [
  { "role": "user",      "name": { "zh": "用户", "en": "User" },
    "duty": { "zh": "提供注入点与期望的读库目标", "en": "…" } },
  { "role": "tool",      "name": { "zh": "sqlplus", "en": "sqlplus" },
    "duty": { "zh": "执行 SQL 语句并返回结果", "en": "…" } },
  { "role": "defender",  "name": { "zh": "流量检测方", "en": "Traffic Inspector" },
    "duty": { "zh": "依据 JA3/S 指纹识别恶意流量", "en": "…" } }
]
```

#### `article` —— 关联博客文章

每个场景都要指向一篇哨兵博客原文，让读者可以从「演示」跳到「原理」。

| 字段 | 必填 | 约束 |
|:---|:---|:---|
| `title` | ✅ | 文章标题 |
| `url` | ✅ | 完整链接，必须以 `scripts/blog.config.json` 里的 `baseUrl` 开头 |
| `path` | ✅ | 博客仓库内相对路径，必须以 `_posts/` 开头，且与 `source` 一致 |
| `date` | ✅ | `YYYY-MM-DD` |
| `author` | ✅ | 作者 |
| `category` | ✅ | 文章分类 |
| `summary` | — | 一句话摘要 |

> 场景与文章的对应关系维护在 `scripts/link-blog-posts.mjs` 的 `EXPLICIT_MAP` 里
> （人工映射最权威），新增场景时记得加一条，再跑
> `node scripts/link-blog-posts.mjs --dry-run` 核对。

### 3.1 step 类型语义

| type | 含义 | 典型用途 | `toolName` |
|:---|:---|:---|:---|
| `user_message` | 用户发出的指令/提问 | 用户的攻击请求 | — |
| `assistant_text` | 助手的文字讲解 | 原理分析、结论 | — |
| `tool_call` | 助手调用工具 | 即将执行的命令 | **必填** |
| `tool_result` | 工具执行结果 | 命令输出、响应体 | 建议填写 |
| `system_event` | 环境/系统发生的事 | 靶场搭建、配置变更 | — |

> **注意「谁在动」**：`tool_call` 的发起方是**助手**，`tool_result` 的产生方才是**工具**，
> `system_event` 的产生方是**系统/运行时**（场景 `actors` 里的 `system` 往往是被访问的目标系统，
> 不能直接当事件产生方）。`scripts/enrich-step-intents.mjs` 按这个语义生成文案。

### 3.2 step 字段

```jsonc
{
  "type": "tool_result",
  "content": {                          // 可选，正文（必须双语）
    "zh": "使用sqlplus连接数据库",
    "en": "Use sqlplus to connect to database"
  },
  "codeBlocks": [                       // 可选，代码/命令输出
    {
      "language": "sql",                // 必填，语法高亮标识
      "code": "sqlplus /nolog\nSQL> conn sys/oracle as sysdba",   // 必填
      "caption": {                      // 可选，代码块说明（必须双语）
        "zh": "创建测试用户并赋权",
        "en": "Create test user and grant privileges"
      }
    }
  ],
  "toolName": "sqlplus",                // type=tool_call 时必填；tool_result 建议填写
  "intent": {                           // 必填，这一步「谁在做什么」（必须双语）
    "zh": "助手发起对 sqlplus 工具的调用：连接数据库并切换到 SYSDBA 身份。",
    "en": "The assistant dispatches a call to the sqlplus tool: connect to the database as SYSDBA."
  },
  "expectation": {                      // 必填，这一步「预期看到什么」（必须双语）
    "zh": "调用应被成功发起；下一步的「工具结果」应能拿到与之对应的返回。",
    "en": "The call should be dispatched successfully; the following tool-result step should carry the matching return value."
  },
  "annotation": {                       // 必填，这一步的解读（必须双语）
    "zh": "工具输出",
    "en": "Tool output"
  }
}
```

**`intent` 与 `expectation` 的分工**：

| 字段 | 回答什么 | 写法 |
|:---|:---|:---|
| `intent` | 这一步**谁在做什么、为什么** | 「助手发起对 X 工具的调用：……」 |
| `expectation` | 这一步**预期观察到什么 / 判断依据** | 「应看到……，据此判断……是否达成预期」 |

> ⚠️ `intent` / `expectation` 目前由 `scripts/enrich-step-intents.mjs` 按类型模板批量生成，
> 措辞偏机械。**关键场景请手工重写**这两段，覆盖脚本结果（脚本默认只补齐缺失字段，
> 加 `--force` 才会覆盖手工内容 —— 改之前先确认清楚）。

### 3.3 关键规则：`content` 还是 `codeBlocks`？

**这是最容易出错的地方。** 判断方法：

| 内容形态 | 放哪里 |
|:---|:---|
| 自然语言（讲解、步骤说明、结论） | `content` |
| 命令、代码、配置、终端输出、HTTP 报文 | `codeBlocks` |
| 两者都有 | **都放**（`content` 写说明，`codeBlocks` 写代码） |

> **绝不要把代码塞进 `content`**：正文区用 Markdown 渲染，代码会失去高亮；
> 而且一旦混进中文注释，英文界面就会漏出中文。

### 3.4 双语规则（强制）

- **所有面向用户的文本都必须是 `{ "zh": "...", "en": "..." }` 对象**，
  包括 `title` / `description` / `content` / `annotation` / `caption`。
- 裸字符串（`"content": "xxx"`）**不被 Schema 接受**。
- `en` **不允许是中文**，也不允许把 `zh` 直接复制到 `en`。
- 确实与语言无关的内容（如 `curl http://target.com/x`），
  `zh` 与 `en` 写相同文本即可。
- 纯代码块本身不区分语言，`zh`/`en` 可共用同一份文本。

### 3.5 注释（annotation）的写法

`annotation` 是**必填**的，它是每一步的「看点说明」，直接显示在消息下方。
不要写「工具输出」这种无信息量的占位符，应写清楚这一步在演示什么：

```jsonc
// ❌ 无信息量
"annotation": { "zh": "工具输出", "en": "Tool output" }

// ✅ 有价值
"annotation": {
  "zh": "确定性随机生成：同一用户永远获得同一只宠物",
  "en": "Deterministic randomization: same user always gets the same pet"
}
```

---

## 4. 新增场景的完整流程

### 场景 A：往已有分类加一个场景

**第 1 步** — 确认分类目录存在：

```bash
ls src/data/scenarios/
```

**第 2 步** — 创建场景文件，例如 `src/data/scenarios/sql-injection/blind-time-based.json`：

```json
{
  "id": "blind-time-based",
  "title": { "zh": "布尔盲注与时间盲注", "en": "Boolean and Time-Based Blind Injection" },
  "description": {
    "zh": "在无法回显的场景下，通过布尔条件和延时函数逐字节猜测数据。",
    "en": "Guessing data byte by byte via boolean conditions and delay functions when no output is reflected."
  },
  "goal": {
    "zh": "掌握无回显条件下的注入判定方法，并用时间盲注逐字节读出目标数据。",
    "en": "Learn how to confirm an injection when nothing is reflected, then read target data byte by byte with time-based blind injection."
  },
  "actors": [
    {
      "role": "user",
      "name": { "zh": "用户", "en": "User" },
      "duty": { "zh": "提供注入点与待猜测的目标字段", "en": "Provides the injection point and the target field to guess" }
    },
    {
      "role": "assistant",
      "name": { "zh": "助手", "en": "Assistant" },
      "duty": { "zh": "构造延时 payload 并解释响应时间差", "en": "Crafts the delay payload and explains the response-time delta" }
    },
    {
      "role": "tool",
      "name": { "zh": "Bash", "en": "Bash" },
      "duty": { "zh": "发起带延时的 HTTP 请求并返回耗时", "en": "Sends the timed HTTP request and returns the elapsed time" }
    }
  ],
  "article": {
    "title": "SQL注入原理分析",
    "url": "https://bin4xin.github.io/about/sql-injection/",
    "path": "_posts/about/sql-injection/2020-10-29-SQL-INJECTION.md",
    "date": "2020-10-29",
    "author": "Bin4xin",
    "category": "SQL注入"
  },
  "tags": ["sqli", "blind"],
  "steps": [
    {
      "type": "user_message",
      "content": { "zh": "目标页面没有回显，怎么判断注入是否存在？", "en": "The target page does not reflect anything — how do I confirm injection exists?" },
      "intent": {
        "zh": "用户以「目标页面没有回显，怎么判断注入是否存在？」开启本场景，明确这次要达成的目标。",
        "en": "User opens the scenario with \"The target page does not reflect anything — how do I confirm injection exists?\", stating what this run has to achieve."
      },
      "expectation": {
        "zh": "助手应给出可直接执行的步骤或明确结论，让用户知道下一步具体怎么做，全程服务于场景目标「掌握无回显条件下的注入判定方法…」。",
        "en": "The assistant should give directly executable steps or a definite conclusion so User knows exactly what to do next, staying focused on the scenario goal."
      },
      "annotation": {
        "zh": "盲注的前提是页面不回显，但数据库仍会执行拼接后的语句",
        "en": "Blind injection requires no reflected output, yet the database still executes the concatenated statement"
      }
    },
    {
      "type": "tool_call",
      "toolName": "Bash",
      "content": { "zh": "构造时间盲注 payload", "en": "Craft the time-based blind injection payload" },
      "codeBlocks": [
        {
          "language": "bash",
          "code": "curl -s -o /dev/null -w '%{time_total}\\n' 'http://target.com/?id=1 AND SLEEP(5)'",
          "caption": { "zh": "延时 5 秒说明注入成立", "en": "A 5-second delay confirms the injection" }
        }
      ],
      "intent": {
        "zh": "助手发起对 Bash 工具的调用：构造时间盲注 payload，以推进场景目标「掌握无回显条件下的注入判定方法…」。",
        "en": "The assistant dispatches a call to the Bash tool: craft the time-based blind injection payload, advancing the scenario goal."
      },
      "expectation": {
        "zh": "调用应被成功发起、参数指向明确目标；下一步的「工具结果」应能拿到与之对应的返回。",
        "en": "The call should be dispatched successfully with parameters pointing at a definite target; the following tool-result step should then carry the matching return value."
      },
      "annotation": {
        "zh": "SLEEP 被拼进 SQL 后由数据库执行，响应时间差即为信号",
        "en": "SLEEP is concatenated into the SQL and executed by the database; the response time delta is the signal"
      }
    },
    {
      "type": "tool_result",
      "toolName": "Bash",
      "codeBlocks": [
        {
          "language": "text",
          "code": "5.0231"
        }
      ],
      "intent": {
        "zh": "Bash 返回执行结果，呈现「5.0231」。",
        "en": "Bash returns its execution result, showing \"5.0231\"."
      },
      "expectation": {
        "zh": "结果中应能看到代码块所示的实际输出，据此判断「5.0231」是否达成预期。",
        "en": "The output should show the actual result carried by the code block, which is how you judge whether \"5.0231\" met expectations."
      },
      "annotation": {
        "zh": "响应 5.02 秒，与基线 0.01 秒差异显著，注入确认",
        "en": "Response of 5.02 s versus a 0.01 s baseline confirms the injection"
      }
    }
  ]
}
```

**第 3 步** — 登记博客文章映射（`EXPLICIT_MAP` 是人工权威表）：

```js
// scripts/link-blog-posts.mjs
"sql-injection/blind-time-based":
  "_posts/about/sql-injection/2020-10-29-SQL-INJECTION.md",
```

然后跑一次关联核对：

```bash
node scripts/link-blog-posts.mjs --dry-run
```

**第 4 步** — 校验：

```bash
npm run validate:scenarios
# ✅ Validation passed — 63 scenarios, all valid.
```

> `intent` / `expectation` 写起来费劲时，可以先跑
> `node scripts/enrich-step-intents.mjs` 让脚本按类型模板补齐，再手工润色。

**第 5 步** — 预览 & 构建：

```bash
npm run dev
npm run build
```

### 场景 B：新增一个分类

除了建目录和场景文件，还必须**在 `meta.json` 登记**，否则校验会报
「目录未在 meta.json 中声明」。

**第 1 步** — 建目录并放入场景文件：

```bash
mkdir -p src/data/scenarios/kubernetes
```

**第 2 步** — 在 `src/data/scenarios/meta.json` 的 `categories` 数组里追加：

```jsonc
{
  "id": "kubernetes",
  "name": { "zh": "Kubernetes", "en": "Kubernetes" },
  "description": {
    "zh": "Kubernetes 集群权限配置、容器逃逸与 API 服务暴露问题研究",
    "en": "Research on Kubernetes cluster RBAC misconfiguration, container escapes and exposed API servers"
  },
  "icon": "ship-wheel",          // 必须是 lucide-react 中真实存在的图标名（kebab-case）
  "order": 230                    // 排序权重，必须唯一；现有最大值为 220
}
```

**第 3 步** — 校验（图标名也会被校验）：

```bash
npm run validate:scenarios
```

> `icon` 目前只是**元数据**，侧边栏尚未渲染图标，但校验器会确保它是合法图标名，
> 避免将来接入 UI 时才发现写错。

---

## 5. 校验器报错速查

`npm run validate:scenarios` 的报错与修复方式：

| 报错 | 原因 | 修复 |
|:---|:---|:---|
| `缺少必填字段 "annotation"` | step 没写 `annotation` | 补上双语解读 |
| `缺少必填字段 "toolName"` | `type: "tool_call"` 但没写 `toolName` | 补上工具名 |
| `期望类型 object，实际 string` | `content`/`title` 写成了裸字符串 | 改成 `{ "zh": ..., "en": ... }` |
| `出现未定义字段 "version"` | 用了已废弃的 `version` | 删掉，改用 `id` |
| `出现未定义字段 "_source_md"` | 用了旧字段 | 改成 `source` |
| `字符串长度不足 (minLength=1)` | `zh`/`en`/`caption` 是空字符串 | 填内容，或删掉整个 `caption` |
| `值 "xxx" 不在允许列表 [...] 中` | `type` 拼错 | 用 3.1 表格里的 5 个值之一 |
| `id "xxx" 与文件名不一致` | `id` 和文件名对不上 | 改成与文件名一致 |
| `id "xxx" 与 <路径> 重复` | `id` 与别的场景重名 | 换一个新的全局唯一 slug |
| `目录未在 meta.json 中声明` | 新分类没登记 | 在 `meta.json` 补 `categories` 条目 |
| `声明了分类 "x" 但目录不存在` | `meta.json` 登记了但没建目录 | 建目录，或删掉该条目 |
| `分类 "x" 的 order N 与 "y" 重复` | 两个分类 `order` 相同 | 换一个未占用的值 |
| `分类 "x" 的 icon "y" 在 lucide-react 中不存在` | 图标名拼错 | 改成真实存在的 lucide 图标（kebab-case） |
| `steps[i] 既没有 content 也没有 codeBlocks` | 空步骤 | 补内容或删除该步骤 |
| `language "xxx" 不是受支持的语法高亮语言` | 高亮器不认识这个语言 | 见 §6.7 的语言白名单；终端输出用 `text` |
| `article.url "..." 不在哨兵博客域名下` | 链接域名写错 | 用 `scripts/blog.config.json` 的 `baseUrl` + 文章 permalink |
| `article.path "..." 应为博客仓库内路径` | 没写 `_posts/` 开头的仓库内路径 | 改成 `_posts/about/xxx.md` |
| `source "..." 与 article.path "..." 不一致` | 两者指向了不同的文件 | 统一成同一个博客源文件 |
| `article.date "..." 格式应为 YYYY-MM-DD` | 日期格式不对 | 写成 `2020-10-29` |
| `actors[i].role "user" 重复` | 同一个角色写了两遍（`tool` 除外） | 合并，或改用别的 role |

校验器还有 **warning**（不阻断构建，但应尽量消除）：

| 警告 | 说明 |
|:---|:---|
| `tool_result 建议提供 toolName` | 建议补上工具名，便于 UI 展示 |
| `缺少 goal（场景目标）` | 场景没写「干嘛的」，播放时无法说明目标 |
| `缺少 actors（参与者分工）` | 场景没写「谁在做什么」 |

---

## 6. 写作规范（内容层面）

除了格式，数据本身也要讲清楚：

1. **标题是场景名，不是分类名**
   - ✅ `布尔盲注与时间盲注` / `Boolean and Time-Based Blind Injection`
   - ❌ `「代码审计」`、`「其他研究」` 这类占位符，或直接把文件名当标题

2. **描述一句话说清「这个场景在讲什么」**，不要只写分类标签

3. **标题与描述必须讲同一件事**
   历史上出现过 `ch03` 的描述讲 System Prompt 组装、标题却写「工具架构」的错位。
   写完后自查：标题的关键词是否出现在描述里。

4. **步骤要能独立看懂**：读者只看这个场景文件，就应该明白攻击链路。

5. **`annotation` 写「看点」而不是「标签」**：解释这一步为什么重要。

6. **代码块给 `caption`**，说明这段代码在做什么（双语）。

7. **`language` 必须是高亮器真正支持的语言**（详见 §6.7）

8. **三问都要答得上**：
   - `goal` —— 这个场景要达成什么？（干嘛的）
   - `actors` —— 参与者分别负责哪一段？（谁做什么）
   - `step.intent` / `step.expectation` —— 每一步在做什么、预期看到什么？

9. **`article` 指向真实的博客原文**，让读者能从「演示」跳到「原理」。

---

### 6.7 代码块 `language` 白名单

渲染用的是 `react-syntax-highlighter`（底层 AST 引擎是 **refractor**）。
**语言名写错不会报错，只会静默退化成纯文本** —— 所以校验器会主动拦截。

#### 项目内已实际使用的语言

| 用途 | `language` |
|:---|:---|
| Shell 命令 | `bash` |
| 终端输出 / 无语法文本 | `text` |
| Java | `java` |
| JavaScript | `javascript` |
| TypeScript | `typescript` |
| Python | `python` |
| PHP | `php` |
| SQL | `sql` |
| HTTP 报文 | `http` |
| JSON | `json` |
| XML | `xml` |
| HTML | `html` |
| YAML | `yaml` |
| Ruby / Go / Perl | `ruby` / `go` / `perl` |
| C/C++ | `cpp` |
| PowerShell | `powershell` |
| Markdown | `markdown` |

#### 三条硬规则

1. **终端输出用 `text`，不要用 `console`**
   Prism/refractor 都没有 `console` 语法，写了会退化成纯文本（历史数据里踩过这个坑，
   9 个代码块因此失去高亮，已统一迁移为 `text`）。

2. **统一写 `javascript`，不要写 `js`**
   `js` 虽然也能高亮，但与项目内其它文件写法不一致。

3. **拿不准就写 `text`**
   `text` 永远合法，渲染为无高亮的纯文本块，不会报错。

> 校验器直接读取 refractor 的注册表（367 种语言）来判断，
> 与运行时渲染行为完全一致，不会误报。

---

## 7. 反面清单（这些是真实踩过的坑）

| ❌ 不要 | ✅ 应该 |
|:---|:---|
| 文件名 `ch01.json` | 语义化 slug `oracle-analysis.json` |
| `content: "纯文本字符串"` | `content: { "zh": ..., "en": ... }` |
| 把命令/代码写进 `content` | 写进 `codeBlocks`，带 `language` |
| `en` 字段填中文 | 填真实英文译文 |
| `en` 直接复制 `zh` | 独立翻译 |
| 保留 `version` / `_source_md` 字段 | 用 `id` / `source` |
| 手改 `public/data/` 下的文件 | 只改 `src/data/scenarios/` |
| 手工维护 `public/data/scenarios-manifest.json` | 由 `generate:manifest` 生成 |
| 新建分类目录却不登记 `meta.json` | 目录与 `meta.json` 必须同步 |
| `annotation` 写「工具输出」这类占位 | 写出这一步的看点 |
| `order` 与已有分类重复 | 用未占用的数值 |
| `language: "console"` | `language: "text"`（console 没有语法，会静默失去高亮） |
| `language: "js"` | `language: "javascript"` |
| 把代码块整个删掉以去掉空 `caption` | 只删 `caption` 字段，保留代码块 |
| 场景没有 `goal` / `actors` / `article` | 三个字段都必须写，缺一个场景就说不清「干嘛的 / 谁做什么 / 出处」 |
| step 只有 `annotation`，没有 `intent` / `expectation` | 每一步都要能说清「在做什么」和「预期看到什么」 |
| `article.url` 手写成别的域名 | 必须以 `scripts/blog.config.json` 的 `baseUrl` 开头 |

---

## 8. 提交前自查

```bash
npm run validate:scenarios   # 数据校验
npm run typecheck            # 类型检查
npm run build                # 完整构建（含再次校验 + manifest 生成）
git status                   # 确认只改了 src/data/scenarios/ 下的源文件
```

自查清单：

- [ ] 新文件的 `id` 与文件名一致，且全局唯一
- [ ] 分类目录已在 `meta.json` 声明（或复用了已有分类）
- [ ] 所有 `content` / `annotation` / `caption` / `title` / `description` /
      `goal` / `actors[].name` / `actors[].duty` / `intent` / `expectation` 都是双语对象
- [ ] `en` 字段里没有中文
- [ ] 代码都放在了 `codeBlocks` 里，并带了 `language`
- [ ] `language` 是高亮器支持的（终端输出用 `text`）
- [ ] 每个 step 都有有意义的 `annotation`
- [ ] 每个 step 都有 `intent`（谁在做什么）和 `expectation`（预期看到什么）
- [ ] 场景有 `goal`（整体目标）和 `actors`（角色分工，且 `role` 不重复）
- [ ] 场景有 `article`（博客原文），且 `url` / `path` / `date` 齐全并与 `source` 一致
- [ ] 在 `scripts/link-blog-posts.mjs` 的 `EXPLICIT_MAP` 里登记了本场景的文章
- [ ] 标题与描述讲的是同一件事
- [ ] `npm run validate:scenarios` 通过
- [ ] 没有手工修改 `public/data/` 或 `out/`

---

## 9. 相关文件速查

| 文件 | 作用 |
|:---|:---|
| `src/data/scenarios/scenario.schema.json` | 场景 JSON 的 Schema（字段、必填项、枚举） |
| `src/data/scenarios/meta.schema.json` | 分类元数据的 Schema |
| `src/data/scenarios/meta.json` | 分类元数据（手工维护） |
| `scripts/validate-scenarios.mjs` | 校验器（Schema + 一致性 + 图标名 + article/actors） |
| `scripts/generate-manifest.mjs` | 生成 manifest 与 public/data 副本 |
| `scripts/check-title-alignment.mjs` | 启发式检查标题与描述是否讲同一件事 |
| `scripts/blog.config.json` | 哨兵博客仓库路径 / baseUrl / postsDir 配置 |
| `scripts/link-blog-posts.mjs` | 场景↔博客文章关联（`EXPLICIT_MAP` 是人工权威表） |
| `scripts/apply-scenario-narratives.mjs` | 人工撰写的 `goal` / `actors` 权威表（幂等补齐） |
| `scripts/enrich-step-intents.mjs` | 生成 step 级 `intent` / `expectation`（幂等补齐） |
| `scripts/migrations/fix-mojibake.mjs` | 乱码块级还原（以博客原文为权威源） |
| `scripts/migrations/survey-mojibake.mjs` | 乱码审计脚本 |
| `src/types/agent-data.ts` | TypeScript 类型定义 |
| `src/lib/i18n.ts` | `getLocalizedText` 双语取值 + `UI_TEXT` 界面文案 |
| `todo-list.md` | 博客文章同步进度与后续规划 |
| `src/lib/base-path.ts` | `withBasePath` 资源路径拼接 |
| `scripts/migrations/` | 历史一次性迁移脚本（已执行完，保留作记录） |
