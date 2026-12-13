import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { Combobox } from "@/components/ui/Combobox";
import { getCustomers } from "@/lib/api/customers";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";
import type { Customer } from "@/types/customer";

interface CustomerSearchComboboxProps {
  value: Customer | null;
  onSelect: (customer: Customer) => void;
  onCreateNew: (searchText: string) => void;
  className?: string;
}

// Reps sharing a business inbox only differ by name, so the business is shown.
function customerLabel(customer: Customer) {
  return [customer.name, customer.business?.name].filter(Boolean).join(" · ");
}

/** Customer picker that searches the API, so paged-out customers match. */
export function CustomerSearchCombobox({ value, onSelect, onCreateNew, className }: CustomerSearchComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const { data, isFetching } = useQuery({
    queryKey: ["customers-search", debouncedQuery],
    queryFn: () => getCustomers({ search: debouncedQuery, limit: DEFAULT_PAGE_SIZE }),
    enabled: open,
  });
  const results = data?.data?.items ?? [];

  return (
    <Combobox
      options={results.map((c) => ({
        value: c._id,
        label: customerLabel(c),
        description: c.email || c.phone || "No contact info",
      }))}
      value={value?._id ?? ""}
      valueLabel={value ? [customerLabel(value), value.email].filter(Boolean).join(" · ") : undefined}
      onChange={(id) => {
        const customer = results.find((c) => c._id === id);
        if (customer) onSelect(customer);
      }}
      onSearch={setQuery}
      onOpenChange={setOpen}
      loading={isFetching || query.trim() !== debouncedQuery}
      heading={debouncedQuery ? undefined : "Recent customers"}
      emptyText={debouncedQuery ? `No customers found for "${debouncedQuery}"` : "No customers yet"}
      emptyAction={{ label: "Create new customer", icon: <UserPlus className="h-3.5 w-3.5" />, onSelect: onCreateNew }}
      placeholder="Search for a customer…"
      searchPlaceholder="Search name, business, email, phone…"
      className={className}
    />
  );
}
