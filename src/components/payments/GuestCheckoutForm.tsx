import { useMemo } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import { GuestPaymentForm } from "@/components/payments/GuestPaymentForm";

// Per-tenant publishable key; cached so re-renders don't re-init Stripe.js.
const stripeInstances = new Map<string, ReturnType<typeof loadStripe>>();
function getStripeForKey(publishableKey: string) {
  if (!stripeInstances.has(publishableKey)) {
    stripeInstances.set(publishableKey, loadStripe(publishableKey));
  }
  return stripeInstances.get(publishableKey)!;
}

interface GuestCheckoutFormProps {
  clientSecret: string;
  publishableKey: string;
  // Refetches the order; the intent here no longer matches its total.
  onOrderChanged: () => void;
}

export function GuestCheckoutForm({ clientSecret, publishableKey, onOrderChanged }: GuestCheckoutFormProps) {
  const options = useMemo(() => ({ clientSecret }), [clientSecret]);
  const stripePromise = useMemo(() => getStripeForKey(publishableKey), [publishableKey]);
  return (
    <Elements stripe={stripePromise} options={options}>
      <GuestPaymentForm onOrderChanged={onOrderChanged} />
    </Elements>
  );
}

