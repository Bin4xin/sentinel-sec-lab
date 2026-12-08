# 一次性迁移脚本

本目录下的脚本用于把场景数据从旧格式迁移到当前格式。
**迁移已经完成并提交**，脚本仅作为变更记录保留，重复执行是幂等的（不会改变现有数据）。

| 脚本 | 作用 |
|:---|:---|
| `migrate-scenarios.mjs` | `chNN.json` → 语义化 slug；`version` → `id`；补齐缺失的 `annotation` / `toolName`；修正 `claude-code-dive` 标题错位 |
| `fix-i18n-content.mjs` | 裸字符串 `content` → `{ zh, en }` 双语对象；纯代码类内容迁移到 `codeBlocks` |
| `fix-empty-captions.mjs` | 移除 `caption` 为空字符串的占位对象 |
| `fix-dive-titles.mjs` | 对齐 `claude-code-dive` 各场景的标题与描述语义 |
| `fix-weak-titles.mjs` | 修正占位符描述与中英混填的标题 |
| `fix-beacon-bypass.mjs` | 修正 `cobalt-strike/beacon-bypass` 的中英标题与占位描述 |
| `restore-lost-codeblocks.mjs` | **修复数据丢失**：`fix-empty-captions.mjs` 的早期版本误删了 82 个代码块，本脚本从 git HEAD 逐 step 比对并按原位置插回（恢复 101 个，含 i18n 迁移新增的） |
| `fix-codeblock-languages.mjs` | 规范化 `language`：`console` → `text`（Prism 无 console 语法）、`js` → `javascript` |

> ⚠️ **`fix-empty-captions.mjs` 的历史 bug 已修复**
>
> 早期版本用 `.filter()` 移除空 caption 的代码块时 `return false`，
> 把**整个 codeBlock 一并删除**了（195 → 113，丢失 82 个）。
> 现在只删除 `caption` 字段本身，保留代码块。
> `restore-lost-codeblocks.mjs` 用于补回已丢失的部分。
> 当前代码块总数 **214** = 原始 195 + i18n 迁移从 content 转入的 19。

大部分脚本支持 `--dry-run` 参数：

```bash
node scripts/migrations/migrate-scenarios.mjs --dry-run
```

## 校验

数据结构的持续校验由 `scripts/validate-scenarios.mjs` 负责，
它已被挂到 `npm run dev` / `npm run build` 的前置步骤上，日常开发不需要运行本目录下的脚本。

```bash
npm run validate:scenarios
```
