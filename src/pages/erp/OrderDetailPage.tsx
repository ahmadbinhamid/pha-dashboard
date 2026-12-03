import { useState } from "react";
import { saveBlob } from "@/utils/download";
import { useParams } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Printer, Mail, Pencil, PackageX, Download, ChevronDown, Banknote, CreditCard, Package } from "lucide-react";
import { Card, CardHeader, CardContent } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { OrderPaymentStatusBadge } from "@/components/orders/OrderPaymentStatusBadge";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { BreadcrumbNav } from "@/components/ui/BreadcrumbNav";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/ActionsMenu";
import { OrderStatusSelect } from "@/components/orders/OrderStatusSelect";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { OrderChannelBadge } from "@/components/orders/OrderChannelBadge";
import { OrderDeliveryMethodBadge } from "@/components/orders/OrderDeliveryMethodBadge";
import { OrderItemsTable } from "@/components/orders/OrderItemsTable";
import { OrderPaymentSummaryCard } from "@/components/orders/OrderPaymentSummaryCard";
import { OrderNotesSection } from "@/components/orders/OrderNotesSection";
import { SendOrderEmailModal } from "@/components/orders/SendOrderEmailModal";
import { EditOrderDetailsModal } from "@/components/orders/EditOrderDetailsModal";
import { EditableOrderAmount } from "@/components/orders/EditableOrderAmount";
import { EditableOrderText } from "@/components/orders/EditableOrderText";
import { InvoicePrintView } from "@/components/orders/InvoicePrintView";
import { AddOrderItemsButton } from "@/components/orders/AddOrderItemsButton";
import { OrderEditNotice } from "@/components/orders/OrderEditNotice";
import { orderEditErrorMessage } from "@/lib/orders/orderEditErrors";
import { getOrderDetail, downloadInvoicePdf, updateOrderShippingCost, updateOrderReferenceNumber } from "@/lib/api/orders";
import { useToast } from "@/context";
import { PERMISSIONS } from "@/config/permissions";
import { useMyAccess } from "@/hooks/useMyAccess";
import { formatCurrencyFromCents, formatDateTime, formatOrderNumber, formatRelativeTime } from "@/utils/format";
import { getTotalPaid, getBalanceDue, getTotalRefunded } from "@/utils/paymentTotals";
import type { OrderAddress } from "@/types/orders";
import { MetricGrid } from "@/components/dashboard/MetricGrid";
import { InlineNotice } from "@/components/ui/InlineNotice";

function AddressBlock({ address }: { address: OrderAddress }) {
  return (
    <div className="text-sm text-fg/70">
      <div>{address.address}</div>
      <div>
        {address.suburb} {address.state} {address.postcode}
      </div>
    </div>
  );
}

function OrderDetailSkeleton() {
  return (
    <div className="space-y-5 pb-24">
      <Skeleton className="h-3 w-32" />
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-3 w-32" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-xs border border-border bg-card p-5 space-y-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-32 w-full" />
          </div>
          <div className="rounded-xs border border-border bg-card p-5 space-y-4">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-16 w-full" />
          </div>
        </div>
        <div className="rounded-xs border border-border bg-card p-5 space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    </div>
  );
}

