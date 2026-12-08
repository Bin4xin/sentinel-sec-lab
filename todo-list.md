# todo-list.md — 哨兵场景库待办清单

> 用途：跟踪「博客文章 → 场景数据」的同步进度，以及场景数据的持续丰富化工作。
> 最后更新：2026-12-08

---

## 📊 当前进度总览

| 指标 | 数值 |
|:---|:---|
| 哨兵博客文章总数 | 149（原按 `.md` 统计 106，`.markdown` 扩展名同样计入） |
| 已关联到场景的文章 | 49（覆盖 62 个场景） |
| **尚未同步的文章** | **57** |
| 场景总数 | 62 |
| 已有 `goal`（场景目标）的场景 | 62 / 62 |
| 已有 `actors`（角色分工）的场景 | 62 / 62 |
| 已有 step 级 `intent`/`expectation` 的步骤 | 466 / 466 |
| 关联文章链接可达性 | 49 / 49 全部 200（实测） |

复现统计：

```bash
node scripts/link-blog-posts.mjs --report   # 列出未被引用的文章
node scripts/enrich-step-intents.mjs --dry-run # 统计缺失 intent/expectation 的步骤
npm run validate:scenarios                   # 数据校验
```

---

## 🗂 阶段一：安全研究类文章（`about/`，10 篇）

> 优先级最高。这类文章与现有场景体系（`code-audit/`、`cobalt-strike/`、`waf/`）最贴近，
> 补齐后可以直接扩展成新的分类或并入现有分类。

| # | 文章 | 建议归属 | 状态 |
|:--|:---|:---|:---|
| 1 | `_posts/about/Poseidon3/2026-07-16-anti-burp-token-leakage.md` | 新建 `poseidon3/` 分类 | ⬜ |
| 2 | `_posts/about/Poseidon3/2026-07-16-file-upload-unauthorized-access.md` | 新建 `poseidon3/` 分类 | ⬜ |
| 3 | `_posts/about/Poseidon3/2026-07-16-sub-account-management-unauthorized-access.md` | 新建 `poseidon3/` 分类 | ⬜ |
| 4 | `_posts/about/Poseidon3/2026-07-16-system-config-information-disclosure.md` | 新建 `poseidon3/` 分类 | ⬜ |
| 5 | `_posts/about/Poseidon3/2026-07-16-user-registration-unauthorized-access.md` | 新建 `poseidon3/` 分类 | ⬜ |
| 6 | `_posts/about/Poseidon3/2026-07-16-username-enumeration.md` | 新建 `poseidon3/` 分类 | ⬜ |
| 7 | `_posts/about/DevSecOps/2026-07-30-Introduction-to-DevSecOps-Security-Toolchain-Solutions.md` | 新建 `devsecops/` 分类 | ⬜ |
| 8 | `_posts/about/CobaltStrike/2022-02-20-Cobalt-Stike-C2-Server-hidden.md` | 并入 `cobalt-strike/` | ⬜ |
| 9 | `_posts/about/2025-02-01-get-start.md` | 站点自述，**不建场景**，仅作为「关于」页外链 | ⬜ |
| 10 | `_posts/about/2021-11-07-get-start-en.md` | 同上（英文版） | ⬜ |

**阶段一验收标准**

- [ ] `poseidon3/` 分类已在 `src/data/scenarios/meta.json` 中声明（注意 icon 必须是合法的 lucide 图标名）
- [ ] 6 篇 Poseidon3 文章各自产出一个场景，`article.path` / `article.url` / `article.date` 三者齐全
- [ ] 新场景同样带 `goal` + `actors` + step 级 `intent`/`expectation`
- [ ] `npm run validate:scenarios` 通过

---

## 📱 阶段二：Android 逆向系列（`blog/`，11 篇）

> 与现有的 `wechat-miniapp-reverse/` 分类同源，可独立成 `android-reverse/` 分类。

