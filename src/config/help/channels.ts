import type { HelpArticle } from "@/types/help";
import { PERMISSIONS } from "@/config/permissions";

export const CHANNEL_ARTICLES: HelpArticle[] = [
  {
    slug: "connect-ebay",
    title: "How to connect your eBay account",
    summary: "Link your eBay seller account so products can be listed and kept in sync on eBay.",
    category: "channels",
    permission: PERMISSIONS.integrations.update,
    keywords: ["ebay", "connect", "seller account", "oauth", "reconnect", "sandbox", "integration"],
    steps: [
      {
        title: "Open the eBay integration",
        body: "Go to Settings in the left menu and open the Integrations tab.\n\nOn the eBay card, click Set up. The badge on the card shows whether eBay is already connected.",
        image: "/help/channels/integrations-list-1.png",
        imageAlt: "Settings Integrations tab showing the eBay, Google Shopping and Meta cards",
      },
      {
        title: "Check the connection status",
        body: "The eBay integration card shows a badge in the top-right corner: Connected, Not connected or Connection error.\n\nWhile eBay is not connected, you can still tick eBay on a product, but nothing is sent to eBay until the account is linked.",
        image: "/help/channels/ebay-connect-1.png",
        imageAlt: "eBay integration card with the Not connected badge and the Connect eBay account button",
      },
      {
        title: "Leave the sandbox switch off",
        body: "Use eBay sandbox connects to eBay's test environment instead of your real store. Leave it off for your live shop.",
        tip: "Only turn sandbox on if you have been asked to test with an eBay developer account.",
      },
      {
        title: "Click Connect eBay account",
        body: "You are taken to eBay to sign in. Sign in with the seller account this store sells from and approve access.\n\neBay then sends you back to this page. A green \"eBay account connected successfully.\" message confirms it worked.",
      },
      {
        title: "Set your eBay defaults",
        body: "Once connected, fill in the eBay settings card below the connection (marketplace, business policies and warehouse address) and click Save changes. See \"How to set your eBay marketplace, policies and warehouse\".",
      },
      {
        title: "Reconnect if eBay stops syncing",
        body: "If the badge changes to Connection error, or the card says the last token refresh failed, click the connect button on this card (Connect eBay account, or Reconnect eBay account) and sign in to eBay again. Syncing resumes once the connection is restored.",
      },
    ],
    related: ["ebay-settings", "list-product-on-ebay", "fix-channel-needs-attention"],
  },
  {
    slug: "ebay-settings",
    title: "How to set your eBay marketplace, policies and warehouse",
    summary: "Choose the eBay site, default business policies and warehouse address used for every eBay listing.",
    category: "channels",
    permission: PERMISSIONS.integrations.update,
    keywords: ["ebay", "settings", "marketplace", "business policies", "fulfillment policy", "payment policy", "return policy", "warehouse", "merchant location key"],
    steps: [
      {
        title: "Open the eBay settings",
        body: "Go to Settings › Integrations and click Set up on the eBay card. Scroll down to the eBay settings card, below the connection card.",
        image: "/help/channels/ebay-settings-1.png",
        imageAlt: "eBay settings form with Marketplace, Merchant location key, policy and warehouse fields",
      },
      {
        title: "Choose the marketplace",
        body: "In Marketplace, pick the eBay site you sell on: Australia, United States or United Kingdom.\n\nIn Merchant location key, enter the identifier eBay uses for your warehouse.",
      },
      {
        title: "Pick your default business policies",
        body: "Choose a Fulfillment policy, Payment policy and Return policy. These lists are loaded from your eBay account, so they only fill in once eBay is connected.\n\nIf a list says \"No policies found\", create the policy in eBay Seller Hub first, then come back and reload this page.",
        tip: "A single product can use a different shipping, payment or return policy from its own eBay listing settings.",
      },
      {
        title: "Enter the warehouse address",
        body: "Fill in Warehouse street, Warehouse city, Warehouse state, Warehouse postcode, Warehouse country and Warehouse phone. eBay uses this as the item location.",
      },
      {
        title: "Save",
        body: "Click Save changes at the top right of the page. New and updated eBay listings use these settings from then on.",
      },
    ],
    related: ["connect-ebay", "list-product-on-ebay"],
  },
  {
    slug: "channel-category-mappings",
    title: "How to set default channel categories",
    summary: "Map each of your product categories to an eBay, Google and Meta category once, instead of on every listing.",
    category: "channels",
    permission: PERMISSIONS.integrations.update,
    keywords: ["category", "mapping", "ebay category", "google product category", "meta category", "channel categories", "default"],
    steps: [
      {
        title: "Open Channel Categories",
        body: "Go to Settings › Integrations and click Set up on the Channel Categories card.\n\nYou see one row for each of your product categories, with a column for each sales channel.",
        image: "/help/channels/category-mappings-1.png",
        imageAlt: "Default channel categories with eBay, Google Shopping and Meta category columns per product category",
      },
      {
        title: "Set the eBay category",
        body: "In eBay category, start typing to search eBay's live category list and pick the closest match, or type the number straight into Category ID if you already know it.",
      },
      {
        title: "Set the Google Shopping category",
        body: "Open the Google Shopping category list and choose a category. If a Suggested link appears under the field, click it to use that suggestion.",
      },
      {
        title: "Leave Meta on Google's category, or override it",
        body: "Meta uses Google's categories, so Meta category defaults to \"Use Google Shopping mapping\". Only change it if Meta needs a different category for this group of parts.",
      },
      {
        title: "Save each row",
        body: "Click Save at the end of the row you changed. Each row saves on its own.\n\nNew listings pick up these categories automatically. A category set on an individual listing still wins over the default.",
      },
    ],
    related: ["list-product-on-ebay", "list-product-on-google", "edit-channel-listing"],
  },
  {
    slug: "list-product-on-ebay",
    title: "How to list a product on eBay",
    summary: "Publish a product to eBay from its Sales channels tab.",
    category: "channels",
    permission: PERMISSIONS.listings.create,
    keywords: ["ebay", "list", "publish", "push", "listing", "sales channels", "sell on ebay"],
    steps: [
      {
        title: "Open the product",
        body: "Go to Products and click the product you want to sell on eBay. Save any changes to the product first.",
      },
      {
        title: "Open the Sales channels tab",
        body: "At the top of the product, click the Sales channels tab. Every channel is listed with a tick box on the left.\n\nIf eBay shows \"Not connected\", use the Connect link on the right to connect your eBay account first.",
        image: "/help/channels/product-sales-channels-1.png",
        imageAlt: "Product Sales channels tab listing eBay, Google Shopping and Meta with tick boxes",
      },
      {
        title: "Tick eBay",
        body: "Tick the box next to eBay. If everything eBay needs is already filled in (for example from your default channel categories), the product is listed straight away and a \"Listed on eBay · syncing\" message appears.",
      },
      {
        title: "Fill in anything eBay still needs",
        body: "If something is missing, the eBay listing panel opens on the right with the problem fields highlighted. Common ones are eBay category, Condition, Item specifics and Package size & weight.\n\nEmpty fields use the product's own values, so you only fill in what eBay needs beyond the product.",
      },
      {
        title: "Click List on eBay",
        body: "Click List on eBay at the bottom of the panel. The row shows a status badge such as Pending, then Live once eBay accepts it.",
        tip: "If the status turns to Error, the reason is shown under the eBay row. Fix it and use the re-sync button next to the badge.",
      },
      {
        title: "View it on eBay",
        body: "Once Live, open the ⋯ menu on the eBay row and choose View on eBay to see the listing as buyers do.",
      },
    ],
    related: ["edit-channel-listing", "channel-overrides", "channel-stock-sync", "channel-category-mappings"],
  },
  {
    slug: "edit-channel-listing",
    title: "How to edit a product's listing on a channel",
    summary: "Change channel-only settings such as category, condition, policies or item specifics for one product.",
    category: "channels",
    permission: PERMISSIONS.listings.update,
    keywords: ["edit listing", "ebay", "google", "item specifics", "fitment", "condition", "policy", "category", "save and sync"],
    steps: [
      {
        title: "Open the product's Sales channels tab",
        body: "Open the product from Products and click the Sales channels tab. You can also click the channel status chip at the top right of the product, beside Print tag.",
        image: "/help/channels/product-sales-channels-1.png",
        imageAlt: "Sales channels tab on a product",
      },
      {
        title: "Choose Edit listing",
        body: "On the channel's row, click the ⋯ menu and choose Edit listing. The listing panel opens on the right, with section links down the left side (for eBay: Listing, Condition, Item specifics, Fitment, Policies, Package, Selling format, Listing settings and Advanced).",
      },
      {
        title: "Change only what this channel needs",
        body: "Fields like Condition, Vehicle fitment and Package size & weight show the product's own value with \"from product\". Click Override for eBay to use a different value on eBay only, or Edit in Details to change the product itself.\n\nTo undo an override, click Reset, or Keep the product value before saving.",
      },
      {
        title: "Set the category",
        body: "The category field shows where its value comes from, for example \"From category mapping\". If you pick a different category here, it is marked as overridden for this channel. Click Reset on the row to go back to the default mapping.",
      },
      {
        title: "Save and sync",
        body: "Click Save & sync eBay (or the matching channel name). The change is sent to that channel only, and a \"settings saved · syncing\" message appears.",
        tip: "Changes to the product itself (title, price, photos, stock) don't need this. Saving the product resyncs every ticked channel in about 5–10 seconds.",
      },
    ],
    related: ["channel-overrides", "list-product-on-ebay", "end-channel-listing"],
  },
  {
    slug: "channel-overrides",
    title: "How to use a different title, price or photos on one channel",
    summary: "Override the product's title, price, description or photos for a single sales channel.",
    category: "channels",
    permission: PERMISSIONS.listings.update,
    keywords: ["override", "title", "price", "description", "photos", "advanced", "per channel", "ebay price"],
    steps: [
      {
        title: "Open the channel's listing panel",
        body: "On the product, open the Sales channels tab, click the ⋯ menu on the channel's row and choose Edit listing.",
      },
      {
        title: "Open the Advanced section",
        body: "Click Advanced in the section list, then click \"Advanced — override product values for this channel\" to expand it. A badge shows how many values are already overridden.",
      },
      {
        title: "Enter only the values you want to change",
        body: "Fill in Title, Price (AUD) or Description for this channel. Any field left empty keeps using the product's value, which is shown as grey placeholder text.\n\nThe Title field shows a character count where the channel has a limit (eBay allows 80 characters).",
      },
      {
        title: "Use different photos (where supported)",
        body: "Under Photos, click Customise photos to start from the product's photos, then add, remove or reorder them for this channel only.",
      },
      {
        title: "Reset or save",
        body: "Each overridden field shows an Overridden badge and a Reset button to go back to the product's value. Click Save & sync to send the changes to that channel.",
        tip: "Changes here only affect that one channel. Your storefront and other channels keep the product's own values.",
      },
    ],
    related: ["edit-channel-listing", "channel-stock-sync"],
  },
  {
    slug: "end-channel-listing",
    title: "How to end a listing on a channel",
    summary: "Remove a product from eBay, Google Shopping or Meta without deleting the product.",
    category: "channels",
    permission: PERMISSIONS.listings.delete,
    keywords: ["end listing", "remove", "unlist", "delist", "ebay", "google", "stop selling"],
    steps: [
      {
        title: "Open the product's Sales channels tab",
        body: "Open the product from Products and click the Sales channels tab.",
        image: "/help/channels/product-sales-channels-1.png",
        imageAlt: "Sales channels tab with a tick box per channel",
      },
      {
        title: "Untick the channel",
        body: "Untick the box next to the channel you want to stop selling on. A red confirmation bar appears: \"End the eBay listing? Buyers will no longer see it.\"",
      },
      {
        title: "Confirm or keep it",
        body: "Click End listing to remove it from the channel, or Keep listed to cancel. A \"listing ended\" message confirms it.\n\nThe product stays in Parts Manager and on any other channels. Tick the box again later to list it again.",
      },
    ],
    related: ["list-product-on-ebay", "channel-stock-sync"],
  },
  {
    slug: "channel-stock-sync",
    title: "How stock and price changes reach your channels",
    summary: "What Parts Manager keeps in sync automatically and when you need to act.",
    category: "channels",
    permission: PERMISSIONS.listings.view,
    keywords: ["stock", "inventory", "sync", "quantity", "out of stock", "price", "automatic", "ebay orders"],
    steps: [
      {
        title: "Saving a product resyncs its channels",
        body: "When you save a change to a product's title, price, photos or other listing details, every channel it is ticked on is updated in about 5–10 seconds. Each channel's status shows Pending until the channel catches up.",
        image: "/help/channels/product-sales-channels-1.png",
        imageAlt: "Sales channels header noting that saving resyncs every ticked channel",
      },
      {
        title: "Stock changes go out on their own",
        body: "When stock changes from a sale, a refund or a stock adjustment, the new quantity is pushed to every channel the product is listed on. You don't need to do anything.",
      },
      {
        title: "Sold out items stay listed",
        body: "When stock reaches zero, the channel is told there are none available and the status shows Out of Stock. When you restock, the listing becomes available again automatically.",
      },
      {
        title: "eBay orders come into Parts Manager",
        body: "Orders placed on eBay are imported into Orders, and the stock is deducted in Parts Manager.",
      },
      {
        title: "Force a re-sync if needed",
        body: "To push a listing again straight away, click the circular re-sync button next to its status on the product's Sales channels tab, or choose Re-sync from the ⋯ menu on the Channel sync page. Hover the button to see when it last synced.",
      },
    ],
    related: ["sync-statuses", "channel-sync-page", "retry-failed-syncs"],
  },
  {
    slug: "connect-google-shopping",
    title: "How to connect Google Shopping (Merchant Center)",
    summary: "Link your Google Merchant Center account so products can appear on Google Shopping.",
    category: "channels",
    permission: PERMISSIONS.integrations.update,
    keywords: ["google", "google shopping", "merchant center", "connect", "feed", "integration"],
    steps: [
      {
        title: "Verify a storefront domain first",
        body: "Google Shopping links shoppers to your own storefront, so it needs a verified default storefront domain.\n\nIf the Google Shopping card shows Unavailable, click Open Custom Domains and add and verify your domain first.",
        image: "/help/channels/google-connect-1.png",
        imageAlt: "Google Shopping integration marked Unavailable with an Open Custom Domains link",
      },
      {
        title: "Open the Google Shopping integration",
        body: "Go to Settings › Integrations and click Set up on the Google Shopping card.",
        image: "/help/channels/integrations-list-1.png",
        imageAlt: "Integrations tab with the Google Shopping card",
      },
      {
        title: "Click Connect Google Shopping",
        body: "Sign in to the Google account that manages your Merchant Center and approve access. Google sends you back to this page.",
      },
      {
        title: "Choose your Merchant Center account",
        body: "Pick your account under Merchant Center account. If none are listed, type the numeric ID into Merchant Center ID (you'll find it in Google Merchant Center).\n\nCheck Target country. Feed label defaults to the target country and Content language defaults to en; only change them if you use different values in Merchant Center.",
      },
      {
        title: "Click Finish connecting",
        body: "A \"Google Merchant Center account connected successfully.\" message confirms it. The badge changes to Connected.",
      },
    ],
    related: ["list-product-on-google", "channel-category-mappings", "fix-channel-needs-attention"],
  },
  {
    slug: "list-product-on-google",
    title: "How to list products on Google Shopping",
    summary: "Send a product to Google Merchant Center from its Sales channels tab.",
    category: "channels",
    permission: PERMISSIONS.listings.create,
    keywords: ["google", "google shopping", "merchant center", "list", "gtin", "mpn", "barcode", "feed"],
    steps: [
      {
        title: "Open the product's Sales channels tab",
        body: "Go to Products, open the product and click the Sales channels tab.",
        image: "/help/channels/product-sales-channels-1.png",
        imageAlt: "Sales channels tab with the Google Shopping row",
      },
      {
        title: "Tick Google Shopping",
        body: "Tick the box next to Google Shopping. If a Google product category is already mapped for the product's category, it lists straight away.",
      },
      {
        title: "Fill in Google's fields if asked",
        body: "If the Google Shopping listing panel opens, fill in what's highlighted. Google's fields are Google product category, Condition, GTIN (barcode), MPN and Shipping label.\n\nAdding a GTIN or MPN helps Google match your part to searches.",
      },
      {
        title: "Click List on Google Shopping",
        body: "The row shows Pending, then Live once Merchant Center accepts it. Open the ⋯ menu and choose View on Google Shopping to check it.",
        tip: "Parts Manager refreshes Google listings regularly, so Google doesn't expire products whose stock never changes.",
      },
    ],
    related: ["connect-google-shopping", "channel-overrides", "channel-category-mappings"],
  },
  {
    slug: "connect-meta",
    title: "How to connect Meta (Facebook and Instagram Shops)",
    summary: "Link a Meta business catalog so products can be sold on Facebook and Instagram Shops.",
    category: "channels",
    permission: PERMISSIONS.integrations.update,
    keywords: ["meta", "facebook", "instagram", "catalog", "shops", "connect", "coming soon"],
    steps: [
      {
        title: "Check whether Meta is available",
        body: "Go to Settings › Integrations and click the Meta card. While the badge says Coming soon, Meta can't be connected yet; the card will offer a connect button once it launches.",
        image: "/help/channels/meta-connect-1.png",
        imageAlt: "Meta integration card showing Coming soon",
      },
      {
        title: "Verify a storefront domain",
        body: "Shoppers check out on your own storefront, so Meta needs a verified default storefront domain, set up under Settings › Integrations › Custom Domains.",
      },
      {
        title: "Click Connect Meta",
        body: "Sign in with Facebook and choose the business and catalog this store publishes to.\n\nIf you granted access to more than one catalog, pick it under Catalog and click Finish connecting. A \"Meta catalog connected. Your first sync has started.\" message confirms it.",
      },
      {
        title: "List products on Meta",
        body: "On each product's Sales channels tab, tick Meta. Meta's own fields are Product category and GTIN (barcode).",
      },
      {
        title: "Reconnect before access expires",
        body: "If the card warns that Meta access expires in a few days, click Reconnect Meta to keep syncing. To stop, click Disconnect; products already in your Meta catalog stay there until you remove them in Commerce Manager.",
      },
    ],
    related: ["channel-category-mappings", "fix-channel-needs-attention"],
  },
  {
    slug: "see-where-product-listed",
    title: "How to see where a product is listed",
    summary: "Use the Products list and the product page to see each product's channels and status.",
    category: "channels",
    permission: PERMISSIONS.products.view,
    keywords: ["channels column", "listed", "where", "live", "filter", "not listed", "channel listings"],
    steps: [
      {
        title: "Use the channel filter on Products",
        body: "On the Products page, the bar above the table has a pill for each channel with its listing count. Click eBay, Google Shopping or Meta to show only products on that channel, or Not Listed to find products that aren't on any channel.",
        image: "/help/channels/products-channels-1.png",
        imageAlt: "Products page with the channel filter pills and the Channels column",
      },
      {
        title: "Read the Channels column",
        body: "Each row shows a coloured dot per channel and a count such as \"1/3 live\". Green is Live, amber is Pending, Out of Stock or Price Locked, red is Error and grey is not listed. Hover a dot to see the channel and status.",
      },
      {
        title: "Expand a row for details",
        body: "Click the arrow in the Channels column to expand the row. Each channel shows its status and last sync date, a link to view it on the channel, and Open → (listed) or List → (not listed) to jump to that channel on the product.",
        image: "/help/channels/products-channels-2.png",
        imageAlt: "Expanded product row showing each channel's status",
      },
      {
        title: "Check the product's channel chip",
        body: "On the product page, the chip at the top right (beside Print tag) shows the worst status across its channels, for example \"eBay · Live\" or \"Not listed\". Click it to open the Sales channels tab.",
      },
      {
        title: "See all listings",
        body: "Click the Channel Listings card on the Products page to open Channel sync with every listing shown.",
      },
    ],
    related: ["sync-statuses", "channel-sync-page"],
  },
  {
    slug: "sync-statuses",
    title: "What channel sync statuses mean",
    summary: "A quick guide to Live, Pending, Out of Stock, Price Locked, Error and Not Listed.",
    category: "channels",
    permission: PERMISSIONS.listings.view,
    keywords: ["status", "live", "pending", "error", "out of stock", "price locked", "not listed", "syncing", "badge"],
    steps: [
      {
        title: "Live",
        body: "The listing is on the channel and up to date with the product.",
      },
      {
        title: "Pending",
        body: "A change is waiting to be sent, or the channel hasn't confirmed it yet. Right after you save a product, its channels show Pending until each one catches up. This usually clears within a minute.",
      },
      {
        title: "Out of Stock",
        body: "The product's stock is zero, so the channel shows none available. It goes back to Live automatically when you restock.",
      },
      {
        title: "Price Locked (On Sale)",
        body: "eBay refused a price change because the item is in an active eBay sale or promotion. The listing is still live; the new price goes through after the sale ends.",
      },
      {
        title: "Error",
        body: "The channel rejected the last update. The reason is shown under the channel on the product's Sales channels tab and in the Error column on Channel sync. Fix the cause, then retry.",
      },
      {
        title: "Not Listed",
        body: "The product isn't on that channel. Tick the channel on the product's Sales channels tab to list it.",
      },
    ],
    related: ["retry-failed-syncs", "channel-sync-page"],
  },
  {
    slug: "channel-sync-page",
    title: "How to check channel sync health",
    summary: "Use the Channel sync page to see every listing's status and find problems.",
    category: "channels",
    permission: PERMISSIONS.listings.view,
    keywords: ["channel sync", "listings", "health", "failures", "needs attention", "sync log", "filter"],
    steps: [
      {
        title: "Open Channel sync",
        body: "Click Channel sync in the left menu. By default it shows only listings that failed to sync, with the channel's error.",
        image: "/help/channels/channel-sync-1.png",
        imageAlt: "Channel sync page with Total Listings, Synced, Pending and Needs Attention cards",
      },
      {
        title: "Use the summary cards",
        body: "The cards show Total Listings, Synced, Pending and Needs Attention (failed or price-locked). Click a card to filter the table to that status.",
      },
      {
        title: "Filter and search",
        body: "Use All channels to pick one channel, and the status list (Failures by default) to show another status or All statuses. Search listings… finds a product by name.",
        image: "/help/channels/channel-sync-2.png",
        imageAlt: "Status filter open listing All statuses, each sync status and Failures",
      },
      {
        title: "Read the table",
        body: "Each row shows the Product, Channel, Status, Error and Last synced time. If there are no failures you'll see \"No sync failures\"; click Show all listings to see everything.",
        image: "/help/channels/channel-sync-all-1.png",
        imageAlt: "Channel sync with the status filter set to All statuses",
      },
      {
        title: "Open a listing's actions",
        body: "Click the ⋯ menu on a row: View product opens the product on that channel, Re-sync sends it again, and View sync log shows the latest sync attempts and their errors.",
      },
    ],
    related: ["retry-failed-syncs", "sync-statuses", "fix-channel-needs-attention"],
  },
  {
    slug: "retry-failed-syncs",
    title: "How to fix and retry failed channel syncs",
    summary: "Find why a listing failed, fix it, and retry one or many listings at once.",
    category: "channels",
    permission: PERMISSIONS.listings.update,
    keywords: ["retry", "failed", "error", "re-sync", "resync", "sync log", "bulk retry"],
    steps: [
      {
        title: "Find the failed listings",
        body: "Open Channel sync from the left menu. It opens on failures by default, or click the Needs Attention card.",
        image: "/help/channels/channel-sync-1.png",
        imageAlt: "Channel sync page filtered to failures",
      },
      {
        title: "Read the error",
        body: "The Error column shows what the channel said. For the full history, open the ⋯ menu on the row and choose View sync log.",
      },
      {
        title: "Fix the cause",
        body: "Choose View product from the ⋯ menu to open the product on that channel. Common fixes are filling in a missing category, item specific or barcode, or correcting the price or title length. Then save.",
        tip: "Saving the listing with Save & sync already retries it, so you may not need the next step.",
      },
      {
        title: "Retry",
        body: "Back on Channel sync, tick the failed rows (or the box in the header to select every failure on the page) and click Retry selected. To retry one listing, choose Re-sync from its ⋯ menu.",
      },
      {
        title: "Check the result",
        body: "A card shows how many were queued for retry and lists any that couldn't be retried, with the reason. Those stay selected so you can retry them again after fixing them. Click Dismiss to close the card.",
      },
    ],
    related: ["channel-sync-page", "sync-statuses", "fix-channel-needs-attention"],
  },
  {
    slug: "fix-channel-needs-attention",
    title: "How to fix a channel that needs attention",
    summary: "What to do when a whole channel stops syncing because of its connection or setup.",
    category: "channels",
    permission: PERMISSIONS.integrations.update,
    keywords: ["needs attention", "reconnect", "connection error", "sync paused", "unavailable", "storefront domain", "expired"],
    steps: [
      {
        title: "Spot the warning",
        body: "When a channel has a connection problem, an amber notice appears on its integration card and on the channel's row in each product's Sales channels tab. The integration's badge shows Needs attention, Connection error or \"Sync paused — repeated errors\".",
        image: "/help/channels/google-connect-1.png",
        imageAlt: "Amber notice on the Google Shopping integration with an Open Custom Domains link",
      },
      {
        title: "Follow the link in the notice",
        body: "The notice explains the problem and has a link to fix it, for example Open Custom Domains when the channel needs a verified storefront domain.",
      },
      {
        title: "Reconnect if access expired",
        body: "If the notice says access was revoked or has expired, open the channel under Settings › Integrations and click Reconnect, then sign in to the channel again.",
      },
      {
        title: "Let syncing resume",
        body: "Once the cause is fixed, syncing resumes on its own. Check Channel sync afterwards and retry any listings still showing Error.",
      },
    ],
    related: ["connect-ebay", "connect-google-shopping", "retry-failed-syncs"],
  },
];
