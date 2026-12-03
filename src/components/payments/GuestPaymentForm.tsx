import { useState } from "react";
import { PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { Button } from "@/components/ui/Button";
import { isCancelledIntentError } from "@/lib/payments/stripeErrors";
import { ORDER_CHANGED_DURING_PAYMENT_MESSAGE } from "@/config/orderEdit";

export function GuestPaymentForm({ onOrderChanged }: { onOrderChanged: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [succeeded, setSucceeded] = useState(false);
  const [stale, setStale] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    setErrorMessage(null);

    // Afterpay/Zip leave the site to approve; Stripe returns them to this page.
    const { error } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: { return_url: window.location.href },
    });

    setSubmitting(false);
    if (error && isCancelledIntentError(error)) {
      setStale(true);
    } else if (error) {
      setErrorMessage(error.message || "Payment failed — please try again.");
    } else {
      setSucceeded(true);
    }
  };

  if (succeeded) {
    return <p className="text-sm text-ok">Payment received — thank you.</p>;
  }

  if (stale) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-xs font-medium text-warn">{ORDER_CHANGED_DURING_PAYMENT_MESSAGE}</p>
        <Button onClick={onOrderChanged}>Show updated amount</Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />
      {errorMessage && <p className="text-xs font-medium text-danger">{errorMessage}</p>}
      <Button type="submit" disabled={!stripe || submitting} className="w-full">
        {submitting ? "Processing…" : "Pay"}
      </Button>
    </form>
  );
}
