import type { SegmentedOption } from "@/components/ui/SegmentedControl";
import type { MappingFilter } from "@/types/categoryMapping";

export const MAPPING_FILTER_OPTIONS: SegmentedOption<MappingFilter>[] = [
  { value: "all", label: "All" },
  { value: "todo", label: "Needs mapping" },
];
