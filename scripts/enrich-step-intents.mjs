/**
 * scripts/enrich-step-intents.mjs
 *
 * 为每个 step 补齐两个叙事字段：
 *   - intent      : 这一步**谁在做什么、为什么**
 *   - expectation : 这一步**预期观察到什么 / 判断依据**
 *
 * 与 step 类型的语义严格对齐：
 *
 *   | type           | 谁在动         | intent 回答                | expectation 回答             |
 *   |----------------|----------------|----------------------------|------------------------------|
 *   | user_message   | 用户            | 用户提出了什么诉求         | 助手/系统应给出什么回应      |
 *   | assistant_text | 助手            | 助手在回答/讲解什么         | 回答里应包含什么关键信息      |
 *   | tool_call      | 助手 → 工具     | 助手调用了哪个工具做什么   | 工具调用成功意味着什么        |
 *   | tool_result    | 工具            | 工具返回了什么结果         | 从结果里应读出什么            |
 *   | system_event   | 系统/运行时     | 系统报告了什么事件         | 观察到该事件说明什么          |
 *
 * ## 主体短语（subject）
 *
 * 这一步「在讲什么」由两个来源决定，区别在于**要不要加引号**：
 *
 *   - 来自 `content` —— 这是这一步真正说出口的话，用「」/"" 引起来；
 *   - 来自 `annotation` —— 这是对这一步的标签式说明，直接跟在冒号后面。
 *
 * 优先用 `content`；`content` 缺失、或者它的首句以冒号结尾（说明真正的语义在
 * 后续行 / annotation 里）时，退回 `annotation`。
 *
 * ## 角色
 *
 * 与场景 `actors` 的分工保持一致。注意：
 *   - `tool_call` 的发起方是**助手**，不是工具；
 *   - `tool_result` 的产生方才是工具；
 *   - `system_event` 的产生方是系统/运行时 —— 场景 actors 里的 `system`
 *     往往是被访问的目标系统，不能直接当事件产生方。
 *
 * 幂等：默认只补齐缺失字段；加 `--force` 可强制重算（丢弃手工微调）。
 *
 * 运行方式：
 *   node scripts/enrich-step-intents.mjs            # 只补齐缺失字段
 *   node scripts/enrich-step-intents.mjs --force    # 强制覆盖
 *   node scripts/enrich-step-intents.mjs --dry-run  # 只报告
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "src", "data", "scenarios");

const FORCE = process.argv.includes("--force");
const DRY = process.argv.includes("--dry-run");

/* ------------------------------------------------------------------ */
/* 文本工具                                                            */
/* ------------------------------------------------------------------ */

/** 截断到自然边界（不切碎词），并补上省略号 */
function clip(text, max) {
  if (!text) return "";
  const t = text.trim();
  if (t.length <= max) return t;
  const head = t.slice(0, max);
  const cut = Math.max(
    head.lastIndexOf("，"),
    head.lastIndexOf("、"),
    head.lastIndexOf("："),
    head.lastIndexOf(" "),
    head.lastIndexOf(","),
    head.lastIndexOf(" ")
  );
  const body = cut > max * 0.5 ? head.slice(0, cut) : head;
  return `${body.replace(/[，、：,:\s]+$/, "")}…`;
}

/** 取第一个子句作为主体短语 */
function firstClause(text) {
  if (!text) return "";
  const line = text.split("\n").find((l) => l.trim().length > 0) ?? "";
  const m = line.match(/^[^。！？!?]*[。！？!?]?/);
  return (m ? m[0] : line).trim();
}

