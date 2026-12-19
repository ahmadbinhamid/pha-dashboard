import type { OneTimeDiscountUser } from "@/types/discount";

export const personName = (user: OneTimeDiscountUser | null) =>
  user ? `${user.first_name} ${user.last_name}`.trim() || user.email : "—";
