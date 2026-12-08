/**
 * 双语文本。数据层强制要求 zh/en 同时存在，
 * 与 src/data/scenarios/scenario.schema.json 保持一致。
 */
export type LocalizedText = {
  zh: string;
  en: string;
};

export interface CodeBlock {
  language: string;       // "javascript", "python", "bash", "json", "typescript", "go", "java", "cpp", "ruby", "shell" etc.
  code: string;           // raw code content
  caption?: LocalizedText; // optional caption below code block
}

export interface SimStep {
  type: "user_message" | "assistant_text" | "tool_call" | "tool_result" | "system_event";
  content?: LocalizedText;       // optional: plain text content
  codeBlocks?: CodeBlock[];      // optional: code blocks with syntax highlighting
  toolName?: string;             // required for tool_call
  intent?: LocalizedText;        // optional: 这一步的行动意图（谁在做什么、为什么）
  expectation?: LocalizedText;   // optional: 这一步预期观察到的结果 / 判断依据
  annotation: LocalizedText;
}

/** 场景中参与者的角色 */
export type ActorRole =
  | "user"
  | "assistant"
  | "tool"
  | "system"
  | "attacker"
  | "defender"
  | "analyst";

/** 场景参与者：谁在这个场景里负责什么 */
export interface Actor {
  role: ActorRole;
  name: LocalizedText;
  duty: LocalizedText;
}

/** 关联的哨兵博客文章 */
export interface ArticleLink {
  title: string;          // 文章原始标题
  url: string;            // 绝对地址，如 https://bin4xin.github.io/about/xxx/
  path: string;           // 博客仓库内路径，如 _posts/about/xxx.md
  date?: string;          // YYYY-MM-DD
  author?: string;
  category?: string;      // 博客内的分类路径，如 about/Apache-Log4j2
  summary?: string;
}

export interface Scenario {
  id: string;              // 唯一 ID，与文件名（不含 .json）一致
  title: LocalizedText;
  description: LocalizedText;
  goal?: LocalizedText;    // 场景目标：这个场景要达成什么
  actors?: Actor[];        // 场景参与者及职责
  article?: ArticleLink;   // 关联的哨兵博客文章
  tags?: string[];
  source?: string;         // 内容来源（哨兵博客文章的仓库内路径）
  steps: SimStep[];
}

/** src/data/scenarios/meta.json 的分类元数据 */
export interface CategoryMeta {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  icon?: string | null;
  order: number;
}

/** public/data/scenarios-manifest.json 中的场景索引条目 */
export interface ManifestScenario {
  id: string;
  file: string;
  title: LocalizedText;
  description: LocalizedText;
  steps: number;
  tags: string[];
}

/** public/data/scenarios-manifest.json 中的分类条目 */
export interface ManifestCategory extends CategoryMeta {
  scenarios: ManifestScenario[];
}

export interface ScenariosManifest {
  version: number;
  totalCategories: number;
  totalScenarios: number;
  categories: ManifestCategory[];
}