/** 去掉 markdown 装饰，便于放进一句话里 */
function stripMarkdown(text) {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/^\s*#{1,6}\s*/gm, " ")
    .replace(/^\s*>\s*/gm, " ")
    .replace(/^\s*[-*+]\s+/gm, " ")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** 去掉结尾的冒号 —— 冒号后面通常还有真正的内容 */
function dropTrailingColon(text) {
  return text.replace(/[：:]\s*$/, "").trim();
}

/**
 * 判定 annotation 是否「太泛」。
 * 泛化注释（"助手响应"、"Assistant Response"…）不能当主体。
 */
const GENERIC_ANNOTATIONS = new Set([
  // zh
  "助手响应",
  "助手总结",
  "助手讲解",
  "助手输出",
  "助手回答",
  "工具输出",
  "工具执行结果",
  "工具结果",
  "系统事件",
  "用户执行操作",
  "用户操作",
  "用户输入",
  "用户请求",
  "系统输出",
  "系统提示",
  // en
  "assistant response",
  "assistant summary",
  "assistant reply",
  "assistant explanation",
  "tool output",
  "tool result",
  "tool execution result",
  "system event",
  "system output",
  "system prompt",
  "user action",
  "user operation",
  "user input",
  "user request",
]);

function isGeneric(text) {
  if (!text) return true;
  return GENERIC_ANNOTATIONS.has(text.trim().toLowerCase());
}

/* ------------------------------------------------------------------ */
/* 角色映射                                                            */
/* ------------------------------------------------------------------ */

const TYPE_ROLE = {
  user_message: "user",
  assistant_text: "assistant",
  tool_call: "assistant",
  tool_result: "tool",
  system_event: "system",
};

/** 取该 step 的角色标签，优先用场景 actors 里的自定义名字 */
function roleLabel(step, actors, lang) {
  const role = TYPE_ROLE[step.type];
  const fallback = {
    user: { zh: "用户", en: "User" },
    assistant: { zh: "助手", en: "Assistant" },
    tool: { zh: "工具", en: "Tool" },
    system: { zh: "系统/运行时", en: "the runtime" },
  }[role];
  if (step.type === "system_event") return fallback[lang];

  const actor = (actors || []).find((a) => a.role === role);
  const name = actor?.name?.[lang]?.trim();
  return name || fallback[lang];
}

/* ------------------------------------------------------------------ */
/* 主体短语提取                                                        */
/* ------------------------------------------------------------------ */

/**
 * 只有标题词、后面才是正文的行（「总结：」「Summary:」…）。
 * 这种行当不了主体，要往后找真正的内容。
 */
const HEADING_ONLY = new Set([
  "总结",
  "摘要",
  "小结",
  "结论",
  "概述",
  "说明",
  "备注",
  "注意",
  "补充",
  "要点",
  "步骤",
  "流程",
  "summary",
  "conclusion",
  "overview",
  "note",
  "notes",
  "remark",
  "remarks",
  "steps",
]);

/**
 * @returns {{ text: string, source: "content" | "annotation" | "code" | "tool" }}
 */
function subjectOf(step, lang) {
  const max = lang === "zh" ? 32 : 48;

  /* --- 1) content：这一步真正说出口的话 --- */
  const content = step.content?.[lang] ?? "";
  // 纯链接开头的内容（参考链接）不适合当主体，退回 annotation
  const isBareLink = /^\s*https?:\/\/\S+\s*$/m.test(content) && /^\s*https?:\/\//.test(content);
  if (content && !isBareLink) {
    const lines = content.split("\n");
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      let cleaned = stripMarkdown(firstClause(trimmed));
      cleaned = dropTrailingColon(cleaned);
      if (!cleaned) continue;
      // 纯标题行 → 往后找
      if (HEADING_ONLY.has(cleaned.toLowerCase())) continue;
      if (cleaned.length >= 4) {
        return { text: clip(cleaned, max), source: "content" };
      }
    }
  }

  /* --- 2) annotation：对这一步的标签式说明 --- */
  const ann = step.annotation?.[lang] ?? "";
  if (!isGeneric(ann)) {
    const cleaned = asPurpose(ann, lang);
    if (cleaned && !HEADING_ONLY.has(cleaned.toLowerCase())) {
      return { text: clip(cleaned, max), source: "annotation" };
    }
  }

  /* --- 3) 代码块首行 --- */
  const cb = step.codeBlocks?.[0]?.code ?? "";
  const first = cb.split("\n").find((l) => l.trim().length > 0) ?? "";
  if (first) {
    const cleaned = dropTrailingColon(stripMarkdown(first));
    if (cleaned) return { text: clip(cleaned, max), source: "code" };
  }

  /* --- 4) 兜底：连代码块都没有时，用工具名撑起一个可读的短语 --- */
  const tool = step.toolName?.trim();
  if (tool) return { text: tool, source: "tool" };

  return { text: "", source: "content" };
}

/**
 * 按语言习惯给主体加引号。
 *
 * 主体一律加引号 —— 无论它来自 content（说出口的话）还是
 * annotation（标签式说明），加引号后嵌进句子里读着都自然。
 */
function quote(subject, lang) {
  if (!subject.text) return "";
  // 中文习惯：句号不写进引号里
  const text = lang === "zh" ? subject.text.replace(/[。！？!?]+$/, "") : subject.text;
  return lang === "zh" ? `「${text}」` : `"${text}"`;
}

/**
 * annotation 往往是「模型请求读取源码文件」这种主谓结构，
 * 直接跟在冒号后面略显啰嗦，这里把主语和请求动词剥掉，
 * 只留下「做了什么」。
 */
const SUBJECT_NOUNS_ZH = /^(用户|助手|模型|系统|工具|程序|开发者|分析者|攻击者|防守方)\s*/;
const REQUEST_VERBS_ZH = /^(请求|尝试|决定|选择|发起|调用|先|模型)\s*/;
const SUBJECT_NOUNS_EN = /^(the\s+)?(model|user|assistant|system|tool|program)\s+/i;
const REQUEST_VERBS_EN = /^(requests?|attempts?|decides?|chooses?|initiates?|calls?|first)\s+/i;

