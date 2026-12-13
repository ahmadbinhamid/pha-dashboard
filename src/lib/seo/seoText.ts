/** "%s | Store" with the page title filled in, as the storefront renders it. */
export function applyTitleTemplate(template: string | undefined, title: string) {
  if (!template || !template.includes("%s")) return title;
  return template.replace("%s", title);
}

export function stripHtml(html: string) {
  return html
    .replace(/<\/?(p|div|h[1-6]|li|br)\b[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Text Google would likely show, cut where it truncates. */
export function truncate(text: string, max: number) {
  return text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

/** Same rules as the server's slug helper, for a live URL preview. */
export function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

const TOKEN = /\{(\w+)(?::([^}]*))?\}/g;

/** Mirrors the storefront: "{brand: by }" adds text only when set. */
export function fillTemplate(pattern: string, tokens: Record<string, string | number | null | undefined>) {
  return pattern
    .replace(TOKEN, (_, key: string, prefix = "") => {
      const value = tokens[key];
      return value === null || value === undefined || value === "" ? "" : `${prefix}${value}`;
    })
    .replace(/\s+/g, " ")
    .replace(/\s+([.,:;!?])/g, "$1")
    .replace(/([.,:;])(?:\s*[.,:;])+/g, "$1")
    .replace(/^[\s.,:;|–-]+|[\s,:;|–-]+$/g, "");
}

const yearRange = (from: number | null, to: number | null) => (from ? (to && to !== from ? `${from}–${to}` : `${from}`) : "");

/** "Toyota Hilux GUN126 2015–2020", as the storefront labels fitment. */
export function vehicleLabel(v: { make: string | null; model: string | null; model_code: string | null; year_from: number | null; year_to: number | null } | null | undefined) {
  return [v?.make, v?.model, v?.model_code, yearRange(v?.year_from ?? null, v?.year_to ?? null)].filter(Boolean).join(" ");
}
