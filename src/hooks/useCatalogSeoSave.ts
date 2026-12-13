import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/context";
import { SEO_QUERY_KEY, updateCategorySeo, updateProductSeo } from "@/lib/api/seo";
import type { CatalogSeoKind, CatalogSeoPayload } from "@/types/seo";

interface SaveInput {
  kind: CatalogSeoKind;
  id: string;
  payload: CatalogSeoPayload;
}

/** Saves one product's or category's SEO (and URL), refreshing every view. */
export function useCatalogSeoSave(onSaved?: (slug: string) => void) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ kind, id, payload }: SaveInput) =>
      (kind === "products" ? await updateProductSeo(id, payload) : await updateCategorySeo(id, payload)).data,
    onSuccess: (saved, { kind }) => {
      void queryClient.invalidateQueries({ queryKey: SEO_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: kind === "products" ? ["product"] : ["categories"] });
      toast({ title: "SEO saved", tone: "success" });
      onSaved?.(saved.slug);
    },
    onError: (err: Error) => toast({ title: "Couldn't save", description: err.message, tone: "danger" }),
  });
}
