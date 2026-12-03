import type { Permission } from "@/config/permissions";
import type { HelpArticle } from "@/types/help";

/** Articles the user may read, given useMyAccess().can. */
export function visibleHelpArticles(articles: HelpArticle[], can: (p: Permission) => boolean): HelpArticle[] {
  return articles.filter((a) => !a.permission || can(a.permission));
}

/** Case-insensitive match on title, summary, keywords and step text. */
export function searchHelpArticles(articles: HelpArticle[], query: string): HelpArticle[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return articles;
  return articles.filter((a) => {
    const haystack = [a.title, a.summary, ...(a.keywords ?? []), ...a.steps.map((s) => `${s.title} ${s.body}`)]
      .join(" ")
      .toLowerCase();
    return terms.every((t) => haystack.includes(t));
  });
}
