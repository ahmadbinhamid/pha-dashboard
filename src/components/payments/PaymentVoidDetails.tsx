import { formatDateTime } from "@/utils/format";
import { fullName } from "@/utils/user";
import type { PaymentDetail } from "@/types/payment";

interface PaymentVoidDetailsProps {
  payment: Pick<PaymentDetail, "voided_at" | "voided_by" | "void_reason">;
}

// Audit rows for a voided payment: when, by whom and why.
export function PaymentVoidDetails({ payment }: PaymentVoidDetailsProps) {
  const by = payment.voided_by ? fullName(payment.voided_by) : "";

  return (
    <>
      <div className="flex justify-between">
        <span>Voided</span>
        <span className="text-fg">
          {payment.voided_at ? formatDateTime(payment.voided_at) : "—"}
          {by && ` by ${by}`}
        </span>
      </div>
      {payment.void_reason && (
        <div className="flex justify-between gap-4">
          <span>Void Reason</span>
          <span className="text-right text-fg">{payment.void_reason}</span>
        </div>
      )}
    </>
  );
}
