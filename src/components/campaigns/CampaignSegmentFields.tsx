import { useQuery } from "@tanstack/react-query";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { MultiSelect } from "@/components/ui/MultiSelect";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { CUSTOMER_TYPE_OPTIONS, PURCHASE_WINDOW_OPTIONS } from "@/config/campaigns";
import { BUSINESSES_QUERY_KEY, getBusinessOptions } from "@/lib/api/businesses";
import { getCategories } from "@/lib/api/categories";
import type { CampaignSegment, CustomerType } from "@/types/campaign";

interface CampaignSegmentFieldsProps {
  segment: CampaignSegment;
  onChange: (segment: CampaignSegment) => void;
  disabled?: boolean;
}

const ANY = "any";
const CATEGORY_OPTIONS_LIMIT = 100;

// Blank input means "no minimum", stored as null rather than 0.
const toNumberOrNull = (raw: string) => (raw.trim() === "" ? null : Math.max(0, Number(raw)));

/** Filters a segment by customer type, trade account and purchase history. */
export function CampaignSegmentFields({ segment, onChange, disabled }: CampaignSegmentFieldsProps) {
  const { data: businessesRes } = useQuery({
    queryKey: [...BUSINESSES_QUERY_KEY, "options"],
    queryFn: getBusinessOptions,
    enabled: segment.customer_type !== "retail",
  });
  const { data: categoriesRes } = useQuery({
    queryKey: ["categories", "all"],
    queryFn: () => getCategories({ limit: CATEGORY_OPTIONS_LIMIT }),
    staleTime: 5 * 60 * 1000,
  });

  const businessOptions = (businessesRes?.data ?? []).map((b) => ({ value: b._id, label: b.name }));
  const categoryOptions = (categoriesRes?.data?.items ?? []).map((c) => ({ value: c._id, label: c.name }));
  const typeOptions = CUSTOMER_TYPE_OPTIONS.map((o) => ({ ...o, disabled }));
  const set = (patch: Partial<CampaignSegment>) => onChange({ ...segment, ...patch });

  // Retail means no trade account, so picked accounts would contradict it.
  const setType = (customer_type: CustomerType) =>
    set({ customer_type, business_ids: customer_type === "retail" ? [] : segment.business_ids });

  return (
    <div className="space-y-4 rounded-xl border border-border p-4">
      <FormField label="Customer type">
        <SegmentedControl options={typeOptions} value={segment.customer_type} onChange={setType} ariaLabel="Customer type" />
      </FormField>

      {segment.customer_type !== "retail" ? (
        <FormField label="Trade accounts" hint="Leave empty to include every trade account.">
          <MultiSelect
            options={businessOptions}
            value={segment.business_ids}
            onChange={(business_ids) => set({ business_ids })}
            placeholder={businessOptions.length ? "Any trade account" : "No trade accounts yet"}
            disabled={disabled}
          />
        </FormField>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Bought from categories" hint="Leave empty for any product.">
          <MultiSelect
            options={categoryOptions}
            value={segment.category_ids}
            onChange={(category_ids) => set({ category_ids })}
            placeholder="Any category"
            disabled={disabled}
          />
        </FormField>
        <FormField label="Last purchase">
          <SingleSelect
            options={PURCHASE_WINDOW_OPTIONS}
            value={segment.purchased_within_days ? String(segment.purchased_within_days) : ANY}
            onChange={(v) => set({ purchased_within_days: v === ANY ? null : Number(v) })}
            disabled={disabled}
          />
        </FormField>
        <FormField label="At least this many orders">
          <Input
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            placeholder="No minimum"
            value={segment.min_orders ?? ""}
            onChange={(e) => {
              const n = toNumberOrNull(e.target.value);
              set({ min_orders: n === null ? null : Math.floor(n) });
            }}
            disabled={disabled}
          />
        </FormField>
        <FormField label="Spent at least ($, inc. GST)">
          <Input
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            placeholder="No minimum"
            value={segment.min_spend ?? ""}
            onChange={(e) => set({ min_spend: toNumberOrNull(e.target.value) })}
            disabled={disabled}
          />
        </FormField>
      </div>
      <p className="text-xs text-fg/55">
        Order filters look at store and counter sales, not eBay. Only customers who are subscribed contacts get the email.
      </p>
    </div>
  );
}
