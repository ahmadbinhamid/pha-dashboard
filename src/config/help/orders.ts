import type { HelpArticle } from "@/types/help";

export const ORDER_ARTICLES: HelpArticle[] = [
  {
    slug: "create-an-order",
    title: "How to create a new order",
    summary: "Ring up an in-store, phone or email sale with the four-step Create Order screen.",
    category: "orders",
    permission: "orders.create",
    keywords: ["new order", "pos", "point of sale", "in-store", "sale", "cart", "invoice", "walk-in", "phone order"],
    steps: [
      {
        title: "Open Create Order",
        body: "Click the shopping cart icon in the top bar (its tooltip reads \"Create Order\"). This opens the Create Order screen at step 1, Add Products.\n\nIf you have already added parts to the cart from the Products page, the cart icon shows how many items are waiting and they appear in the Order Summary on the right.",
        image: "/help/orders/create-order-1.png",
        imageAlt: "Create Order screen on the Add Products step with the Order Summary panel",
        tip: "You can also add a part straight from the Products list or a product's page with the Add to Cart button, then open the cart icon when you're ready.",
      },
      {
        title: "Add the parts",
        body: "Search with \"Search by product name or SKU…\" or narrow the list with the All categories dropdown. Click the cart button on a product to add it; if the product has variants, choose one from \"Choose a variant…\" first.\n\nUse the quantity stepper on each line in the Order Summary to change how many. To charge for something that isn't in the catalogue, such as fitting labour, click Custom product and enter a Title and Price.",
        image: "/help/orders/create-order-2.png",
        imageAlt: "Product list with a part added to the Order Summary",
      },
      {
        title: "Choose the customer",
        body: "Click Next to go to Customer & Delivery. In the Customer card, search by name, business, email or phone and pick the customer from the list.\n\nIf they aren't on file yet, click + New customer and fill in their details. An order can't continue without a customer.",
        image: "/help/orders/create-order-3.png",
        imageAlt: "Customer & Delivery step with the customer search and Fulfilment options",
      },
      {
        title: "Pick how the order gets to them",
        body: "Under Fulfilment choose one of:\n\nPickup: the customer collects in-store.\n\nDelivery: you ship it to their address (shipping is charged).\n\nLocal delivery: you deliver it yourselves, with no delivery fee.\n\nFor Delivery and Local delivery, fill in the address, suburb, state and postcode. Tick \"Use a different billing address\" if the invoice should go to another address. Click Next.",
      },
      {
        title: "Review lines, discounts and shipping",
        body: "On Review Order, check the Product List. Type a dollar amount in a line's Disc. box to take that much off the line. You can also add a note per product.\n\nIn the Payment card, Delivery orders show an editable Shipping amount; leave it blank to use the calculated freight. Under Customer Note, add an Order Number (for example the customer's PO number) and a Note, both of which print on the invoice.",
      },
      {
        title: "Take payment and create the order",
        body: "Choose a Payment Method: Cash, Online Transfer, EFPOS or Payment Link (Stripe). For the first three, enter the Amount Paid; anything less than the total is left as the Balance Due.\n\nPick Payment Link (Stripe) when the customer will pay online later; nothing is collected now. Click Create Order.",
        tip: "Stock is taken out of inventory as soon as an order is created here.",
      },
      {
        title: "Finish up",
        body: "The Order Confirmation step shows the new order number and total. If you chose Payment Link (Stripe), click Send Payment Link to email the customer their link.\n\nClick View Order to open it (for printing or emailing the invoice), or Create Another Order to start fresh. Cancel at the top clears the cart and progress without creating anything.",
      },
    ],
    related: ["send-a-payment-link", "print-or-download-an-invoice", "email-an-invoice", "record-a-payment"],
  },
  {
    slug: "find-and-filter-orders",
    title: "How to find and filter orders",
    summary: "Search the Orders list and narrow it by channel, status, payment and delivery mode.",
    category: "orders",
    permission: "orders.view",
    keywords: ["search orders", "filter", "invoice number", "unpaid", "overdue", "ebay orders", "storefront orders"],
    steps: [
      {
        title: "Open the Orders page",
        body: "Click Orders in the sidebar. The cards along the top show Total Orders, Pending Fulfillment, Unpaid Orders and Total Revenue (cancelled orders excluded).\n\nClick the Pending Fulfillment card to jump straight to orders that still need packing.",
        image: "/help/orders/find-orders-1.png",
        imageAlt: "Orders page with summary cards and the orders table",
      },
      {
        title: "Search",
        body: "Type in \"Search order #, name, email…\" to find an order by invoice or order number, customer name or email. The list updates as you type.",
      },
      {
        title: "Filter the list",
        body: "Use the dropdowns beside the search box:\n\nAll Channels: Storefront or eBay.\n\nAll Status: Pending, Processing, On Hold, Completed or Cancelled.\n\nAll Payment: Unpaid, Partially Paid, Paid, Partially Refunded, Refunded or Overdue.\n\nAll Modes: Delivery, Local delivery or Pickup.",
        image: "/help/orders/find-orders-2.png",
        imageAlt: "Payment filter dropdown open on the Orders page",
        tip: "Overdue shows account invoices past their due date with money still owing. Those rows are tinted red in the list.",
      },
      {
        title: "Choose your columns",
        body: "Click Manage Columns at the right of the filter bar to show or hide Channel, Items, Order Id, Total, Status, Payment and Date. Your choice is remembered in this browser.",
      },
      {
        title: "Open an order",
        body: "Click any row, or choose View Details from the row's actions menu, to open the order. Use the page controls at the bottom to move between pages or show more rows per page.",
      },
    ],
    related: ["view-an-order", "update-order-status"],
  },
  {
    slug: "view-an-order",
    title: "How to open and read an order",
    summary: "Understand everything on the order detail page: items, totals, customer, payment and notes.",
    category: "orders",
    permission: "orders.view",
    keywords: ["order detail", "order page", "balance due", "total due", "order summary"],
    steps: [
      {
        title: "Open the order",
        body: "Click an order on the Orders page, on a customer's Order History, or from the Order Confirmation step. The header shows the order number, the delivery method and channel badges, and when it was placed and last updated.",
        image: "/help/orders/view-order-1.png",
        imageAlt: "Order detail page header with status picker and Actions button",
      },
      {
        title: "Check the summary cards and items",
        body: "The three cards show the Order Total, the Payment status and the number of Items. The Items card lists each line's SKU, Unit Price (ex GST), GST, Qty, Discount and Total (inc GST).\n\nUnder the items you'll see Subtotal, Discount, Shipping, Total, Total Paid, any Total Refunded, and Total Due.",
      },
      {
        title: "Check the customer and addresses",
        body: "Customer & Addresses shows who the order is for, the Shipping Address (or Collection for pickups), any Tracking details, the Order Number and the Billing Address.",
      },
      {
        title: "Check payments",
        body: "The Payment card on the right shows how much has been paid out of the total, any Balance Due, the Payment History and the Refund History. Click a payment in the history to see its full details.",
      },
      {
        title: "Read the notes",
        body: "The Notes card at the bottom holds internal notes your team has written about the order. Customers don't see these.\n\nIf a stock issue was detected when the order was paid, a yellow banner appears above the items explaining it.",
      },
    ],
    related: ["update-order-status", "record-a-payment", "add-order-notes"],
  },
  {
    slug: "update-order-status",
    title: "How to change an order's status",
    summary: "Move an order through Pending, Processing, On Hold and Completed as you fulfil it.",
    category: "orders",
    permission: "orders.update",
    keywords: ["status", "fulfil", "fulfilment", "processing", "on hold", "completed", "pending"],
    steps: [
      {
        title: "Open the order",
        body: "Go to Orders and click the order you're working on.",
      },
      {
        title: "Open the Status picker",
        body: "At the top right of the order, next to Actions, click the Status dropdown.",
        image: "/help/orders/update-status-1.png",
        imageAlt: "Order status dropdown open showing Pending, Processing, On Hold, Completed and Cancelled",
      },
      {
        title: "Choose the new status",
        body: "Pending: received, not started.\n\nProcessing: being picked and packed.\n\nOn Hold: waiting on something, such as stock or the customer.\n\nCompleted: handed over, shipped or delivered.\n\nCancelled: see the cancelling article before using this.\n\nThe change saves straight away and you'll see \"Order status updated\".",
        tip: "Marking a Local delivery order Completed emails the customer to let them know it's been delivered.",
      },
      {
        title: "Status vs payment",
        body: "Status tracks fulfilment only. Payment status (Unpaid, Partially Paid, Paid, Refunded) is worked out from actual payments and refunds, so you can't set it by hand. Record a payment or issue a refund to change it.",
      },
    ],
    related: ["mark-an-order-as-shipped", "cancel-an-order", "record-a-payment"],
  },
  {
    slug: "mark-an-order-as-shipped",
    title: "How to mark an order as shipped and add tracking",
    summary: "Send the shipping email with a carrier and tracking number, and complete the order.",
    category: "orders",
    permission: "orders.update",
    keywords: ["shipped", "tracking", "carrier", "australia post", "dispatch", "shipping email", "fulfil"],
    steps: [
      {
        title: "Open the delivery order",
        body: "Open an order whose delivery badge says Delivery, then click Actions at the top right.",
        image: "/help/orders/mark-shipped-1.png",
        imageAlt: "Actions menu open showing Print Invoice, Download PDF and Send Email",
      },
      {
        title: "Choose Send Email",
        body: "Click Send Email. For a Delivery order with no tracking saved yet, the window is titled \"Mark as shipped\".",
      },
      {
        title: "Add tracking details",
        body: "Turn on \"Add tracking details\" and fill in Carrier Name (for example Australia Post) and Tracking Number. Both are needed together. You can leave the switch off to ship without tracking.",
        image: "/help/orders/mark-shipped-2.png",
        imageAlt: "Mark as shipped window with Add tracking details turned on",
      },
      {
        title: "Send it",
        body: "Click Send Email. For online store orders, this marks the order Completed, saves the tracking (shown on the order under Tracking) and emails the customer a shipping confirmation with the tax invoice attached.",
        tip: "Tracking is saved once. Sending again later opens \"Resend shipping email\", which reuses the tracking already on file.",
      },
    ],
    related: ["email-an-invoice", "update-order-status"],
  },
  {
    slug: "print-or-download-an-invoice",
    title: "How to print or download an invoice",
    summary: "Get the tax invoice PDF for any order, ready to print or save.",
    category: "orders",
    permission: "orders.view",
    keywords: ["invoice", "pdf", "print", "download", "tax invoice", "receipt"],
    steps: [
      {
        title: "Open the order",
        body: "Go to Orders and click the order. Every order has an invoice; there's nothing extra to create.",
      },
      {
        title: "Open Actions",
        body: "Click Actions at the top right of the order.",
      },
      {
        title: "Print the invoice",
        body: "Click Print Invoice. The invoice PDF opens in a new browser tab, where you can print it with your browser's print button.",
        tip: "If your browser blocks pop-ups, the PDF downloads instead so you don't lose it.",
      },
      {
        title: "Or download the PDF",
        body: "Click Download PDF to save the invoice to your computer, for example to attach to your own email or upload elsewhere.",
      },
    ],
    related: ["email-an-invoice", "view-an-order"],
  },
  {
    slug: "email-an-invoice",
    title: "How to email an invoice to a customer",
    summary: "Send the tax invoice PDF to the customer's email address from the order.",
    category: "orders",
    permission: "orders.update",
    keywords: ["email invoice", "send invoice", "receipt", "tax invoice", "resend"],
    steps: [
      {
        title: "Check the customer has an email",
        body: "Open the order and look under Customer & Addresses. If there's no email, click Edit on that card and add one first; an invoice can't be sent without it.",
      },
      {
        title: "Choose Send Email",
        body: "Click Actions, then Send Email. The window explains exactly what will be sent and to which address.",
        image: "/help/orders/email-invoice-2.png",
        imageAlt: "Send invoice email window",
      },
      {
        title: "Send",
        body: "Click Send Email. For orders created in the dashboard, the customer gets the tax invoice as a PDF attachment, including any amount still due.\n\nFor online store pickup orders, the customer gets a ready-for-pickup email with the invoice attached. For online store delivery orders, see the shipping article.",
      },
    ],
    related: ["mark-an-order-as-shipped", "print-or-download-an-invoice", "send-a-payment-link"],
  },
  {
    slug: "send-a-payment-link",
    title: "How to send a payment link",
    summary: "Email or share a secure Stripe link so the customer can pay an unpaid order online.",
    category: "orders",
    permission: "payments.create",
    keywords: ["payment link", "stripe", "pay online", "card payment", "pay later", "copy link"],
    steps: [
      {
        title: "Open the unpaid order",
        body: "Payment links are for orders created in the dashboard that are Unpaid or Partially Paid. Open the order and find the Payment card on the right.",
      },
      {
        title: "Send the link by email",
        body: "Click Send Payment Link. The customer is emailed a link to pay the balance online by card, and you'll see a confirmation with their email.",
      },
      {
        title: "Or copy the link yourself",
        body: "Click the ··· button beside it and choose Generate Link Only. The link appears in a box with buttons to copy it or open it, so you can paste it into an SMS or chat. Click Send by Email if you change your mind.\n\nIf the customer has no email on file, the button reads Generate Link instead.",
      },
      {
        title: "Wait for payment",
        body: "When the customer pays, the payment appears in the order's Payment History and the payment status updates automatically.",
        tip: "If you edit an unpaid order, the customer's existing link stays valid and shows the new total.",
      },
    ],
    related: ["record-a-payment", "create-an-order", "view-payments"],
  },
  {
    slug: "record-a-payment",
    title: "How to record a payment",
    summary: "Log cash, transfer or EFPOS money received against an unpaid order.",
    category: "orders",
    permission: "payments.create",
    keywords: ["record payment", "take payment", "cash", "efpos", "bank transfer", "deposit", "balance due", "part payment"],
    steps: [
      {
        title: "Open the order",
        body: "Open an order created in the dashboard that still owes money. The Payment card shows the Balance Due in yellow.",
      },
      {
        title: "Click Record Payment",
        body: "Click Record Payment in the Payment card. The window shows the current balance due.",
      },
      {
        title: "Enter the payment",
        body: "Choose the Payment Method (Cash, Online Transfer or EFPOS) and type the Amount received. You can record less than the balance for a deposit or part payment.",
      },
      {
        title: "Save",
        body: "Click Record Payment. The payment is added to the Payment History and the order moves to Partially Paid or Paid.",
        tip: "Online store and eBay orders are paid at checkout, so they don't show Record Payment.",
      },
    ],
    related: ["send-a-payment-link", "issue-a-refund", "view-payments"],
  },
  {
    slug: "issue-a-refund",
    title: "How to issue a refund",
    summary: "Refund a whole invoice, specific items or a set amount, and restock returned parts.",
    category: "orders",
    permission: "orders.refund",
    keywords: ["refund", "return", "money back", "restock", "credit", "void refund", "goodwill"],
    steps: [
      {
        title: "Open Issue Refund",
        body: "Open the order and click Issue Refund in the Payment card. You can also open the payment on the Payments page and click Issue Refund there. The button only appears once money has been paid.",
      },
      {
        title: "Choose what's being refunded",
        body: "Whole invoice: everything still refundable on the order.\n\nSpecific items: pick which products and quantities came back.\n\nAmount only: a goodwill credit or adjustment with no items.\n\nClick Next.",
        image: "/help/orders/refund-1.png",
        imageAlt: "Issue Refund window with Whole invoice, Specific items and Amount only",
      },
      {
        title: "Fill in the details",
        body: "For Whole invoice, tick \"Restock all returned items\" to put them back in stock, and \"Also refund shipping\" if needed. For Specific items, search and select the lines and quantities. For Amount only, enter the Refund Amount.\n\nChoose a Reason and add an optional Internal Note (staff only). Check the Summary for the refund total.",
      },
      {
        title: "Issue the refund",
        body: "Click Issue Refund. Stripe card payments are refunded to the customer's card automatically. Cash, transfer and EFPOS payments are recorded as refunded, so hand the money back yourself.",
        tip: "For eBay orders, issue the refund in eBay Seller Hub first, then tick the confirmation box. This dialog only updates your records and stock.",
      },
      {
        title: "Undo a refund recorded by mistake",
        body: "Refunds appear under Refund History. A succeeded refund shows a Void button; voiding removes it from your records. A Stripe refund that has already settled can't be voided.",
      },
    ],
    related: ["view-payments", "cancel-an-order"],
  },
  {
    slug: "edit-an-order",
    title: "How to edit an order",
    summary: "Change items, prices, discounts, shipping, customer details and the order number.",
    category: "orders",
    permission: "orders.update",
    keywords: ["edit order", "change order", "add item", "remove item", "change price", "change address", "order number", "po number"],
    steps: [
      {
        title: "Check the order can be edited",
        body: "Items and totals can only be changed on unpaid orders created in the dashboard. If editing is off, a lock note under the totals explains why, such as \"Paid orders can't be edited.\" or \"eBay orders can't be edited here.\"",
      },
      {
        title: "Add or remove items",
        body: "Click Add product on the Items card to search the catalogue; each product you add is saved to the order straight away. Use the remove button at the end of a line to take it off (an order must keep at least one item).",
      },
      {
        title: "Change quantities, prices or discounts",
        body: "Use a line's quantity stepper to change Qty. Click a line's unit price or discount to edit it, then tick to save. Click the Shipping amount under the totals to change freight. For custom products, the edit button lets you change the title, condition and authenticity shown on the invoice.",
      },
      {
        title: "Change customer details and addresses",
        body: "Click Edit on Customer & Addresses. In Edit Order Details, update the Name, Email, Phone and Shipping Address, or tick \"Use a different billing address\". Click Save Changes.",
        image: "/help/orders/edit-order-2.png",
        imageAlt: "Edit Order Details window",
      },
      {
        title: "Change the order number",
        body: "Under Customer & Addresses, click the Order Number (or \"Add order number\") to type the customer's reference, such as a PO number, then save it. This works on any order.",
        tip: "If the customer already has a payment link, it stays valid and shows the new total.",
      },
    ],
    related: ["view-an-order", "send-a-payment-link"],
  },
  {
    slug: "cancel-an-order",
    title: "How to cancel an order",
    summary: "Cancel an order so its stock goes back and it drops out of revenue.",
    category: "orders",
    permission: "orders.update",
    keywords: ["cancel order", "delete order", "void order", "remove order", "restock"],
    steps: [
      {
        title: "Refund first if money was taken",
        body: "Cancelling doesn't return any money. If the customer has paid, issue a refund first (choose the reason Order Cancelled).",
      },
      {
        title: "Set the status to Cancelled",
        body: "Open the order, click the Status dropdown at the top right and choose Cancelled.",
        image: "/help/orders/update-status-1.png",
        imageAlt: "Order status dropdown with Cancelled option",
      },
      {
        title: "What happens next",
        body: "The order's items are put back into stock, any discount code use is released, and the order is left out of Total Revenue and the Unpaid and Overdue lists.\n\nOrders can't be deleted, so they stay on file for your records. Filter by Cancelled on the Orders page to find them.",
      },
      {
        title: "Cancelling an order you haven't created yet",
        body: "Still on the Create Order screen? Click Cancel at the top, then Cancel Order to clear the cart and progress. Nothing is saved.",
      },
    ],
    related: ["issue-a-refund", "update-order-status"],
  },
  {
    slug: "add-order-notes",
    title: "How to add notes to an order",
    summary: "Leave internal notes on an order for your team, or a customer note on the invoice.",
    category: "orders",
    permission: "orders.update",
    keywords: ["notes", "internal note", "comment", "customer note", "memo"],
    steps: [
      {
        title: "Scroll to Notes",
        body: "Open the order and scroll to the Notes card at the bottom.",
      },
      {
        title: "Write and save the note",
        body: "Type in \"Write a note about this order…\" and click Save Note. Notes are listed newest first and are only visible to staff.",
      },
      {
        title: "Notes the customer sees",
        body: "A note entered in the Customer Note card when the order was created prints on the customer's invoice and shows on the order as Customer Note.",
      },
    ],
    related: ["view-an-order", "create-an-order"],
  },
  {
    slug: "view-payments",
    title: "How to view payments",
    summary: "See every payment taken across all orders and open one for details or a refund.",
    category: "orders",
    permission: "payments.view",
    keywords: ["payments", "stripe", "transactions", "failed payment", "payment status"],
    steps: [
      {
        title: "Open Payments",
        body: "Click Payments in the sidebar. Each row shows the Invoice #, Customer, Amount, Refunded, Status and Date.",
        image: "/help/orders/payments-1.png",
        imageAlt: "Payments page listing payments",
      },
      {
        title: "Filter by status",
        body: "Use the status dropdown to show All, Pending, Succeeded, Failed or Canceled payments.",
      },
      {
        title: "Open a payment",
        body: "Click a row, or View Details in its actions menu, to open Payment Details. You'll see the amount, status, customer, email, how it was paid, Paid At, any Failure Reason and the payment's Refund History.",
      },
      {
        title: "Refund from here",
        body: "If the payment succeeded and isn't fully refunded, click Issue Refund in Payment Details. It opens the same refund window as the order page.",
      },
    ],
    related: ["issue-a-refund", "record-a-payment"],
  },
  {
    slug: "read-reports",
    title: "How to read the reports",
    summary: "Track revenue, orders, profit, channels, categories and stock turnover for a date range.",
    category: "orders",
    permission: "reports.view",
    keywords: ["reports", "analytics", "revenue", "sales", "profit", "turnover", "date range", "channel"],
    steps: [
      {
        title: "Open Reports",
        body: "Click Reports in the sidebar. The page opens on the last 7 days.",
        image: "/help/orders/reports-1.png",
        imageAlt: "Reports & Analytics page with metric cards",
      },
      {
        title: "Choose a date range",
        body: "Click the date button at the top right. Pick a preset (7D, 14D, 30D or 90D), or click a start and end date on the calendar and press Apply. Every card on the page updates to the new range.",
        image: "/help/orders/reports-2.png",
        imageAlt: "Date range picker open with presets and calendar",
      },
      {
        title: "Read the headline numbers",
        body: "The top cards show Total Revenue, Total Orders, Items Sold, Avg. Order Value and Gross Profit, each with the change against the previous period and a small trend line.\n\nGross Profit leaves out custom-product revenue, as those lines have no cost price.",
      },
      {
        title: "Dig into stock and sales",
        body: "Inventory Turnover & Stock Velocity shows how fast stock is selling; switch between Turnover Rate (x), Days of Supply (DSI) and Category Comparison.\n\nBelow it, Revenue Overview, Revenue by Channel, Top Categories by Revenue, Sales Performance and Inventory Insights break the numbers down further.",
      },
      {
        title: "Refresh",
        body: "Reports refresh automatically. Use the refresh button beside Export PDF to update them straight away.",
      },
    ],
    related: ["export-reports", "view-activity-log"],
  },
  {
    slug: "export-reports",
    title: "How to export reports as PDF",
    summary: "Download the report summary or individual report sections as PDF files.",
    category: "orders",
    permission: "reports.export",
    keywords: ["export", "pdf", "download report", "sales summary", "inventory valuation"],
    steps: [
      {
        title: "Set the date range",
        body: "On Reports, choose the date range you want first. Sales figures follow the range; inventory figures are always current stock.",
      },
      {
        title: "Export the summary",
        body: "Click Export PDF at the top right to download the headline numbers (revenue, orders, items sold, average order value and gross profit) for the range.",
      },
      {
        title: "Export individual reports",
        body: "Scroll to Export Reports. Click PDF beside Sales Summary, Inventory Valuation, Channel Performance or Category Breakdown, or Export All to download each one.",
      },
      {
        title: "Channel report",
        body: "In the Sales Performance card, click View Channel Report for a PDF of revenue, orders, items, average order value and gross profit by channel.",
      },
    ],
    related: ["read-reports"],
  },
  {
    slug: "view-activity-log",
    title: "How to use the activity log",
    summary: "See every order and stock change across the store, newest first.",
    category: "orders",
    permission: "activity.view",
    keywords: ["activity", "history", "audit", "log", "stock changes", "who changed"],
    steps: [
      {
        title: "Open the Activity Log",
        body: "Click Activity Log in the sidebar. The cards show Total Events, Orders and Stock Changes for the period (the last 14 days unless you pick a range).",
        image: "/help/orders/activity-1.png",
        imageAlt: "Activity Log page with event counts and table",
      },
      {
        title: "Filter the events",
        body: "Search with \"Search order #, customer, product…\" and use the All Activity dropdown to show only Orders or Stock Changes.",
      },
      {
        title: "Pick a date range",
        body: "Click the date button (it reads \"Last 14 days\" by default) to choose a preset or custom range, then Apply. Use Clear to go back to the default.",
      },
      {
        title: "Read the table",
        body: "Each row shows When it happened, the Event, its Details and Tags. Use the page controls at the bottom to go back further.",
      },
    ],
    related: ["read-reports", "find-and-filter-orders"],
  },
];
