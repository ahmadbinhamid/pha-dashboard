// Mirrors server Location model: warehouses/pickup hubs stock is counted at.
export interface StoreLocation {
  _id: string;
  name: string;
  address: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}
