import { useQueryParams } from "@/hooks/useQueryParams";
import { pickOption, type ParamOptions } from "@/utils/queryParams";

/** One filter kept in the URL; its default value is left out of the link. */
export function useUrlParam<T extends string>(name: string, fallback: T, options?: ParamOptions) {
  const [params, patch] = useQueryParams();
  const value = pickOption(params.get(name), fallback, options);
  const setValue = (next: T) => patch({ [name]: next === fallback ? "" : next });
  return [value, setValue] as const;
}
