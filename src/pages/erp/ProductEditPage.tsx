import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ProductForm } from "@/components/products/ProductForm";
import { getProduct } from "@/lib/api/products";
import { getCategories } from "@/lib/api/categories";
import { ProductEditSkeleton } from "@/components/products/ProductEditSkeleton";

// Loads the product first, so form defaults are real data on first render.
export default function ProductEditPage() {
  const { slug } = useParams<{ slug: string }>();

  const { data: productData, isLoading } = useQuery({
    queryKey: ["product", slug],
    queryFn: () => getProduct(slug!),
    enabled: !!slug,
  });
  const product = productData?.data;

  const { data: categoriesRes } = useQuery({
    queryKey: ["categories", "all"],
    queryFn: () => getCategories({ limit: 100 }),
    staleTime: 5 * 60 * 1000,
  });
  const categoryOptions = (categoriesRes?.data?.items ?? []).map((c) => ({
    value: c._id,
    label: c.name,
  }));

  if (isLoading || !product || !slug) {
    return <ProductEditSkeleton />;
  }

  return <ProductForm key={product._id} mode="edit" product={product} slug={slug} categoryOptions={categoryOptions} />;
}
