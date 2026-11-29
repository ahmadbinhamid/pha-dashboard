import { Link } from "react-router-dom";
import { ChevronRight, FileText } from "lucide-react";
import type { HelpArticle } from "@/types/help";

interface HelpArticleCardProps {
  article: HelpArticle;
}

/** One article row in the Help Centre index or search results. */
export function HelpArticleCard({ article }: HelpArticleCardProps) {
  return (
    <Link
      to={`/help/${article.slug}`}
      className="group flex items-start gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-accent/50 hover:bg-accent/5"
    >
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
        <FileText className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-fg">{article.title}</span>
        <span className="mt-0.5 line-clamp-2 block text-xs text-fg/55">{article.summary}</span>
      </span>
      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-fg/30 transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
    </Link>
  );
}
