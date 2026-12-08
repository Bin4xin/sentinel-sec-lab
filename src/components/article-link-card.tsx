"use client";

import { BookOpen, ExternalLink } from "lucide-react";
import type { ArticleLink } from "@/types/agent-data";
import { UI_TEXT } from "@/lib/i18n";
import { useLocale } from "@/lib/locale-context";

interface ArticleLinkCardProps {
  article?: ArticleLink;
}

/**
 * 关联文章卡片：整块可点击，跳转到哨兵博客原文（可选字段，缺失时不渲染）。
 */
export function ArticleLinkCard({ article }: ArticleLinkCardProps) {
  const { locale } = useLocale();
  const t = UI_TEXT[locale];

  if (!article || !article.url) return null;

  return (
    <a
      href={article.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group block rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] p-4 transition-colors hover:border-[var(--accent)]"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--card-border)] text-[var(--foreground)]">
          <BookOpen size={15} />
        </span>

        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
            {t.scenario.article}
          </div>

          {/* 文章标题为原始标题（不做本地化），直接链接到博客原文 */}
          <div className="mt-1 flex items-start gap-1.5">
            <span className="text-sm font-medium text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-2 group-hover:decoration-[var(--accent)]">
              {article.title}
            </span>
            <ExternalLink size={13} className="mt-0.5 shrink-0 text-[var(--text-muted)]" />
          </div>

          <div className="mt-1 text-xs text-[var(--text-muted)]">{t.scenario.articleHint}</div>

          {(article.date || article.category) && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
              {article.date && (
                <span className="rounded border border-[var(--card-border)] px-1.5 py-0.5 font-mono">
                  {article.date}
                </span>
              )}
              {article.category && (
                <span className="rounded border border-[var(--card-border)] px-1.5 py-0.5 font-mono">
                  {article.category}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </a>
  );
}