/**
 * 「章节：xxx」「Section: xxx」这类前缀只是在说这是文章的哪一节，
 * 真正的信息在冒号后面，去掉前缀更干净。
 */
const SECTION_PREFIX_ZH = /^章节[:：]\s*/;
const SECTION_PREFIX_EN = /^section[:：]\s*/i;

/** 把 annotation 改写成目的短语 */
function asPurpose(text, lang) {
  let t = stripMarkdown(text);
  if (!t) return "";
  t = dropTrailingColon(t);
  if (lang === "zh") {
    t = t.replace(SECTION_PREFIX_ZH, "").replace(SUBJECT_NOUNS_ZH, "").replace(REQUEST_VERBS_ZH, "").trim();
  } else {
    t = t.replace(SECTION_PREFIX_EN, "").replace(SUBJECT_NOUNS_EN, "").replace(REQUEST_VERBS_EN, "").trim();
  }
  return t;
}

/* ------------------------------------------------------------------ */
/* 类型模板                                                            */
/* ------------------------------------------------------------------ */

/** 场景目标短语（用于说明「为什么做这一步」） */
function goalPhrase(scenario, lang) {
  const goal = scenario.goal?.[lang] ?? "";
  if (!goal) return "";
  const first = dropTrailingColon(firstClause(goal));
  return clip(stripMarkdown(first), lang === "zh" ? 30 : 44);
}

/**
 * 为一个 step 生成 intent / expectation。
 */
function buildNarrative(step, scenario, index, total) {
  const zh = subjectOf(step, "zh");
  const en = subjectOf(step, "en");
  const zhQ = quote(zh, "zh");
  const enQ = quote(en, "en");
  const zhRole = roleLabel(step, scenario.actors, "zh");
  const enRole = roleLabel(step, scenario.actors, "en");
  const zhGoal = goalPhrase(scenario, "zh");
  const enGoal = goalPhrase(scenario, "en");
  const tool = step.toolName || "";
  const hasCode = (step.codeBlocks?.length ?? 0) > 0;
  const first = index === 0;
  const last = index === total - 1;

  /* ---------------- user_message ---------------- */
  if (step.type === "user_message") {
    return {
      intent: {
        zh: first
          ? `${zhRole}以${zhQ}开启本场景，明确这次要达成的目标。`
          : `${zhRole}接着提出${zhQ}，把话题推进到下一个待解决的问题。`,
        en: first
          ? `${enRole} opens the scenario with ${enQ}, stating what this run has to achieve.`
          : `${enRole} follows up with ${enQ}, moving on to the next problem to solve.`,
      },
      expectation: {
        zh: `助手应给出可直接执行的步骤或明确结论，让${zhRole}知道下一步具体怎么做${
          zhGoal ? `，全程服务于场景目标「${zhGoal}」` : ""
        }。`,
        en: `The assistant should give directly executable steps or a definite conclusion so ${enRole} knows exactly what to do next${
          enGoal ? `, staying focused on the scenario goal "${enGoal}"` : ""
        }.`,
      },
    };
  }

  /* ---------------- assistant_text ---------------- */
  if (step.type === "assistant_text") {
    return {
      intent: {
        zh: `${zhRole}回应上一问，${zhQ ? `围绕${zhQ}` : "补充说明"}把结论和做法讲清楚。`,
        en: `${enRole} answers the previous question, ${enQ ? `addressing ${enQ}` : "adding detail"} so the conclusion and method are clear.`,
      },
      expectation: {
        zh: `回答中应出现可复现的命令、参数或判断依据，而不是只给结论${
          hasCode ? "；本步的代码块应能直接复制运行" : ""
        }。`,
        en: `The reply should carry reproducible commands, parameters or concrete criteria rather than a bare conclusion${
          hasCode ? "; the code block shipped with this step should be directly runnable" : ""
        }.`,
      },
    };
  }

  /* ---------------- tool_call ---------------- */
  if (step.type === "tool_call") {
    // 主体本身就是工具名时不再重复一遍
    const zhDetail = zh.source === "tool" ? "" : zhQ ? `：${zhQ}` : "";
    const enDetail = en.source === "tool" ? "" : enQ ? `: ${enQ}` : "";
    return {
      intent: {
        zh: `${zhRole}发起对 ${tool} 工具的调用${zhDetail}${
          zhGoal ? `，以推进场景目标「${zhGoal}」` : ""
        }。`,
        en: `${enRole} dispatches a call to the ${tool} tool${enDetail}${
          enGoal ? `, advancing the scenario goal "${enGoal}"` : ""
        }.`,
      },
      expectation: {
        zh: `调用应被成功发起、参数指向明确目标；下一步的「工具结果」应能拿到与之对应的返回。`,
        en: `The call should be dispatched successfully with parameters pointing at a definite target; the following tool-result step should then carry the matching return value.`,
      },
    };
  }

  /* ---------------- tool_result ---------------- */
  if (step.type === "tool_result") {
    // 主体本身就是工具名时不再重复一遍
    const zhDetail = zh.source === "tool" ? "" : zhQ ? `，呈现${zhQ}` : "";
    const enDetail = en.source === "tool" ? "" : enQ ? `, showing ${enQ}` : "";
    const zhJudge = zh.source === "tool" ? "这一步" : zhQ || "这一步";
    const enJudge = en.source === "tool" ? "this step" : enQ || "this step";
    return {
      intent: {
        zh: `${tool} 返回执行结果${zhDetail}${zhDetail ? "" : "，供下一步判断"}。`,
        en: `${tool} returns its execution result${enDetail}${enDetail ? "" : " for the next step to judge"}.`,
      },
      expectation: {
        zh: hasCode
          ? `结果中应能看到代码块所示的实际输出，据此判断${zhJudge}是否达成预期。`
          : `结果中应能读出与${zhJudge}相关的关键信息，据此判断这一步是否达成预期。`,
        en: hasCode
          ? `The output should show the actual result carried by the code block, which is how you judge whether ${enJudge} met expectations.`
          : `The output should expose the key information related to ${enJudge}, which is how you judge whether it met expectations.`,
      },
    };
  }

  /* ---------------- system_event ---------------- */
  if (step.type === "system_event") {
    return {
      intent: {
        zh: `系统/运行时自动产生${zhQ ? zhQ : "一个"}事件，标记流程走到了哪个阶段。`,
        en: `The runtime automatically raises ${enQ ? `the event ${enQ}` : "an event"}, marking which stage the flow has reached.`,
      },
      expectation: {
        zh: `应观察到该事件确实发生，说明环境或流程状态符合预期${
          last ? "，也标志着本场景演示接近尾声" : ""
        }。`,
        en: `The event should actually be observed, confirming the environment or flow state is as expected${
          last ? ", and signalling that the scenario demo is nearing its end" : ""
        }.`,
      },
    };
  }

  return {};
}

