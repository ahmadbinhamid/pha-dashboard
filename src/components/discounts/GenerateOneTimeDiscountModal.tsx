import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Modal, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from "@/components/ui/Modal";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { OneTimeDiscountReady } from "@/components/discounts/OneTimeDiscountReady";
import { ONE_TIME_DISCOUNT_TYPE_OPTIONS } from "@/config/discounts";
import { useGenerateOneTimeDiscount } from "@/hooks/useOneTimeDiscounts";
import { generateOneTimeDiscountSchema, type GenerateOneTimeDiscountValues } from "@/lib/validation/oneTimeDiscount";
import type { OneTimeDiscount } from "@/types/discount";

interface GenerateOneTimeDiscountModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const EMPTY: GenerateOneTimeDiscountValues = { minimum_spend: "", discount_type: "fixed", value: "", customer_email: "" };

/** Two steps: the form, then the new code to copy or send. */
export function GenerateOneTimeDiscountModal({ open, onOpenChange }: GenerateOneTimeDiscountModalProps) {
  const generate = useGenerateOneTimeDiscount();
  const [created, setCreated] = useState<OneTimeDiscount | null>(null);
  const {
    register,
    control,
    watch,
    clearErrors,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GenerateOneTimeDiscountValues>({ resolver: zodResolver(generateOneTimeDiscountSchema), defaultValues: EMPTY });
  const fixed = watch("discount_type") === "fixed";

  const close = () => {
    reset(EMPTY);
    setCreated(null);
    onOpenChange(false);
  };

  const onSubmit = ({ minimum_spend, discount_type, value, customer_email }: GenerateOneTimeDiscountValues) =>
    generate.mutate(
      {
        discount_type,
        ...(discount_type === "fixed" ? { amount_off: Number(value) } : { percent_off: Number(value) }),
        ...(minimum_spend && { minimum_spend: Number(minimum_spend) }),
        ...(customer_email && { customer_email }),
      },
      { onSuccess: (res) => setCreated(res.data) },
    );

  return (
    <Modal open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <ModalContent>
        {created ? (
          <OneTimeDiscountReady discount={created} onDone={close} />
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <ModalHeader>
              <ModalTitle>Create one-time discount</ModalTitle>
              <ModalDescription>A unique code for one customer. It can be used on one paid order only.</ModalDescription>
            </ModalHeader>
            <div className="grid items-start gap-4 sm:grid-cols-2">
              <FormField
                label="Minimum spend ($)"
                htmlFor="otd-min"
                hint="Optional. Leave empty for no minimum."
                error={errors.minimum_spend?.message}
                className="sm:col-span-2"
              >
                <Input id="otd-min" inputMode="decimal" placeholder="No minimum" autoFocus {...register("minimum_spend")} />
              </FormField>
              <FormField label="Discount type">
                <Controller
                  control={control}
                  name="discount_type"
                  render={({ field }) => (
                    <SegmentedControl
                      options={ONE_TIME_DISCOUNT_TYPE_OPTIONS}
                      value={field.value}
                      onChange={(next) => {
                        field.onChange(next);
                        clearErrors("value");
                      }}
                      ariaLabel="Discount type"
                      fullWidth
                    />
                  )}
                />
              </FormField>
              <FormField
                label={fixed ? "Amount off ($)" : "Percentage off (%)"}
                htmlFor="otd-value"
                required
                hint={fixed ? "The order must be at least this much." : undefined}
                error={errors.value?.message}
              >
                <Input id="otd-value" inputMode="decimal" placeholder={fixed ? "20" : "10"} {...register("value")} />
              </FormField>
              <FormField
                label="Customer email"
                htmlFor="otd-email"
                hint="Optional. You can also add it when you send the code."
                error={errors.customer_email?.message}
                className="sm:col-span-2"
              >
                <Input id="otd-email" type="email" placeholder="customer@example.com" {...register("customer_email")} />
              </FormField>
            </div>
            <ModalFooter>
              <Button type="button" variant="secondary" disabled={generate.isPending} onClick={close}>
                Cancel
              </Button>
              <Button type="submit" disabled={generate.isPending}>
                {generate.isPending ? "Creating…" : "Create discount"}
              </Button>
            </ModalFooter>
          </form>
        )}
      </ModalContent>
    </Modal>
  );
}