| # | 文章 | 备注 | 状态 |
|:--|:---|:---|:---|
| 1 | `_posts/blog/2025-03-11-Android-reverseLearing.md` | 逆向总览，适合做该分类的第 0 步 | ⬜ |
| 2 | `_posts/blog/2025-03-11-Android-Frida-Learning.md` | Frida 基础 | ⬜ |
| 3 | `_posts/blog/2025-03-11-Android-SSLProxy.md` | SSL Proxying，与 `frida-hook-crypto` 呼应 | ⬜ |
| 4 | `_posts/blog/2019-12-26-how-hook-android-work.md` | Hook 原理 | ⬜ |
| 5 | `_posts/blog/2019-12-15-android-hook.md` | Hook 实操 | ⬜ |
| 6 | `_posts/blog/2019-12-18-android-drozer-scan.md` | drozer 扫描 | ⬜ |
| 7 | `_posts/blog/2019-12-31-scrcpy-android-in-linux.md` | 投屏环境 | ⬜ |
| 8 | `_posts/blog/2025-06-12-Android-Development-Environment-Setup.md` | 环境搭建 | ⬜ |
| 9 | `_posts/blog/2025-06-12-Android-Magisk-Root-Management.md` | root 管理 | ⬜ |
| 10 | `_posts/blog/2025-06-12-Android-Security-Testing-Tools.md` | 测试工具集 | ⬜ |
| 11 | `_posts/blog/2025-06-12-Android-Xposed-Framework-Setup.md` | Xposed 框架 | ⬜ |

**阶段二验收标准**

- [ ] 新建 `android-reverse/` 分类并在 `meta.json` 注册
- [ ] 11 篇文章全部有对应场景（或在 `todo-list.md` 中标注「合并进 XX 场景」并说明理由）
- [ ] 与 `wechat-miniapp-reverse/` 的重复内容已去重（例如 SSL Pinning 绕过）

---

## 🏁 阶段三：CTF / 漏洞复现（`blog/`，8 篇）

| # | 文章 | 建议归属 | 状态 |
|:--|:---|:---|:---|
| 1 | `_posts/blog/2020-01-08-me-and-myGirlfriend-walkthrough.md` | `ctf/`（Vulnhub 靶机） | ⬜ |
| 2 | `_posts/blog/2021-07-12-Mord-code-in-CTF.md` | `ctf/crypto`（摩尔斯码） | ⬜ |
| 3 | `_posts/blog/2022-04-05-mongoDB-unauth-pentest-walkthrough.md` | 新建 `mongodb/` 分类 | ⬜ |
| 4 | `_posts/blog/2022-10-08-ruoyi-vuln-summary.md` | 新建 `ruoyi/` 分类 | ⬜ |
| 5 | `_posts/blog/2021-04-15-yonyou-java-underser.md` | `deser-walkthrough/`（用友反序列化） | ⬜ |
| 6 | `_posts/blog/2022-09-25-Industrial-Internet-CTF-2022.md` | `ctf/` | ⬜ |
| 7 | `_posts/blog/2022-09-30-ICT-network-security-CTF.md` | `ctf/` | ⬜ |
| 8 | `_posts/blog/2022-11-03-Provincial-Communication-and-Internet-Industry-Vocational-Skills-Competition.md` | `ctf/` | ⬜ |

**阶段三验收标准**

- [ ] 每个场景都写清「靶场地址 / 题目类型 / 解题步骤 / FLAG」
- [ ] 摩尔斯码那篇可考虑合并进已有的 `ctf/crypto.json`（若合并需在脚本 `EXPLICIT_MAP` 中标注）

---

## 🛠 阶段四：工具与开发环境（`blog/`，21 篇）

> 这类文章体量小、知识点单一，建议**按主题合并成少量场景**，
> 而不是一篇一场景 —— 否则场景列表会被零散的环境搭建内容淹没。

