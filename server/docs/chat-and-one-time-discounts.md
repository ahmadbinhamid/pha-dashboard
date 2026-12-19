# Live chat improvements and one-time discounts: implementation plan

Two changes to existing features. Neither adds a new messaging or discount
system: both extend what is already there.

## Part 1: live chat

### What exists

- `Conversation` and `ChatMessage` models, with statuses `bot`, `open`,
  `pending` and `closed`.
- `services/chat/*`. `chat-message.service#appendMessages` is the single
  write path: it saves the message, updates the thread and pushes both over
  the socket.
- A customer message on a closed thread already reopens the same thread and
  alerts staff.
- On the storefront, a closed thread currently offers only "Start a new
  chat", which creates a new thread.
- Messages are plain text. There are no links or attachments.

### Database changes

`Conversation` gets two fields:

- `close_reason`: `manual`, `inactive` or `null`. A closed thread with
  reason `inactive` is shown as "Closed – Inactive".
- `last_activity_at`: changed only by customer or staff messages, never by
  greeter or system lines, so it is what the 48-hour timer reads. It has an
  index with `status`.

`ChatMessage` gets `links: [{ product_id, title, subtitle, url, image_url }]`
for shared stock.

### Background job

`chat-inactivity.service#sweepInactiveConversations` runs every 15 minutes
in the platform worker, next to the archive purge.

- It picks threads that are not closed and have no customer or staff
  message for 48 hours. Older threads that lack `last_activity_at` use
  `last_message_at` instead.
- It skips suspended, inactive and archived dealers.
- It reads threads with a cursor, in chunks.
- Each thread is closed with a conditional update. If a message arrives in
  the same moment, that thread is left open.
- It then adds a system line through `appendMessages`, so the dashboard
  inbox and the storefront widget update live. Because the worker sends
  socket events through Redis, this works with nobody online.
- Settings (all optional): `CHAT_INACTIVITY_HOURS` (48),
  `CHAT_INACTIVITY_SWEEP_INTERVAL_MINUTES` (15),
  `CHAT_INACTIVITY_SWEEP_ENABLED` (true).

### Reopening

- New endpoint `POST /chat/public/conversations/me/reopen`. It reopens the
  same thread and keeps its history, adds a "Chat reopened" line, and alerts
  staff with the existing "X reopened their chat" notification.
- A customer message on a closed thread already reopens it. It now also
  clears `close_reason`.
- Staff closing a thread sets `close_reason = manual`.
- The inbox gets a "Closed – Inactive" filter and badge.

### Link stock

- `GET /chat/stock?search=` needs `messages.reply`. It searches the
  dealer's own products by stock number (`Product.sku`), then by title. For
  each match it returns:
  - stock number, make, model, years and image;
  - availability;
  - whether it can be shared, and if not, why: not published, draft, or out
    of stock.
- `POST /chat/conversations/:id/messages` now accepts
  `{ body, product_ids }`.
  - The server loads the products itself, limited to this dealer.
  - It refuses any product that isn't active, published and in stock.
  - It builds each URL from the dealer's storefront origin (existing
    `getSeoSettings().storefront_url`, which resolves the dealer's own
    domain) and the storefront's product route (`STOREFRONT_PATH.PRODUCT`
    plus slug). That is the same pairing campaign emails and chat alerts
    already use.
  - Nothing sent from the browser is trusted as a URL.
- Both chat views show each link as a card with the vehicle title and
  image, opening the public listing.

## Part 2: one-time discount codes

### What exists

- `Discount` (shared codes and automatic discounts) and `DiscountRedemption`.
- `discount-pricing.service`, the checkout engine: quote, price, reserve
  and release.
- A code's use is reserved when the order is created. Payment success never
  touches discounts.

Two existing bugs break "a failed or abandoned checkout must not use up the
code":

- The abandoned-order cleanup never gives the use back.
- Nothing releases a code from an order that was never paid.

### Database changes

New model `OneTimeDiscount`, one document per code. It stores:

- `tenant_id`;
- `code`, unique;
- `percent_off`;
- `minimum_order_cents`;
- `customer_email`;
- `created_by`;
- `status`: `available`, `redeemed` or `disabled`;
- the reservation: `reserved_order_id` and `reserved_email`;
- the redemption: `redeemed_order_id` and `redeemed_at`;
- `events[]`, a capped history of generated, emailed, reserved, released,
  redeemed and disabled. This is the audit trail and the redemption history.

`Order` gets `one_time_discount_id`.

### Checkout integration

- `findCodeDiscount` tries shared codes, then per-email signup codes, then
  one-time codes for this dealer only. A one-time code becomes a storewide
  percent discount, so the existing `priceDiscount` works out the amount on
  the whole subtotal and the existing quote and summary show it.
- Before pricing, the brief's messages are checked: not found, disabled,
  already used, and minimum spend not met.

### Redemption rules

- **Order creation reserves the code, not redeems it.** A conditional
  `findOneAndUpdate` succeeds only when the code is available and either
  unreserved or reserved by an unpaid order from the same email, such as a
  retry after going back from payment. A different customer's checkout gets
  "already in use", so two orders can never both hold the code.
- **Payment success redeems it.** The Stripe webhook runs a conditional
  update to `redeemed` for this order. This is the point the order counts as
  confirmed.
- **The code is released** when staff cancel the order, when the hourly
  cleanup cancels an abandoned unpaid order, or when the order is replaced by
  a retry. The cleanup also now releases normal discount uses, which fixes
  the existing bug above.
- **A failed payment keeps the reservation**, so the shopper can retry on
  the same order without losing the code. The cleanup releases it if they
  never pay.

### API

All routes are under `/discounts/one-time`. They are tenant-scoped and use
the existing `discounts.*` permissions.

| Method | Path | Permission |
|---|---|---|
| `GET` | `/` (filter by status, search) | `discounts.view` |
| `POST` | `/` (generate) | `discounts.create` |
| `GET` | `/:id` | `discounts.view` |
| `POST` | `/:id/email` | `discounts.create` |
| `POST` | `/:id/disable` | `discounts.update` |

### Email

- Template `oneTimeDiscountCode.hbs`, with the dealer's name, logo, colours
  and storefront link.
- Sent through the existing email queue, which uses the dealer's own SMTP
  when it has one.
- Each send is recorded on the code's history (to, by, when) and logged.

### Dashboard

On the Discounts tab of Storefront:

- A "Generate one-time discount" button. The form takes minimum spend and
  percentage off, then shows the code with Copy and Send email.
- A list of one-time discounts with status, customer, creator and the
  redeemed order.
- Row actions: view details (with the history), copy, send or resend email,
  disable, and view order.

## Security and validation

- Every query is filtered by `tenant_id`. A code from one dealer is never
  found on another dealer's storefront, and shared stock links come only
  from the sender's own published products.
- Codes are 6 random characters from an alphabet without look-alike
  characters, generated with `crypto`, retried on collision, and unique
  across all dealers.
- Redemption is decided only by atomic conditional updates on the server.
  The checkout page's own checks are only a preview.
- The existing guest rate limits on quote and order creation cover guessing
  codes.
