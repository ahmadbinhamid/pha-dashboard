import { useEffect, useState } from "react";
import { DEFAULT_PAGE_SIZE, PER_PAGE_OPTIONS, SEARCH_DEBOUNCE_MS } from "@/config/pagination";
import { useQueryParams } from "@/hooks/useQueryParams";
import { pickOption, type ParamOptions } from "@/utils/queryParams";

interface ListQueryConfig<F> {
  // Keeps two lists on one page apart, e.g. "code_" for code_search.
  prefix?: string;
  // Allowed values per filter; anything else in the URL uses the default.
  options?: { [K in keyof F]?: ParamOptions };
}

const NO_FILTERS = {};

/** A list's search, filters, page and page size, all kept in the URL. */
export function useListQuery<F extends { [K in keyof F]: string }>(
  defaults: F = NO_FILTERS as F,
  { prefix = "", options = {} }: ListQueryConfig<F> = {},
) {
  const [params, patch] = useQueryParams();
  const read = (key: string) => params.get(prefix + key);
  const keys = Object.keys(defaults) as (keyof F & string)[];

  const search = read("search") ?? "";
  const page = Math.max(1, Math.trunc(Number(read("page"))) || 1);
  const limit = PER_PAGE_OPTIONS.find((size) => size === Number(read("limit"))) ?? DEFAULT_PAGE_SIZE;
  const filters = Object.fromEntries(keys.map((k) => [k, pickOption(read(k), defaults[k], options[k])])) as unknown as F;
  const filterCount = keys.filter((k) => filters[k] !== defaults[k]).length;

  // The box updates at once; the URL, and so the request, after a pause.
  const [input, setInput] = useState(search);
  const [seenSearch, setSeenSearch] = useState(search);
  if (search !== seenSearch) {
    // Changed from outside, e.g. the back button: the box follows the URL.
    setSeenSearch(search);
    setInput(search);
  }
  useEffect(() => {
    if (input === search) return;
    const timer = setTimeout(() => patch({ [`${prefix}search`]: input, [`${prefix}page`]: "" }), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [input, search, prefix, patch]);

  const setFilters = (changes: Partial<F>) => {
    const next: Record<string, string> = { [`${prefix}page`]: "" };
    for (const key of keys) {
      const value = changes[key];
      if (value !== undefined) next[prefix + key] = value === defaults[key] ? "" : value;
    }
    patch(next);
  };
  const setPage = (next: number) => patch({ [`${prefix}page`]: next > 1 ? String(next) : "" });
  const setLimit = (next: number) =>
    patch({ [`${prefix}limit`]: next === DEFAULT_PAGE_SIZE ? "" : String(next), [`${prefix}page`]: "" });

  return {
    input,
    setInput,
    filters,
    filterCount,
    setFilters,
    clearFilters: () => setFilters(defaults),
    page,
    setPage,
    limit,
    setLimit,
    search: search.trim(),
  };
}
