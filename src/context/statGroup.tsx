import { createContext, useContext } from "react";

// True inside MetricGrid: stat tiles render as cells of one panel on phones.
const StatGroupContext = createContext(false);

export const StatGroupProvider = StatGroupContext.Provider;

export function useInStatGroup(): boolean {
  return useContext(StatGroupContext);
}
