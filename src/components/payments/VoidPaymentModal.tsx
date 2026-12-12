import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Ban } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { FormField } from "@/components/ui/FormField";
import { InlineNotice } from "@/components/ui/InlineNotice";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalTitle,
  ModalDescription,
} from "@/components/ui/Modal";
import { useToast } from "@/context";
import { ORDERS_QUERY_KEY, orderQueryKey, voidOrderPayment } from "@/lib/api/orders";
import { PAYMENTS_QUERY_KEY, paymentQueryKey } from "@/lib/api/payments";
import { PAYMENT_VOID_REASON_MAX } from "@/config/paymentMethods";
import { formatCurrencyFromCents } from "@/utils/format";
import { voidPaymentFormSchema, type VoidPaymentFormValues } from "@/lib/validation/voidPayment";

interface VoidPaymentModalProps {
  orderId: string;
  paymentId: string;
  amountCents: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const EMPTY_FORM: VoidPaymentFormValues = { reason: "" };

// Undoes a manual payment recorded by mistake; the record stays for audit.
export function VoidPaymentModal({ orderId, paymentId, amountCents, open, onOpenChange }: VoidPaymentModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<VoidPaymentFormValues>({
    resolver: zodResolver(voidPaymentFormSchema),
    defaultValues: EMPTY_FORM,
  });

  useEffect(() => {
    if (!open) reset(EMPTY_FORM);
  }, [open, reset]);

  const mutation = useMutation({
    mutationFn: (values: VoidPaymentFormValues) => voidOrderPayment(orderId, paymentId, values),
    onSuccess: () => {
      toast({ title: "Payment voided", tone: "success" });
      void queryClient.invalidateQueries({ queryKey: paymentQueryKey(paymentId) });
      void queryClient.invalidateQueries({ queryKey: orderQueryKey(orderId) });
      void queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: PAYMENTS_QUERY_KEY });
      onOpenChange(false);
    },
    onError: (err: Error) => {
      toast({ title: "Couldn't void payment", description: err.message, tone: "danger" });
    },
  });

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent>
        <form onSubmit={handleSubmit((values) => mutation.mutate(values))}>
          <ModalHeader>
            <ModalTitle>Void Payment</ModalTitle>
            <ModalDescription>
              Removes this {formatCurrencyFromCents(amountCents)} payment from the order's total paid. Use it
              only when the payment was recorded by mistake.
            </ModalDescription>
          </ModalHeader>

          <div className="space-y-4">
            <InlineNotice variant="warn">
              The order goes back to unpaid or part paid. This can't be undone; record the payment again if
              needed.
            </InlineNotice>
            <FormField label="Reason" required error={errors.reason?.message}>
              <Textarea
                size="sm"
                maxLength={PAYMENT_VOID_REASON_MAX}
                placeholder="e.g. Marked paid on the wrong order"
                autoFocus
                {...register("reason")}
              />
            </FormField>
          </div>

          <ModalFooter>
            <Button
              type="button"
              variant="secondary"
              size="md"
              className="flex-1"
              disabled={mutation.isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="danger" size="md" className="flex-1 gap-2" disabled={mutation.isPending}>
              <Ban className="h-4 w-4" />
              {mutation.isPending ? "Voiding…" : "Void Payment"}
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
