import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, Mail, Ticket } from "lucide-react";
import { Can } from "@/components/auth/Can";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { ModalDescription, ModalFooter, ModalHeader, ModalTitle } from "@/components/ui/Modal";
import { PERMISSIONS } from "@/config/permissions";
import { useCopyText } from "@/hooks/useCopyText";
import { useEmailOneTimeDiscount } from "@/hooks/useOneTimeDiscounts";
import { describeOneTimeDiscount } from "@/lib/discounts/oneTimeDiscount";
import { sendDiscountEmailSchema, type SendDiscountEmailValues } from "@/lib/validation/oneTimeDiscount";
import type { OneTimeDiscount } from "@/types/discount";

interface OneTimeDiscountReadyProps {
  discount: OneTimeDiscount;
  onDone: () => void;
}

/** The new code: copy it, or send it to the customer without leaving. */
export function OneTimeDiscountReady({ discount, onDone }: OneTimeDiscountReadyProps) {
  const copy = useCopyText();
  const send = useEmailOneTimeDiscount();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SendDiscountEmailValues>({
    resolver: zodResolver(sendDiscountEmailSchema),
    defaultValues: { email: discount.customer_email ?? "" },
  });
  const onSubmit = ({ email }: SendDiscountEmailValues) => send.mutate({ id: discount._id, email });

  return (
    <>
      <ModalHeader>
        <div className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-ok/10">
          <Ticket className="h-5 w-5 text-ok" />
        </div>
        <ModalTitle>Discount code ready</ModalTitle>
        <ModalDescription>{describeOneTimeDiscount(discount)} It works once.</ModalDescription>
      </ModalHeader>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-bg-2/50 py-2 pr-2 pl-4">
          <span className="truncate font-mono text-lg font-semibold tracking-wider text-fg">{discount.code}</span>
          <Button type="button" variant="secondary" size="sm" onClick={() => void copy(discount.code, "Code copied")}>
            <Copy className="h-4 w-4" />
            Copy
          </Button>
        </div>
        <Can permission={PERMISSIONS.oneTimeDiscounts.send}>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <FormField
              label="Customer email"
              htmlFor="otd-send"
              error={errors.email?.message}
              hint={send.isSuccess ? `Sent to ${send.variables.email}.` : undefined}
            >
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input id="otd-send" type="email" placeholder="customer@example.com" {...register("email")} />
                <Button type="submit" className="shrink-0" disabled={send.isPending}>
                  <Mail className="h-4 w-4" />
                  {send.isPending ? "Sending…" : "Send to customer"}
                </Button>
              </div>
            </FormField>
          </form>
        </Can>
      </div>
      <ModalFooter>
        <Button type="button" variant="secondary" onClick={onDone}>
          Done
        </Button>
      </ModalFooter>
    </>
  );
}
