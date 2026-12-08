"use client";

import {
  User,
  Bot,
  Terminal,
  Settings,
  Bug,
  ShieldCheck,
  ScanSearch,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Actor, ActorRole } from "@/types/agent-data";
import { getLocalizedText, UI_TEXT } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";
import { cn } from "@/lib/utils";

interface ScenarioActorsCardProps {
  actors?: Actor[];
}

/**
 * 角色徽章配色。
 *
 * 深色判定使用站点自身的 `.dark` 类（挂在 <html> 上，由 ThemeProvider 切换），
 * 而不是 Tailwind 默认的 `dark:` 媒体查询变体——否则手动切换主题时会与系统偏好不一致。
 * 浅色用 -600 深色字，深色模式用 -400 亮色字，两种背景下均保持足够对比度。
 */
const ROLE_CONFIG: Record<ActorRole, { icon: LucideIcon; badgeClass: string }> = {
  user: {
    icon: User,
    badgeClass: "bg-blue-500/10 text-blue-700 [&:where(.dark,.dark_*)]:text-blue-400",
  },
  assistant: {
    icon: Bot,
    badgeClass: "bg-purple-500/10 text-purple-700 [&:where(.dark,.dark_*)]:text-purple-400",
  },
  tool: {
    icon: Terminal,
    badgeClass: "bg-amber-500/10 text-amber-700 [&:where(.dark,.dark_*)]:text-amber-400",
  },
  system: {
    icon: Settings,
    badgeClass: "bg-slate-500/10 text-slate-700 [&:where(.dark,.dark_*)]:text-slate-400",
  },
  attacker: {
    icon: Bug,
    badgeClass: "bg-red-500/10 text-red-700 [&:where(.dark,.dark_*)]:text-red-400",
  },
  defender: {
    icon: ShieldCheck,
    badgeClass: "bg-emerald-500/10 text-emerald-700 [&:where(.dark,.dark_*)]:text-emerald-400",
  },
  analyst: {
    icon: ScanSearch,
    badgeClass: "bg-cyan-500/10 text-cyan-700 [&:where(.dark,.dark_*)]:text-cyan-400",
  },
};

/**
 * 场景参与者卡片：展示 Scenario.actors（可选字段，缺失时不渲染）。
 */
export function ScenarioActorsCard({ actors }: ScenarioActorsCardProps) {
  const { locale } = useLocale();
  const t = UI_TEXT[locale];

  if (!actors || actors.length === 0) return null;

  return (
    <div className="rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--card-border)] text-[var(--foreground)]">
          <Users size={15} />
        </span>
        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
          {t.scenario.actors}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        {actors.map((actor, i) => {
          const config = ROLE_CONFIG[actor.role] ?? ROLE_CONFIG.system;
          const Icon = config.icon;
          const name = getLocalizedText(actor.name, locale);
          const duty = getLocalizedText(actor.duty, locale);

          return (
            <div
              key={`${actor.role}-${i}`}
              className="grid grid-cols-1 gap-1.5 rounded-lg border border-[var(--card-border)] bg-[var(--background)] px-3 py-2 sm:grid-cols-[auto,minmax(0,1fr)] sm:items-start sm:gap-3"
            >
              <span
                className={cn(
                  "inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium",
                  config.badgeClass
                )}
              >
                <Icon size={11} className="shrink-0" />
                {t.roleLabels[actor.role] ?? actor.role}
              </span>

              <div className="min-w-0">
                {name && (
                  <div className="text-sm font-medium text-[var(--foreground)]">{name}</div>
                )}
                {duty && (
                  <div className="mt-0.5 text-xs leading-relaxed text-[var(--text-muted)]">
                    {duty}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
