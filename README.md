<div align="center">

<!-- Banner -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:F5F0E6,50:E8DDD0,100:DDDDDD&height=200&section=header&text=Sentinel%20Sec%20Lab&fontSize=38&fontColor=333333&fontAlignY=38&desc=安全研究场景模拟器%20%7C%20Security%20Research%20Scenario%20Simulator&descSize=14&descAlignY=58&descColor=663399&animation=fadeIn" width="100%" />

<br>

[English](./README-en.md) | **中文**

</div>

<br>

<table align="center">
<tr>
<td width="55%">

### 📋 关于

交互式安全研究场景演示平台，基于 **Next.js 15** + **Tailwind CSS 4** + **Framer Motion** 构建。涵盖 **62+** 安全研究场景，支持播放控制、代码高亮、中英文切换。

> 本项目基于 [Deep-Dive-Claude-Code](https://github.com/waiterxiaoyy/Deep-Dive-Claude-Code) 扩展开发。

</td>
<td align="center" width="45%">

**🔗 在线访问**

[![Visit](https://img.shields.io/badge/Live-Demo-3366CC?style=for-the-badge&logo=googlechrome&logoColor=white)](https://bin4xin.github.io/sentinel-sec-lab/)
<br>
<sub>https://bin4xin.github.io/sentinel-sec-lab/</sub>

</td>
</tr>
</table>

---

## ✨ 功能特性

| 特性 | 状态 |
|:---|:---:|
| 亮/暗主题切换 | ✅ |
| 两种配色方案（默认/高亮） | ✅ |
| 跟随系统主题 | ✅ |
| 中英文切换 | ✅ |
| 代码语法高亮（react-syntax-highlighter） | ✅ |
| 模拟器播放控制 | ✅ |
| 62+ 安全研究场景 | ✅ |

---

## 🛠 技术栈

<table>
<tr>
<td align="center" width="20%">
<a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js%2015-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js"/></a>
</td>
<td align="center" width="20%">
<a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind%20CSS%204-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind"/></a>
</td>
<td align="center" width="20%">
<a href="https://www.framer.com/motion/"><img src="https://img.shields.io/badge/Framer%20Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white" alt="Framer Motion"/></a>
</td>
<td align="center" width="20%">
<a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"/></a>
</td>
</tr>
</table>

---

## 📁 项目结构

```
sentinel-sec-lab/
├── src/
│   ├── app/                        # Next.js App Router
│   │   ├── globals.css             # 全局样式 + Tailwind 主题变量
│   │   ├── layout.tsx              # 根布局 (ThemeProvider, LocaleProvider)
│   │   ├── page.tsx                # 主页面 (场景选择 + 模拟器)
│   │   └── not-found.tsx           # 404 页面
│   │
│   ├── components/                 # React 组件
│   │   ├── sidebar.tsx             # 侧边栏 (分类列表 + 主题切换)
│   │   ├── agent-loop-simulator.tsx # 模拟器核心组件
│   │   ├── simulator-message.tsx    # 消息展示 (含代码高亮)
│   │   ├── simulator-controls.tsx   # 播放控制
│   │   ├── scenario-goal-card.tsx   # 场景目标卡片 (goal)
│   │   ├── scenario-actors-card.tsx # 角色分工表格 (actors)
│   │   ├── article-link-card.tsx    # 关联博客文章卡片 (article)
│   │   ├── theme-toggle.tsx        # 亮/暗模式切换
│   │   └── theme-settings-menu.tsx  # 配色方案设置菜单
│   │
│   ├── lib/                        # 工具库
│   │   ├── locale-context.tsx      # 主题/语言 Context Provider
│   │   ├── i18n.ts                 # 国际化文本
│   │   ├── base-path.ts            # 站点 basePath 拼接 (随 next.config.ts 内联)
│   │   └── utils.ts                # 工具函数
│   │
│   ├── types/                      # TypeScript 类型定义
│   │   └── agent-data.ts           # Scenario, SimStep, CodeBlock, Manifest
│   │
│   ├── data/scenarios/             # 场景数据 (唯一数据源)
│   │   ├── meta.json               # 分类元数据 (名称/描述/图标/排序)
│   │   ├── meta.schema.json        # meta.json 的 JSON Schema
│   │   ├── scenario.schema.json    # 单个场景 JSON 的 JSON Schema
│   │   ├── ai-cli/                 # 分类目录 (目录名 = 分类 id)
│   │   │   └── claude-code-zh-cn.json  # 场景文件 (文件名 = 场景 id)
│   │   ├── ctf/
│   │   └── ...
│   │
│   └── hooks/                      # React Hooks
│       └── useSimulator.ts
│
├── public/                         # 静态资源
│   ├── .nojekyll                   # 跳过 Jekyll (保住 _next/ 等下划线目录)
│   ├── data/                       # ⚙️ 构建产物, 由 generate:manifest 生成 (不纳入版本控制)
│   │   ├── scenarios-manifest.json # 分类清单
│   │   └── scenarios/              # 场景 JSON 副本
│   └── assets/                     # 图片等静态资源
│
├── scripts/
│   ├── generate-manifest.mjs       # 生成 manifest 和同步 JSON 到 public
│   ├── validate-scenarios.mjs      # 校验场景数据 (JSON Schema + 一致性 + article/actors)
│   ├── check-title-alignment.mjs   # 启发式检查标题与描述是否匹配
│   ├── blog.config.json            # 哨兵博客仓库路径 / 域名 / 文章目录配置
│   ├── link-blog-posts.mjs         # 场景 ↔ 博客文章关联
│   ├── apply-scenario-narratives.mjs # 补齐人工撰写的 goal / actors
│   ├── enrich-step-intents.mjs     # 补齐 step 级 intent / expectation
│   └── migrations/                 # 数据修复脚本 (乱码还原 / 审计)
│
├── PROMPT.md                       # 场景数据编写手册 (可直接投喂给 AI 助手)
├── todo-list.md                    # 博客文章同步进度与后续规划
├── next.config.ts
└── package.json
```

---

## 🚀 开发

### 环境要求

- Node.js **18+**
- npm **9+**

### 安装 & 运行

```bash
# 安装依赖
npm install

# 开发模式
npm run dev
```

访问 http://localhost:3201

### 构建

```bash
# 校验场景数据 + 生成 manifest + 构建
npm run build

# 仅校验场景数据
npm run validate:scenarios

# 类型检查
npm run typecheck
```

### 部署到 GitHub Pages

```bash
# 确保 basePath 配置正确 (默认: /sentinel-sec-lab)
npm run build

cd out
git init
git add .
git commit -m "Deploy"
git push -u origin gh-pages --force
```

> **`.nojekyll` 说明**
>
> GitHub Pages 默认用 Jekyll 处理站点，而 Jekyll 会**忽略所有以下划线开头的
> 文件和目录** —— 正好包含 Next.js 产物中的 `_next/` 和 `__next.*.txt`，
> 缺失它们会导致页面样式与脚本全部 404。
>
> 仓库中的 `public/.nojekyll` 会被 Next.js 自动复制到 `out/.nojekyll`，
> 告诉 GitHub Pages 跳过 Jekyll 直接发布静态文件。
>
> CI 流程使用 `peaceiris/actions-gh-pages@v4`，其 `enable_jekyll` 默认为 `false`，
> 同样会写入 `.nojekyll`，因此两条部署路径都已覆盖。

---

## 📦 编写场景数据

### 目录与命名约定

| 层级 | 约定 | 示例 |
|:---|:---|:---|
| 分类目录 | kebab-case，必须在 `meta.json` 中声明 | `sql-injection/` |
| 场景文件 | kebab-case 语义化 slug，**不再使用 `ch01.json` 序号命名** | `oracle-analysis.json` |
| 场景 `id` | 必须与文件名（不含 `.json`）一致 | `oracle-analysis` |

> 采用语义化 slug 后，新增场景时无需再编号，文件名与 URL 即可直接表达内容，
> 也避免了 `chNN.json` 与 `version` 字段内容不一致的问题。

### 场景文件格式

```jsonc
{
  "id": "oracle-analysis",          // 必填，与文件名一致
  "title": { "zh": "…", "en": "…" }, // 必填，双语
  "description": { "zh": "…", "en": "…" },
  "goal": { "zh": "…", "en": "…" }, // 必填，双语 —— 这个场景要达成什么
  "actors": [                       // 必填 —— 谁在做什么
    {
      "role": "user",               // user | assistant | tool | system | attacker | defender | analyst
      "name": { "zh": "用户", "en": "User" },
      "duty": { "zh": "…", "en": "…" }
    }
  ],
  "article": {                      // 必填 —— 关联的哨兵博客文章
    "title": "…",
    "url": "https://bin4xin.github.io/about/…",
    "path": "_posts/about/….md",
    "date": "2020-10-29",
    "author": "Bin4xin",
    "category": "…"
  },
  "tags": ["cve-2021-44228"],       // 可选
  "source": "sql-injection/xxx.md", // 可选，内容来源
  "steps": [
    {
      "type": "user_message",       // user_message | assistant_text | tool_call | tool_result | system_event
      "content": { "zh": "…", "en": "…" },
      "codeBlocks": [
        { "language": "sql", "code": "…", "caption": { "zh": "…", "en": "…" } }
      ],
      "toolName": "Bash",           // type 为 tool_call 时必填
      "intent": { "zh": "…", "en": "…" },       // 必填 —— 这一步谁在做什么
      "expectation": { "zh": "…", "en": "…" },  // 必填 —— 预期观察到什么
      "annotation": { "zh": "…", "en": "…" }    // 必填
    }
  ]
}
```

### 场景要能回答三问

| 问题 | 字段 |
|:---|:---|
| **干嘛的？** | `goal` —— 场景整体目标 |
| **谁做什么？** | `actors[]` —— 参与者与分工（`role` 除 `tool` 外不可重复） |
| **每步干嘛？** | `step.intent`（在做什么）+ `step.expectation`（预期看到什么） |
| **出处？** | `article` —— 对应的哨兵博客原文，可点击跳转 |

> 场景 ↔ 博客文章的映射维护在 `scripts/link-blog-posts.mjs` 的 `EXPLICIT_MAP`，
> 博客仓库路径与域名配置在 `scripts/blog.config.json`。

### 约束与校验

- **所有面向用户的文本必须是 `{ zh, en }` 双语对象**——纯代码请放进 `codeBlocks`，
  否则英文界面下会残留中文。
- 校验由 `scripts/validate-scenarios.mjs` 执行，覆盖：
  - JSON Schema 结构校验（`scenario.schema.json` / `meta.schema.json`）
  - `id` 与文件名一致、`id` 全局唯一
  - 分类目录与 `meta.json` 双向对齐、`order` 不重复
  - 步骤必须包含 `content` 或 `codeBlocks`
  - `article.url` 域名、`article.path` 路径、`source` 一致性、`article.date` 格式
  - `actors[].role` 重复检查
  - 代码块 `language` 是否被高亮器支持、分类 `icon` 是否为合法 lucide 图标
- `npm run dev` / `npm run build` 会**先校验再构建**，CI 同样执行 `npm run build`，
  数据有误会直接导致构建失败。

### 辅助脚本

| 脚本 | 作用 |
|:---|:---|
| `scripts/link-blog-posts.mjs` | 场景↔博客文章关联（`--dry-run` / `--report`） |
| `scripts/apply-scenario-narratives.mjs` | 补齐人工撰写的 `goal` / `actors` |
| `scripts/enrich-step-intents.mjs` | 按类型模板补齐 step 级 `intent` / `expectation` |
| `scripts/migrations/fix-mojibake.mjs` | 以博客原文为权威源做乱码块级还原 |
| `scripts/migrations/survey-mojibake.mjs` | 乱码审计 |

> 同步进度与后续规划见 [`todo-list.md`](./todo-list.md)。

### 分类元数据

分类名称、描述、图标与排序统一维护在 `src/data/scenarios/meta.json`，
不再由脚本用 `formatCategoryName` 之类的规则猜测：

```jsonc
{
  "categories": [
    {
      "id": "sql-injection",
      "name": { "zh": "SQL 注入", "en": "SQL Injection" },
      "description": { "zh": "…", "en": "…" },
      "icon": "database",
      "order": 180
    }
  ]
}
```

### 数据流向

```
src/data/scenarios/           ← 唯一数据源 (纳入版本控制)
        │
        │  npm run generate:manifest
        ▼
public/data/                  ← 构建产物 (.gitignore, 每次构建前清空重建)
        ├── scenarios-manifest.json
        └── scenarios/<category>/<id>.json
        │
        │  next build (output: export)
        ▼
out/                          ← 静态站点, 部署到 GitHub Pages
```

---

## 🔧 JSON 404 问题排查

部署后访问 `https://bin4xin.github.io/sentinel-sec-lab/` 时如遇 `scenarios-manifest.json` 404 错误：

**根因**：`next.config.ts` 中 `basePath: "/sentinel-sec-lab"`，浏览器实际请求路径为 `/sentinel-sec-lab/data/scenarios-manifest.json`。

**检查清单**：

```bash
npm run validate:scenarios     # 1. 校验场景数据
npm run generate:manifest      # 2. 运行 manifest 脚本
npm run build                  # 3. 构建
ls out/data/                   # 4. 检查 out/data
```

| 问题 | 解决方案 |
|:---|:---|
| 404 错误 | 确认 `out/data/scenarios-manifest.json` 存在 |
| 样式丢失 | 检查 `basePath` 是否与仓库名匹配 |
| 图片 404 | 检查 `public/assets/` 目录 |
| 场景加载失败 | 确认 `manifest` 中的 `file` 字段与 `public/data/scenarios/` 下的实际文件一致 |

---

## 📄 License

[MIT](https://github.com/Bin4xin/sentinel-sec-lab/blob/master/LICENSE)

<div align="center">

<sub>© 2026 Bin4xin · <a href="https://bin4xin.github.io/">Sentinel Sec Lab</a></sub>

</div>