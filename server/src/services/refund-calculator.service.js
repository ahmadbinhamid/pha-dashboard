// services/refund-calculator.service.js
// Pure refund money math (no DB) so the drift-prone logic is unit-testable.

const GST_DIVISOR = 11; // AU GST-inclusive; mirrors order.service.js#GST_DIVISOR

function round(n) {
  return Math.round(n);
}

// Throws rather than clamps: clamping would hide bad inputs or misrefund.
function assertNonNegative(value, label) {
  if (value < 0) {
    const err = new Error(`refund-calculator: computed ${label} is negative (${value}) — refusing to clamp`);
    err.status = 500;
    throw err;
  }
  return value;
}

// unit_price is what was charged (maybe edited), never original_unit_price.
function lineGross(item, refundQuantity) {
  return item.unit_price * refundQuantity;
}

// Fix (a): the exhausting refund takes the exact residual so partials sum up.
function lineDiscount(item, refundQuantity, priorLineDiscountRefunded) {
  const isExhausting = item.quantity_refunded + refundQuantity >= item.quantity;
  if (isExhausting) {
    return assertNonNegative(item.discount_amount - priorLineDiscountRefunded, "line_discount residual");
  }
  return round((item.discount_amount * refundQuantity) / item.quantity);
}

// Fix (b): largest-remainder split of the order discount within one refund.
function apportionOrderDiscount(orderDiscountAmount, refundLines, allLineGrossInOrder) {
  if (orderDiscountAmount === 0 || refundLines.length === 0) {
    return new Map(refundLines.map((l) => [String(l.order_item_id), 0]));
  }
  if (allLineGrossInOrder <= 0) {
    throw Object.assign(new Error("refund-calculator: allLineGrossInOrder must be positive"), { status: 500 });
  }

  const withExact = refundLines.map((l) => ({
    order_item_id: String(l.order_item_id),
    // Full original gross: the order discount was set against all of it
    exact: (orderDiscountAmount * l.line_gross) / allLineGrossInOrder,
  }));
  const withFloor = withExact.map((s) => ({ ...s, floor: Math.floor(s.exact) }));

  const totalFloored = withFloor.reduce((sum, s) => sum + s.floor, 0);
  const totalExact = withExact.reduce((sum, s) => sum + s.exact, 0);
  const remainderCents = round(totalExact) - totalFloored;

  // Largest remainder first; order_item_id tiebreak keeps it order-independent.
  const sorted = [...withFloor].sort((a, b) => {
    const fracA = a.exact - a.floor;
    const fracB = b.exact - b.floor;
    if (fracB !== fracA) return fracB - fracA;
    return a.order_item_id < b.order_item_id ? -1 : a.order_item_id > b.order_item_id ? 1 : 0;
  });
  const bonusIds = new Set(sorted.slice(0, Math.max(0, remainderCents)).map((s) => s.order_item_id));

  const result = new Map();
  for (const s of withFloor) {
    result.set(s.order_item_id, s.floor + (bonusIds.has(s.order_item_id) ? 1 : 0));
  }
  return result;
}

// Fix (a) at order level: GST has no per-line ledger, only order.tax_amount.
function computeGstAmount({ lineAmountTotal, isExhaustingOrder, orderTaxAmount, priorGstRefunded }) {
  if (isExhaustingOrder) {
    return assertNonNegative(orderTaxAmount - priorGstRefunded, "gst_amount residual");
  }
  return round(lineAmountTotal / GST_DIVISOR);
}

// orderDiscountShare must come from one apportionment of the whole request.
function computeLineItemsLine({ item, refundQuantity, priorLineDiscountRefunded, orderDiscountShare }) {
  const gross = lineGross(item, refundQuantity);
  const discount = lineDiscount(item, refundQuantity, priorLineDiscountRefunded);
  const lineAmount = assertNonNegative(gross - discount - orderDiscountShare, "line_amount");
  const gstAmount = round(lineAmount / GST_DIVISOR);
  return { line_gross: gross, line_discount: discount, order_discount_share: orderDiscountShare, line_amount: lineAmount, gst_amount: gstAmount };
}

// Any exhausting refund takes the exact residual; dust goes to adjustment.
function reconcileExhaustingTotal({ naturalItemsAmount, shippingAmount, orderTotal, priorTotalRefunded, isExhausting }) {
  const naturalTotal = naturalItemsAmount + shippingAmount;
  // isExhausting must come from quantities; rounded dollar totals misjudge it
  if (!isExhausting) {
    return { totalAmount: naturalTotal, adjustmentAmount: 0, isExhausting: false };
  }
  const totalAmount = assertNonNegative(orderTotal - priorTotalRefunded, "remaining order balance");
  const adjustmentAmount = totalAmount - naturalTotal;
  return { totalAmount, adjustmentAmount, isExhausting: true };
}

// Shipping refunds once, capped cumulatively, and only for scope full_order.
function computeShippingRefund({ scope, refundShipping, shippingCost, shippingAlreadyRefunded }) {
  if (scope !== "full_order" || !refundShipping) return 0;
  return assertNonNegative(shippingCost - shippingAlreadyRefunded, "shipping_amount");
}

// Fix (c): take the remaining balance; unattributed discount -> adjustment.
function computeFullOrderRefund({ order, items, priorTotalRefunded, priorGstRefunded, priorShippingRefunded, refundShipping, adjustmentAmount = 0 }) {
  const totalAmount = assertNonNegative(order.total - priorTotalRefunded + adjustmentAmount, "total_amount");
  const shippingAmount = computeShippingRefund({
    scope: "full_order",
    refundShipping,
    shippingCost: order.shipping_cost,
    shippingAlreadyRefunded: priorShippingRefunded,
  });
  const gstAmount = computeGstAmount({
    lineAmountTotal: 0, // unused; full_order always exhausts
    isExhaustingOrder: true,
    orderTaxAmount: order.tax_amount,
    priorGstRefunded,
  });

  // Full remaining qty always exhausts, so lineDiscount takes the residual.
  const lines = items.map((item) => {
    const refundQuantity = item.quantity - item.quantity_refunded;
    const gross = lineGross(item, refundQuantity);
    const discount = lineDiscount(item, refundQuantity, item.priorLineDiscountRefunded || 0);
    const lineAmount = assertNonNegative(gross - discount, "line_amount");
    return {
      order_item_id: item._id,
      sku: item.sku,
      name: item.name,
      quantity: refundQuantity,
      unit_price: item.unit_price,
      line_amount: lineAmount,
      gst_amount: round(lineAmount / GST_DIVISOR),
    };
  });

  const itemsAmount = lines.reduce((sum, l) => sum + l.line_amount, 0);
  // Exact plug for the unattributed order discount, so the total reconciles.
  const derivedAdjustment = totalAmount - itemsAmount - shippingAmount;

  return {
    total_amount: totalAmount,
    items_amount: itemsAmount,
    shipping_amount: shippingAmount,
    gst_amount: gstAmount,
    adjustment_amount: derivedAdjustment,
    lines,
  };
}

module.exports = {
  GST_DIVISOR,
  round,
  assertNonNegative,
  lineGross,
  lineDiscount,
  apportionOrderDiscount,
  computeGstAmount,
  computeLineItemsLine,
  computeShippingRefund,
  computeFullOrderRefund,
  reconcileExhaustingTotal,
};
