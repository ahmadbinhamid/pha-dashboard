import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/Button";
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
import { useEmailOneTimeDiscount } from "@/hooks/useOneTimeDiscounts";
import { sendDiscountEmailSchema, type SendDiscountEmailValues } from "@/lib/validation/oneTimeDiscount";
import type { OneTimeDiscount } from "@/types/discount";

interface SendDiscountEmailModalProps {
  discount: OneTimeDiscount | null;
  onOpenChange: (open: boolean) => void;
}

export function SendDiscountEmailModal({ discount, onOpenChange }: SendDiscountEmailModalProps) {
  const send = useEmailOneTimeDiscount();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SendDiscountEmailValues>({ resolver: zodResolver(sendDiscountEmailSchema), defaultValues: { email: "" } });

  useEffect(() => {
    if (discount) reset({ email: discount.customer_email ?? "" });
  }, [discount, reset]);

  const onSubmit = ({ email }: SendDiscountEmailValues) => {
    if (!discount) return;
    send.mutate({ id: discount._id, email }, { onSuccess: () => onOpenChange(false) });
  };

  return (
    <Modal open={Boolean(discount)} onOpenChange={onOpenChange}>
      <ModalContent>
        <form onSubmit={handleSubmit(onSubmit)}>
          <ModalHeader>
            <ModalTitle>Email discount code</ModalTitle>
            <ModalDescription>
              Sends {discount?.code} to the customer with your store's name and branding.
            </ModalDescription>
          </ModalHeader>
          <FormField label="Enter Customer Email Address" htmlFor="discount-email" required error={errors.email?.message}>
            <Input id="discount-email" type="email" autoFocus placeholder="customer@example.com" {...register("email")} />
          </FormField>
          <ModalFooter>
            <Button type="button" variant="secondary" disabled={send.isPending} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="gap-2" disabled={send.isPending}>
              <Mail className="h-4 w-4" />
              {send.isPending ? "Sending…" : "Send Email"}
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
