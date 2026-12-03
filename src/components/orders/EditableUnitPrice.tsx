import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Check, X } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useOrderEdit } from "@/hooks/useOrderEdit";
import { formatCurrencyFromCents, getExclusiveUnitPrice } from "@/utils/format";
import { updateOrderItemPrice } from "@/lib/api/orders";
import type { OrderItem } from "@/types/orders";
import { editableUnitPriceFormSchema, type EditableUnitPriceFormValues } from "@/lib/validation/editableOrderItem";

export interface EditableLineProps {
  orderId: string;
  version: number;
  itemIndex: number;
  item: OrderItem;
}

/** Line unit price (shown ex GST) that turns into an inline edit form. */
export function EditableUnitPrice({ orderId, version, itemIndex, item }: EditableLineProps) {
  const [editing, setEditing] = useState(false);

  const { register, handleSubmit, reset } = useForm<EditableUnitPriceFormValues>({
    resolver: zodResolver(editableUnitPriceFormSchema),
    defaultValues: { amount: String(item.unit_price / 100) },
  });

  const mutation = useOrderEdit(
    orderId,
    (unitPrice: number) => updateOrderItemPrice(orderId, itemIndex, unitPrice, version),
    { successTitle: "Price updated", errorTitle: "Couldn't update price", onSuccess: () => setEditing(false) },
  );

  const onSubmit = (values: EditableUnitPriceFormValues) => mutation.mutate(Number(values.amount));

  if (editing) {
    return (
      <form className="flex items-center justify-end gap-0.5" onSubmit={handleSubmit(onSubmit)}>
        <Input
          autoFocus
          type="number"
          step="0.01"
          min="0.01"
          size="sm"
          className="w-24 text-right"
          disabled={mutation.isPending}
          {...register("amount")}
        />
        <Button
          type="submit"
          size="icon"
          variant="ghost"
          className="h-7 w-7"
          disabled={mutation.isPending}
          aria-label="Save price"
        >
          <Check className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-7 w-7"
          disabled={mutation.isPending}
          onClick={() => setEditing(false)}
          aria-label="Cancel"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </form>
    );
  }

  return (
    <button
      type="button"
      className="group/price inline-flex items-center text-fg hover:text-accent"
      onClick={() => {
        reset({ amount: String(item.unit_price / 100) });
        setEditing(true);
      }}
    >
      {/* Absolute so it reserves no space and stays at the column's right edge. */}
      <span className="relative">
        {formatCurrencyFromCents(getExclusiveUnitPrice(item.unit_price))}
        <Pencil className="absolute left-full top-1/2 ml-1.5 h-3 w-3 -translate-y-1/2 opacity-0 transition-opacity group-hover/price:opacity-100" />
      </span>
    </button>
  );
}