| # | 文章 | 合并建议 | 状态 |
|:--|:---|:---|:---|
| 1 | `_posts/blog/2019-09-01-findomain.md` | 新建 `tools/findomain` | ⬜ |
| 2 | `_posts/blog/2020-01-21-GyoiThon-scanner.md` | 并入上条 → `tools/domain-enumeration` | ⬜ |
| 3 | `_posts/blog/2021-11-23-FRP-Based-On-Golang.md` | 新建 `tools/frp` | ⬜ |
| 4 | `_posts/blog/2020-01-07-fortify-error-no-rules-file-found.md` | 并入 `code-audit/maven-build-errors` | ⬜ |
| 5 | `_posts/blog/2020-01-09-maven-project-build.md` | 并入 `code-audit/maven-build-errors` | ⬜ |
| 6 | `_posts/blog/2020-01-19-maven-build-javapro.md` | 并入 `code-audit/maven-build-errors` | ⬜ |
| 7 | `_posts/blog/2021-05-07-Realization-of-Openplc-simulation-communication-based-on-Modbus-protocol-and-KingView-I.md` | 新建 `ics/modbus-openplc` | ⬜ |
| 8 | `_posts/blog/2019-12-25-modsec-test.md` | 并入 `waf/modsecurity-bypass` | ⬜ |
| 9 | `_posts/blog/2019-11-10-Ubuntu-linux-with-arm.md` | 新建 `tools/arm-linux-env` | ⬜ |
| 10 | `_posts/blog/2019-12-30-shell-reserve-back.md` | 新建 `tools/shell-reverse` | ⬜ |
| 11 | `_posts/blog/2024-07-18-Upgrade-Your-XZ-Version.md` | 新建 `tools/xz-upgrade` | ⬜ |
| 12 | `_posts/blog/2026-02-05-compile-steghide-for-macOS-10.15.7-Catalina.md` | 新建 `tools/steghide-build` | ⬜ |
| 13 | `_posts/blog/2026-08-08-Burp-Suite-macOS-Catalina-install-setup-walkthrough.md` | 并入 `burp/` 分类 | ⬜ |
| 14 | `_posts/blog/2022-11-28-Record-Sounds-in-macOS13-by-OBS.md` | 暂不建场景（与安全无关） | ⬜ |
| 15 | `_posts/blog/2022-11-18-Jekyll-devOps-how-to-add-vistor-and-times-I.md` | 暂不建场景（站点运维） | ⬜ |
| 16 | `_posts/blog/2022-11-21-Jekyll-devOps-how-to-add-vistor-and-times-II.md` | 暂不建场景（站点运维） | ⬜ |
| 17 | `_posts/blog/2026-08-26-jekyll-vmware-remote-dev.md` | 暂不建场景（站点运维） | ⬜ |
| 18 | `_posts/blog/2021-10-24-The-boundary-between-public-cloud-and-private-cloud.md` | 暂不建场景（架构随笔） | ⬜ |
| 19 | `_posts/blog/2021-11-15-Feelings-with-using-Github-Action.md` | 暂不建场景（工具随笔） | ⬜ |
| 20 | `_posts/blog/2021-03-13-thereis-something2say.md` | 暂不建场景（随笔） | ⬜ |
| 21 | `_posts/blog/2021-10-26-memorandum-todo.md` | 暂不建场景（随笔） | ⬜ |

**阶段四验收标准**

- [ ] 标记为「暂不建场景」的文章，在本文档中**写明理由**，避免以后反复讨论
- [ ] 合并进已有场景的，必须同步更新 `scripts/link-blog-posts.mjs` 的 `EXPLICIT_MAP`
- [ ] 合并后的场景 `article` 指向主文章，`steps` 里保留另一篇文章的关键步骤

---

## 📝 阶段五：随笔 / 站点杂文（`daily/` 4 篇 + `top/` 3 篇，共 7 篇）

> 这 7 篇是站点早期内容，与安全场景无直接关系。
> **建议：明确标记为「不入场景库」**，把它们排除在 `--report` 的统计口径之外，
> 让「未同步文章」这个数字真正代表需要跟进的工作量。

| # | 文章 | 状态 |
|:--|:---|:---|
| 1 | `_posts/daily/2020-11-11-daily-post-test-article.md` | ⬜ |
| 2 | `_posts/daily/2021-06-27-Weeding-in-Anqing.md` | ⬜ |
| 3 | `_posts/daily/2021-12-11-随便写些.md` | ⬜ |
| 4 | `_posts/daily/2022-09-09-Memroy-Of-Internet-FromCHN-Bybin4xin.md` | ⬜ |
| 5 | `_posts/top/2019-09-11-first-day.md` | ⬜ |
| 6 | `_posts/top/2020-02-24-how-to-preview-datas.md` | ⬜ |
| 7 | `_posts/top/2021-07-07-Jekyll-site-routers-and-config.md` | ⬜ |

**阶段五验收标准**

- [ ] `scripts/link-blog-posts.mjs` 增加 `--exclude` / 忽略目录配置，把 `daily/`、`top/` 排除出统计
- [ ] 本文档「当前进度总览」里的「尚未同步的文章」数字随之更新

---

## 🔧 阶段六：工程与数据维护（持续项）

### 6.1 博客文章链接巡检

- [x] 2026-12-08 实测 49 个 `article.url` 全部返回 **200**
- [x] 2026-12-08 索引扩展到 149 篇（新增 `.markdown` 扩展名 + 默认 permalink 推导），
      149 篇文章 URL 全部实测 **200**
