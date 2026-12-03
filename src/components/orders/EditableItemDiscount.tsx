import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Check, X } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useOrderEdit } from "@/hooks/useOrderEdit";
import { formatCurrencyFromCents } from "@/utils/format";
import { updateOrderItemDiscount } from "@/lib/api/orders";
import type { EditableLineProps } from "@/components/orders/EditableUnitPrice";
import { editableDiscountFormSchema, type EditableDiscountFormValues } from "@/lib/validation/editableOrderItem";

/** Line discount that turns into an inline edit form. */
export function EditableItemDiscount({ orderId, version, itemIndex, item }: EditableLineProps) {
  const [editing, setEditing] = useState(false);

  const { register, handleSubmit, reset } = useForm<EditableDiscountFormValues>({
    resolver: zodResolver(editableDiscountFormSchema),
    defaultValues: { amount: String(item.discount_amount / 100) },
  });

  const mutation = useOrderEdit(
    orderId,
    (discountAmount: number) => updateOrderItemDiscount(orderId, itemIndex, discountAmount, version),
    { successTitle: "Discount updated", errorTitle: "Couldn't update discount", onSuccess: () => setEditing(false) },
  );

  const onSubmit = (values: EditableDiscountFormValues) => mutation.mutate(Number(values.amount));

  if (editing) {
    return (
      <form className="flex items-center justify-end gap-0.5" onSubmit={handleSubmit(onSubmit)}>
        <Input
          autoFocus
          type="number"
          step="0.01"
          min="0"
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
          aria-label="Save discount"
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
      className="group/discount inline-flex items-center text-fg/60 hover:text-accent"
      onClick={() => {
        reset({ amount: String(item.discount_amount / 100) });
        setEditing(true);
      }}
    >
      {/* Absolute so it reserves no space and stays at the column's right edge. */}
      <span className="relative">
        {item.discount_amount > 0 ? `-${formatCurrencyFromCents(item.discount_amount)}` : formatCurrencyFromCents(0)}
        <Pencil className="absolute left-full top-1/2 ml-1.5 h-3 w-3 -translate-y-1/2 opacity-0 transition-opacity group-hover/discount:opacity-100" />
      </span>
    </button>
  );
}
