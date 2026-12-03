import { apiClient } from "./client";
import type { BeResponse } from "./base";
import type { StoreLocation } from "@/types/locations";

// Unpaginated: a tenant has a handful of warehouses, not a growing list.
export const getLocations = async () => {
  const { data } = await apiClient.get<BeResponse<StoreLocation[]>>("/location");
  return data;
};