/* ------------------------------------------------------------------ */

function listScenarioFiles() {
  const out = [];
  for (const dir of fs.readdirSync(SRC, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const dirPath = path.join(SRC, dir.name);
    for (const file of fs.readdirSync(dirPath).filter((f) => f.endsWith(".json"))) {
      out.push({ rel: `${dir.name}/${file}`, abs: path.join(dirPath, file) });
    }
  }
  return out;
}

function main() {
  console.log(
    DRY ? "🔍 DRY RUN（不加 --dry-run 才会写入）\n" : "🚧 Enriching step intents...\n"
  );

  let filled = 0;
  let skipped = 0;
  let files = 0;
  const missingSubject = [];

  for (const f of listScenarioFiles()) {
    const data = JSON.parse(fs.readFileSync(f.abs, "utf-8"));
    const steps = data.steps || [];
    let dirty = false;

    steps.forEach((step, index) => {
      if (step.intent && step.expectation && !FORCE) {
        skipped++;
        return;
      }

      const narrative = buildNarrative(step, data, index, steps.length);
      if (!narrative.intent || !narrative.expectation) {
        skipped++;
        return;
      }

      // 兜底：主体为空时不要写出空引号
      const clean = (obj) => ({
        zh: obj.zh.replace(/「」/g, "").replace(/\s+/g, " ").trim(),
        en: obj.en.replace(/""/g, "").replace(/\s+/g, " ").trim(),
      });

      step.intent = clean(narrative.intent);
      step.expectation = clean(narrative.expectation);

      if (!subjectOf(step, "zh").text) missingSubject.push(`${f.rel} step${index}`);

      filled++;
      dirty = true;
    });

    if (dirty) {
      files++;
      if (!DRY) fs.writeFileSync(f.abs, JSON.stringify(data, null, 2) + "\n", "utf-8");
    }
  }

  console.log(`   已填充: ${filled} 步`);
  console.log(`   已跳过: ${skipped} 步`);
  console.log(`   受影响文件: ${files}`);

  if (missingSubject.length) {
    console.log(`\n   ⚠️  无法提取主体短语的步骤 (${missingSubject.length}):`);
    missingSubject.forEach((m) => console.log(`      ${m}`));
  }

  console.log(`\n${DRY ? "🔍 DRY RUN complete" : "✅ Done"}\n`);
}

main();