- [ ] 把链接巡检做成脚本（`scripts/check-blog-links.mjs`），纳入 `npm run validate` 或 CI
- [ ] 关注 `https://bin4xin.github.io/about/Cobalt-Strike-beacon-bypass-walkthrough/` ——
      历史上曾出现过 404（gh-pages 部署未包含该 permalink），需确认稳定可访问

### 6.2 场景叙事字段

- [x] 62 / 62 场景补齐 `goal`
- [x] 62 / 62 场景补齐 `actors`
- [x] 440 / 440 步骤补齐 `intent` + `expectation`
- [ ] 人工抽检 step 级 `intent`/`expectation` 的措辞质量
      （当前由 `scripts/enrich-step-intents.mjs` 按类型模板生成，机械感偏强）
- [ ] 对信息量高的关键场景，**手工重写** `intent`/`expectation`，覆盖脚本生成结果
- [x] 2026-12-08 两个信息量最高的场景已手工重写为完整多步流程：
      - `deser-walkthrough/struts2-deser.json`（1 → 16 步，对应博客四节结构）
      - `code-audit/maven-build-errors.json`（1 → 12 步，克隆 → 报错 → 定位 → 修 POM → 重建 → 验证产物）

### 6.3 文档同步

- [ ] `PROMPT.md` 补充 `goal` / `actors` / `article` / `step.intent` / `step.expectation` 字段说明
- [ ] `README.md` / `README-en.md` 补充场景文件格式的新字段
- [ ] 新增场景的检查清单里加入「必须填写 `goal` + `actors` + `article`」

### 6.4 脚本工具链

- [x] `scripts/blog.config.json` —— 博客路径 / baseUrl / postsDir 集中配置
- [x] `scripts/link-blog-posts.mjs` —— 场景↔文章关联（62 / 62 命中）
- [x] `scripts/apply-scenario-narratives.mjs` —— 人工撰写的 `goal` / `actors` 权威表
- [x] `scripts/enrich-step-intents.mjs` —— step 级 `intent` / `expectation` 生成（幂等）
- [x] `scripts/migrations/fix-mojibake.mjs` —— 乱码块级还原
- [x] `scripts/migrations/survey-mojibake.mjs` —— 乱码审计
- [ ] 给 `link-blog-posts.mjs` 增加 `--exclude <dir>` 参数
- [ ] 把 `enrich-step-intents.mjs` 的 `--force` 覆盖行为写进 `PROMPT.md` 警告区

---

## 📐 新增场景的标准流程（速查）

1. **挑文章**：从上面四期的清单里选一篇，确认还没有对应场景
2. **建分类**：需要新分类就在 `src/data/scenarios/meta.json` 里登记
   （`id` / `name` / `description` / `icon` / `order`，`icon` 必须是合法 lucide 名称）
3. **写数据**：`src/data/scenarios/<分类>/<语义化-slug>.json`
   - `id` = 文件名（无扩展名），全局唯一
   - `title` / `description` 双语
   - `goal`（场景目标）、`actors`（角色分工）
   - `article`（关联博客文章：`title` / `url` / `path` / `date` / `author` / `category`）
   - `steps[]`：每步带 `annotation`（必填）、`content` / `codeBlocks`（至少一个）、
     `intent` + `expectation`
4. **登记映射**：在 `scripts/link-blog-posts.mjs` 的 `EXPLICIT_MAP` 里加一条
5. **补叙事**：跑 `node scripts/apply-scenario-narratives.mjs`（若表里没有就手工加）
   与 `node scripts/enrich-step-intents.mjs`
6. **校验**：`npm run validate:scenarios`
7. **预览 / 构建**：`npm run dev` → `http://localhost:3201/sentinel-sec-lab/`；`npm run build`

详细字段说明见 [`PROMPT.md`](./PROMPT.md)。

---

## 🚦 优先级建议

| 优先级 | 内容 | 预估工作量 |
|:---|:---|:---|
| P0 | 阶段六（文档同步 + 巡检脚本） | 半天 |
| P1 | 阶段一（安全研究类 10 篇） | 2–3 天 |
| P2 | 阶段二（Android 逆向 11 篇） | 2–3 天 |
| P3 | 阶段三（CTF / 漏洞复现 8 篇） | 2 天 |
| P4 | 阶段四（工具类 21 篇，多为合并） | 1–2 天 |
| P5 | 阶段五（随笔 7 篇，仅标注排除） | 1 小时 |
