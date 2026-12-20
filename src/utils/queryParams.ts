export type ParamOptions = readonly { value: string }[];

/** The raw param, or the fallback when it is missing or not an option. */
export function pickOption<T extends string>(raw: string | null, fallback: T, options?: ParamOptions): T {
  if (!raw || (options && !options.some((o) => o.value === raw))) return fallback;
  return raw as T;
}
