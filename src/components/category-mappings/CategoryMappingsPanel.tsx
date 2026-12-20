import { useMemo, useState, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderTree } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { CategoryMappingRow } from "@/components/category-mappings/CategoryMappingRow";
import { CategoryMappingsToolbar } from "@/components/category-mappings/CategoryMappingsToolbar";
import { IntegrationFormActions } from "@/components/settings/integrations/IntegrationFormActions";
import { MAPPING_FILTER_OPTIONS } from "@/config/categoryMappings";
import { useToast } from "@/context";
import { useDraft } from "@/hooks/useDraft";
import { useUrlParam } from "@/hooks/useUrlParam";
import { getCategoryMappingOverview, saveCategoryMappings } from "@/lib/api/categoryMappings";
import {
  applyGoogleSuggestions,
  diffMappingDraft,
  pendingSuggestionCount,
  requiredPlatformKeys,
  rowProgress,
  toMappingDraft,
} from "@/lib/categoryMappings/mappingDraft";
import type { MappingFilter } from "@/types/categoryMapping";

/** Each product category's default channel category, saved together. */
export function CategoryMappingsPanel() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["category-mappings"], queryFn: getCategoryMappingOverview });
  const overview = data?.data;
  const { draft, setDraft, dirty, reset } = useDraft(overview, toMappingDraft);
  const [filter, setFilter] = useUrlParam<MappingFilter>("filter", "all", MAPPING_FILTER_OPTIONS);
  // Bumped on discard/save so eBay search boxes drop typed text.
  const [version, setVersion] = useState(0);

  const saved = useMemo(() => (overview ? toMappingDraft(overview) : {}), [overview]);
  const required = useMemo(() => (overview ? requiredPlatformKeys(overview) : []), [overview]);

  const mutation = useMutation({
    mutationFn: () => saveCategoryMappings(diffMappingDraft(saved, draft ?? {})),
    onSuccess: () => {
      toast({ title: "Category mappings saved", tone: "success" });
      setVersion((v) => v + 1);
      void queryClient.invalidateQueries({ queryKey: ["category-mappings"] });
      void queryClient.invalidateQueries({ queryKey: ["product-mapped-categories"] });
    },
    onError: (err: Error) => toast({ title: "Couldn't save mappings", description: err.message, tone: "danger" }),
  });

  if (isLoading || !overview || !draft) return <SkeletonCard />;

  const names = new Map(overview.categories.map((c) => [c._id, c.name]));
  const mappedCount = overview.categories.filter((c) => rowProgress(saved[c._id], required) === "mapped").length;
  // Filter on saved state, so a row doesn't vanish mid-edit.
  const rows = overview.categories.filter((c) => filter === "all" || rowProgress(saved[c._id], required) !== "mapped");
  const columns = { "--mapping-cols": `minmax(9rem, 13rem) repeat(${overview.platforms.length}, minmax(0, 1fr))` } as CSSProperties;

  const setCell = (categoryId: string, platform: string, id: string, name: string | null) =>
    setDraft((prev) => prev && { ...prev, [categoryId]: { ...prev[categoryId], [platform]: { id, name } } });

  return (
    <Card>
      <IntegrationFormActions
        dirty={dirty}
        saving={mutation.isPending}
        onSave={() => mutation.mutate()}
        onDiscard={() => {
          reset();
          setVersion((v) => v + 1);
        }}
      />
      <CardHeader
        title="Default channel categories"
        description="New listings use these. A category set on a listing still wins, and Meta follows Google unless you pick one."
      />
      {overview.categories.length === 0 ? (
        <EmptyState icon={FolderTree} title="No product categories yet" description="Create categories under Catalogue first." />
      ) : (
        <CardContent className="space-y-4">
          <CategoryMappingsToolbar
            mapped={mappedCount}
            total={overview.categories.length}
            filter={filter}
            onFilterChange={setFilter}
            suggestionCount={pendingSuggestionCount(draft, overview.categories)}
            onApplySuggestions={() => setDraft((prev) => prev && applyGoogleSuggestions(prev, overview.categories))}
          />
          <div style={columns}>
            <div className="hidden gap-4 border-b border-border pb-2 text-2xs font-semibold tracking-wide text-fg/50 uppercase lg:grid lg:grid-cols-(--mapping-cols)">
              <span>Your category</span>
              {overview.platforms.map((p) => (
                <span key={p.key}>{p.name}</span>
              ))}
            </div>
            {rows.length === 0 ? (
              <p className="py-8 text-center text-sm text-fg/55">Every category is mapped.</p>
            ) : (
              <div className="divide-y divide-border/60">
                {rows.map((category) => (
                  <CategoryMappingRow
                    key={`${category._id}:${version}`}
                    category={category}
                    parentName={category.parent ? names.get(category.parent) : undefined}
                    platforms={overview.platforms}
                    row={draft[category._id]}
                    savedRow={saved[category._id]}
                    progress={rowProgress(draft[category._id], required)}
                    googleCategories={overview.google_categories}
                    onChange={(platform, id, name) => setCell(category._id, platform, id, name)}
                  />
                ))}
              </div>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}
