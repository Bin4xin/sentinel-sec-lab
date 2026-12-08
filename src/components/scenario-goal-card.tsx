"use client";

import { Target } from "lucide-react";
import type { Scenario } from "@/types/agent-data";
import { getLocalizedText, UI_TEXT } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";

interface ScenarioGoalCardProps {
  goal?: Scenario["goal"];
}

/**
 * 场景目标卡片：展示 Scenario.goal（可选字段，缺失时不渲染）。
 */
export function ScenarioGoalCard({ goal }: ScenarioGoalCardProps) {
  const { locale } = useLocale();
  const t = UI_TEXT[locale];

  if (!goal) return null;

  const goalText = getLocalizedText(goal, locale);
  if (!goalText) return null;

  return (
    <div className="rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] p-4">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--card-border)] text-[var(--foreground)]">
          <Target size={15} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            {t.scenario.goal}
          </div>
          <p className="mt-1 text-sm leading-relaxed text-[var(--foreground)]">{goalText}</p>
        </div>
      </div>
    </div>
  );
}
