import type { OrderAddress } from "@/types/orders";

/** Street line, then suburb/state/postcode, as on a shipping label. */
export function OrderAddressBlock({ address }: { address: OrderAddress }) {
  return (
    <div className="text-sm text-fg/70">
      <div>{address.address}</div>
      <div>
        {address.suburb} {address.state} {address.postcode}
      </div>
    </div>
  );
}
