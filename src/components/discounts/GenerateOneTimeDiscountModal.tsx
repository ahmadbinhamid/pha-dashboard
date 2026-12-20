import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Ticket } from "lucide-react";
import { Can } from "@/components/auth/Can";
import { Button } from "@/components/ui/Button";
import { CopyField } from "@/components/ui/CopyField";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@/components/ui/Modal";
import { PERMISSIONS } from "@/config/permissions";
import { useGenerateOneTimeDiscount } from "@/hooks/useOneTimeDiscounts";
import { formatCurrency } from "@/utils/format";
import {
  generateOneTimeDiscountSchema,
  type GenerateOneTimeDiscountValues,
} from "@/lib/validation/oneTimeDiscount";
import type { OneTimeDiscount } from "@/types/discount";

interface GenerateOneTimeDiscountModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSendEmail: (discount: OneTimeDiscount) => void;
}

const EMPTY: GenerateOneTimeDiscountValues = { minimum_spend: "", percent_off: "", customer_email: "" };

/** Two steps: the form, then the new code with Copy and Send Email. */
export function GenerateOneTimeDiscountModal({ open, onOpenChange, onSendEmail }: GenerateOneTimeDiscountModalProps) {
  const generate = useGenerateOneTimeDiscount();
  const [created, setCreated] = useState<OneTimeDiscount | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GenerateOneTimeDiscountValues>({ resolver: zodResolver(generateOneTimeDiscountSchema), defaultValues: EMPTY });

  const close = () => {
    reset(EMPTY);
    setCreated(null);
    onOpenChange(false);
  };

  const onSubmit = (values: GenerateOneTimeDiscountValues) =>
    generate.mutate(
      {
        minimum_spend: Number(values.minimum_spend),
        percent_off: Number(values.percent_off),
        ...(values.customer_email && { customer_email: values.customer_email }),
      },
      { onSuccess: (res) => setCreated(res.data) },
    );

  return (
    <Modal open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <ModalContent>
        {created ? (
          <>
            <ModalHeader>
              <div className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-ok/10">
                <Ticket className="h-5 w-5 text-ok" />
              </div>
              <ModalTitle>Discount code ready</ModalTitle>
              <ModalDescription>
                {created.percent_off}% off orders of {formatCurrency(created.minimum_spend)} or more. It works once.
              </ModalDescription>
            </ModalHeader>
            <CopyField value={created.code} />
            <ModalFooter>
              <Button type="button" variant="secondary" onClick={close}>
                Done
              </Button>
              <Can permission={PERMISSIONS.oneTimeDiscounts.send}>
                <Button
                  type="button"
                  className="gap-2"
                  onClick={() => {
                    const discount = created;
                    close();
                    onSendEmail(discount);
                  }}
                >
                  <Mail className="h-4 w-4" />
                  Send Email
                </Button>
              </Can>
            </ModalFooter>
          </>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)}>
            <ModalHeader>
              <ModalTitle>Generate one-time discount</ModalTitle>
              <ModalDescription>
                A unique code for one customer. It can be used on one paid order only.
              </ModalDescription>
            </ModalHeader>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Minimum spend ($)" htmlFor="otd-min" required error={errors.minimum_spend?.message}>
                <Input id="otd-min" inputMode="decimal" placeholder="1000" autoFocus {...register("minimum_spend")} />
              </FormField>
              <FormField label="Percentage off (%)" htmlFor="otd-pct" required error={errors.percent_off?.message}>
                <Input id="otd-pct" inputMode="decimal" placeholder="10" {...register("percent_off")} />
              </FormField>
              <FormField
                label="Customer email"
                htmlFor="otd-email"
                hint="Optional, for your records. You can email the code next."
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
                {generate.isPending ? "Generating…" : "Generate Code"}
              </Button>
            </ModalFooter>
          </form>
        )}
      </ModalContent>
    </Modal>
  );
}
