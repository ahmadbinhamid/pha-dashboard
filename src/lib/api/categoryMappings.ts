import { apiClient } from "./client";
import type { BeResponse } from "./base";
import type { CategoryMapping, CategoryMappingChange, CategoryMappingOverview, ProductMappedCategories } from "@/types/categoryMapping";

export const getCategoryMappingOverview = async () => {
  const { data } = await apiClient.get<BeResponse<CategoryMappingOverview>>("/category-mappings");
  return data;
};

export const saveCategoryMappings = async (changes: CategoryMappingChange[]) => {
  const { data } = await apiClient.put<BeResponse<CategoryMapping[]>>("/category-mappings", { changes });
  return data;
};

// A product's mapped category per platform.
export const getProductMappedCategories = async (productId: string) => {
  const { data } = await apiClient.get<BeResponse<ProductMappedCategories>>(`/category-mappings/products/${productId}`);
  return data;
};