function NotFoundState() {
  return (
    <div className="py-20 text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-xs border border-border bg-bg-2">
        <PackageX className="h-8 w-8 text-fg/30" />
      </div>
      <p className="font-medium text-fg">Order not found</p>
      <p className="mt-1 text-sm text-fg/50">This order may have been removed, or the link is incorrect.</p>
    </div>
  );
}

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [editDetailsModalOpen, setEditDetailsModalOpen] = useState(false);
  const { can } = useMyAccess();
  const canUpdate = can(PERMISSIONS.orders.update);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["order", id],
    queryFn: () => getOrderDetail(id!),
    enabled: !!id,
  });

  const order = data?.data;

  const downloadPdfMutation = useMutation({
    mutationFn: () => downloadInvoicePdf(id!),
    onSuccess: ({ blob, filename }) => saveBlob(blob, filename),
    onError: (err: Error) => {
      toast({ title: "Couldn't download invoice", description: err.message, tone: "danger" });
    },
  });

  // Window opens before the fetch so popup blockers allow it.
  const printPdfMutation = useMutation({
    mutationFn: async () => {
      const printWindow = window.open("", "_blank");
      try {
        const { blob } = await downloadInvoicePdf(id!);
        const url = URL.createObjectURL(blob);
        if (printWindow) {
          printWindow.location.href = url;
        } else {
          // Popup blocked: download instead so the invoice isn't lost.
          const link = document.createElement("a");
          link.href = url;
          link.download = `invoice-${id}.pdf`;
          document.body.appendChild(link);
          link.click();
          link.remove();
        }
      } catch (err) {
        printWindow?.close();
        throw err;
      }
    },
    onError: (err: Error) => {
      toast({ title: "Couldn't open invoice", description: err.message, tone: "danger" });
    },
  });

  if (isLoading) return <OrderDetailSkeleton />;
  if (isError || !order) return <NotFoundState />;

  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
  // Line discounts plus any legacy order-level discount, shown even at $0.
  const totalDiscount = order.items.reduce((sum, i) => sum + i.discount_amount, order.discount_amount);
  // The server decides editability; the UI only mirrors edit_block_reason.
  const lineEditable = canUpdate && order.edit_block_reason === null;
  const totalPaid = getTotalPaid(order.payments);
  const totalRefunded = getTotalRefunded(order.payments);
  // Paid-then-refunded owes $0; never-fully-paid still shows the shortfall.
  const totalDue = getBalanceDue(order.total, order.payments, order.payment_status);

  return (
    <div className="space-y-5 pb-24 print:pb-0">
      {/* Screen view; the printable invoice renders separately below. */}
      <div className="space-y-5 print:hidden">
        <BreadcrumbNav items={[{ label: "Orders", href: "/orders" }, { label: formatOrderNumber(order.order_number_prefix, order.order_number) }]} />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-semibold tracking-tight">{formatOrderNumber(order.order_number_prefix, order.order_number)}</h1>
              <OrderDeliveryMethodBadge method={order.delivery_method} />
              <OrderChannelBadge channel={order.channel} />
            </div>
            <p className="mt-1 text-sm text-fg/55">
              Placed {formatDateTime(order.created_at)}
              {order.updated_at !== order.created_at && (
                <span className="text-fg/40" title={formatDateTime(order.updated_at)}>
                  {" "}
                  · Updated {formatRelativeTime(order.updated_at)}
                </span>
              )}
            </p>
          </div>
          {/* One full-width row on phones: status grows, Actions stays compact. */}
          <div className="flex items-center gap-2 max-sm:w-full sm:self-start">
            {canUpdate ? (
              <OrderStatusSelect order={order} className="max-sm:min-w-0 max-sm:flex-1" />
            ) : (
              <OrderStatusBadge status={order.fulfillment_status} />
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="secondary" size="sm" className="shrink-0 gap-2 max-sm:ml-auto">
                  Actions
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  disabled={printPdfMutation.isPending}
                  onSelect={() => printPdfMutation.mutate()}
                >
                  <Printer className="h-3.5 w-3.5 text-fg/50" />
                  {printPdfMutation.isPending ? "Preparing…" : "Print Invoice"}
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={downloadPdfMutation.isPending}
                  onSelect={() => downloadPdfMutation.mutate()}
                >
                  <Download className="h-3.5 w-3.5 text-fg/50" />
                  {downloadPdfMutation.isPending ? "Preparing…" : "Download PDF"}
                </DropdownMenuItem>
                {canUpdate && (
                  <DropdownMenuItem onSelect={() => setEmailModalOpen(true)}>
                    <Mail className="h-3.5 w-3.5 text-fg/50" />
                    Send Email
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <MetricGrid columns={3} phoneColumns={3}>
          <StatCard icon={Banknote} label="Order Total">
            {formatCurrencyFromCents(order.total)}
          </StatCard>
          <StatCard icon={CreditCard} label="Payment">
            <OrderPaymentStatusBadge status={order.payment_status} />
          </StatCard>
          <StatCard icon={Package} label="Items">
            {itemCount} item{itemCount !== 1 ? "s" : ""}
          </StatCard>
        </MetricGrid>

        {order.has_stock_issue && (
          <InlineNotice variant="warn">
            Stock issue — {order.stock_issue_note ?? "insufficient stock was available at the time this order was paid."}
          </InlineNotice>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* min-w-0 lets the items table scroll instead of widening the grid. */}
          <div className="min-w-0 space-y-5 lg:col-span-2">
            <Card>
              <CardHeader
                title="Items"
                description={`${itemCount} item${itemCount !== 1 ? "s" : ""}`}
                right={lineEditable && <AddOrderItemsButton orderId={order._id} version={order.version} />}
              />
              <OrderItemsTable
                items={order.items}
                orderId={order._id}
                version={order.version}
                editable={lineEditable}
                canEditDetails={canUpdate}
              />
              <div className="space-y-1.5 border-t border-border px-5 py-4 text-sm">
                <div className="flex justify-between text-fg/60">
                  <span>Subtotal</span>
                  <span>{formatCurrencyFromCents(order.subtotal + totalDiscount)}</span>
                </div>
                <div className="flex justify-between text-fg/60">
                  <span>Discount</span>
                  <span>{totalDiscount > 0 ? `-${formatCurrencyFromCents(totalDiscount)}` : formatCurrencyFromCents(0)}</span>
                </div>
                <div className="flex justify-between text-fg/60">
                  <span>Shipping</span>
                  {lineEditable ? (
                    <EditableOrderAmount
                      orderId={order._id}
                      label="Shipping"
                      amountCents={order.shipping_cost}
                      mutationFn={(orderId, dollars) => updateOrderShippingCost(orderId, dollars, order.version)}
                      successMessage="Shipping cost updated"
                      errorMessage="Couldn't update shipping cost"
                      describeError={orderEditErrorMessage}
                    />
                  ) : (
                    <span>{formatCurrencyFromCents(order.shipping_cost)}</span>
                  )}
                </div>
                <div className="flex justify-between border-t border-border pt-1.5 text-base font-semibold text-fg">
                  <span>Total</span>
                  <span>{formatCurrencyFromCents(order.total)}</span>
                </div>
                <div className="flex justify-between text-fg/60">
                  <span>Total Paid</span>
                  <span>{formatCurrencyFromCents(totalPaid)}</span>
                </div>
                {totalRefunded > 0 && (
                  <div className="flex justify-between text-fg/60">
                    <span>Total Refunded</span>
                    <span>{formatCurrencyFromCents(totalRefunded)}</span>
                  </div>
                )}
                <div className="flex justify-between text-fg/60">
                  <span>Total Due</span>
                  <span>{formatCurrencyFromCents(totalDue)}</span>
                </div>
                {canUpdate && <OrderEditNotice blockReason={order.edit_block_reason} />}
              </div>
            </Card>

            {order.note && (
              <Card>
                <CardHeader title="Customer Note" />
                <CardContent>
                  <p className="text-sm text-fg/70">{order.note}</p>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader
                title="Customer & Addresses"
                right={
                  canUpdate && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => setEditDetailsModalOpen(true)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  )
                }
              />
              <CardContent className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg/45">Customer</div>
                  <div className="text-sm text-fg">{order.customer.name}</div>
                  <div className="text-xs text-fg/55">{order.customer.email}</div>
                  <div className="text-xs text-fg/55">{order.customer.phone}</div>
                </div>
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg/45">
                    {order.delivery_method === "pickup" ? "Collection" : "Shipping Address"}
                  </div>
                  {order.shipping_address ? (
                    <AddressBlock address={order.shipping_address} />
                  ) : (
                    <div className="text-sm text-fg/70">Customer will collect this order in-store.</div>
                  )}
                </div>
                {order.tracking_number && (
                  <div>
                    <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg/45">Tracking</div>
                    <div className="text-sm text-fg">{order.carrier_name}</div>
                    <div className="text-xs text-fg/55">{order.tracking_number}</div>
                  </div>
                )}
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg/45">Order Number</div>
                  {canUpdate ? (
                    <EditableOrderText
                      orderId={order._id}
                      label="Order Number"
                      value={order.reference_number}
                      placeholder="Add order number"
                      mutationFn={updateOrderReferenceNumber}
                      successMessage="Order number updated"
                      errorMessage="Couldn't update order number"
                    />
                  ) : (
                    <span className="text-sm text-fg/60">{order.reference_number || "—"}</span>
                  )}
                </div>
                {order.billing_address && (
                  <div>
                    <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg/45">
                      Billing Address
                    </div>
                    <AddressBlock address={order.billing_address} />
                  </div>
                )}
              </CardContent>
            </Card>

            {order.channel === "ebay" && (
              <Card>
                <CardHeader title="eBay Details" />
                <CardContent className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-fg/60">External Order ID</span>
                    <span className="text-fg">{order.external_order_id ?? "—"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-fg/60">Buyer Username</span>
                    <span className="text-fg">{order.external_buyer_username ?? "—"}</span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <div>
            <Card>
              <CardHeader title="Payment" />
              <CardContent>
                <OrderPaymentSummaryCard
                  orderId={order._id}
                  paymentStatus={order.payment_status}
                  payments={order.payments}
                  refunds={order.refunds}
                  total={order.total}
                  channel={order.channel}
                  customerEmail={order.customer.email}
                />
              </CardContent>
            </Card>
          </div>
        </div>

        <OrderNotesSection orderId={order._id} notes={order.internal_notes} />
      </div>

      <div className="hidden print:block">
        <InvoicePrintView order={order} />
      </div>

      <SendOrderEmailModal order={order} open={emailModalOpen} onOpenChange={setEmailModalOpen} />
      <EditOrderDetailsModal order={order} open={editDetailsModalOpen} onOpenChange={setEditDetailsModalOpen} />
    </div>
  );
}
