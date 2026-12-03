import { z } from "zod";

// Shared base: AddressFields.tsx renders these four fields in every form.
export const addressFieldsSchema = z.object({
  address: z.string(),
  suburb: z.string(),
  state: z.string(),
  postcode: z.string(),
});

export type AddressFieldsValues = z.infer<typeof addressFieldsSchema>;

export const EMPTY_ADDRESS: AddressFieldsValues = { address: "", suburb: "", state: "", postcode: "" };

export function isAddressFilled(a: AddressFieldsValues): boolean {
  return !!(a.address.trim() || a.suburb.trim() || a.state.trim() || a.postcode.trim());
}

// All four required, for mandatory sections like checkout shipping.
export const requiredAddressSchema = z.object({
  address: z.string().trim().min(1, "Address is required"),
  suburb: z.string().trim().min(1, "Suburb is required"),
  state: z.string().trim().min(1, "State is required"),
  postcode: z.string().trim().min(1, "Postcode is required"),
});

// All or nothing: any filled field makes the rest required (see customer.ts).
export function validatePartialAddress(a: AddressFieldsValues): Partial<Record<keyof AddressFieldsValues, string>> {
  if (!isAddressFilled(a)) return {};
  const errors: Partial<Record<keyof AddressFieldsValues, string>> = {};
  if (!a.address.trim()) errors.address = "Address is required";
  if (!a.suburb.trim()) errors.suburb = "Suburb is required";
  if (!a.state.trim()) errors.state = "State is required";
  if (!a.postcode.trim()) errors.postcode = "Postcode is required";
  return errors;
}
