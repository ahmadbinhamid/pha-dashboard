import type { HelpArticle } from "@/types/help";

export const MARKETING_ARTICLES: HelpArticle[] = [
  {
    slug: "marketing-email-campaign",
    title: "How to create an email campaign",
    summary: "Set up a one-off promotion or a recurring newsletter, write the subject line and choose who receives it.",
    category: "marketing",
    permission: "campaigns.create",
    keywords: ["campaign", "email", "newsletter", "promotion", "subject line", "audience", "mailing", "eDM"],
    steps: [
      {
        title: "Start a new campaign",
        body: "Click Campaigns in the sidebar. The Campaigns tab lists every campaign with its status, schedule and last send. Click New campaign.",
        image: "/help/marketing/campaign-1.png",
        imageAlt: "Campaigns page with the campaign list and New campaign button",
      },
      {
        title: "Name it and choose the type",
        body: "On the Setup tab, enter a Name (only your team sees it).\n\nUnder Type, choose One-off campaign for a single send, or Recurring newsletter to send automatically every week, fortnight or month.",
        image: "/help/marketing/campaign-2.png",
        imageAlt: "New campaign Setup tab with Name, Type, Subject line and Preview text",
      },
      {
        title: "Write the inbox details",
        body: "Under Inbox, enter the Subject line and the Preview text that shows after the subject in most inboxes.\n\nYou can personalise both with merge tags such as {{first_name}}, which becomes \"there\" when the name is unknown.",
      },
      {
        title: "Choose the audience",
        body: "Under Audience, pick All subscribers, Lists (then choose one or more contact lists) or Pick contacts (then click Choose contacts).\n\nOnly subscribed contacts receive campaigns, so unsubscribed or bounced addresses are skipped automatically.",
        image: "/help/marketing/campaign-3.png",
        imageAlt: "Audience card with All subscribers, Lists and Pick contacts options",
      },
      {
        title: "Set a newsletter schedule",
        body: "For a Recurring newsletter, use the Schedule card to set how often it Repeats, the Day (or Day of month), the Time and the Time zone. It only starts sending once you start the newsletter.",
      },
      {
        title: "Design the email and save",
        body: "Click Design the email (or open the Design tab) to build the email itself. When you're done, click Create campaign in the bar at the bottom of the page.",
        tip: "Saving doesn't send anything. Sending is a separate step once the campaign is saved.",
      },
    ],
    related: ["marketing-campaign-design", "marketing-send-campaign", "marketing-contacts"],
  },
  {
    slug: "marketing-campaign-design",
    title: "How to design a campaign email",
    summary: "Build your email from drag-and-drop blocks or a template, set its style and preview it on desktop and phone.",
    category: "marketing",
    permission: "campaigns.create",
    keywords: ["email design", "builder", "template", "blocks", "drag and drop", "email style", "preview", "layout"],
    steps: [
      {
        title: "Open the Design tab",
        body: "Open a campaign and click the Design tab. On an empty email, drag blocks in from the left or click Choose a template.",
        image: "/help/marketing/design-1.png",
        imageAlt: "Campaign Design tab with the block palette and empty email",
      },
      {
        title: "Start from a template (optional)",
        body: "Click Templates to open Choose a template. Pick one of the Starters, Blank, or one of Your templates. Choosing a template replaces the current design, and you can change every block afterwards.",
        image: "/help/marketing/design-2.png",
        imageAlt: "Choose a template window with starter templates",
      },
      {
        title: "Add and edit blocks",
        body: "Drag a block onto the email, or click it to add it at the end. Blocks include Logo, Heading, Text, Button, Image, Products, Two columns, Social links, Divider and Spacer.\n\nClick a block in the email to edit its content and style on the right. Drag blocks to reorder them.",
        tip: "Your store details and an unsubscribe link are added to the bottom of every email automatically.",
      },
      {
        title: "Set the email style",
        body: "Click Email style to set the Font, Email width, Page background, Email background, Text colour and Link colour for the whole email.",
      },
      {
        title: "Preview it",
        body: "Click Preview to see exactly what a subscriber receives, with sample names in the merge tags. Switch between Desktop and Phone.",
      },
      {
        title: "Save the design",
        body: "Click Save changes in the bar at the bottom of the page. To reuse the layout on future campaigns, click Save as template and give it a Template name.",
      },
    ],
    related: ["marketing-email-campaign", "marketing-send-campaign"],
  },
  {
    slug: "marketing-send-campaign",
    title: "How to test, schedule and send a campaign",
    summary: "Send yourself a test, then send a campaign now, schedule it for later, or start a recurring newsletter.",
    category: "marketing",
    permission: "campaigns.send",
    keywords: ["send", "schedule", "test email", "newsletter", "pause", "unschedule", "send history", "campaign"],
    steps: [
      {
        title: "Open the saved campaign",
        body: "Go to Campaigns and click the campaign. The Sending card on the right shows its status and how many subscribed contacts it will go to.\n\nIf you've made changes, save them first; sending is disabled while there are unsaved changes.",
      },
      {
        title: "Send yourself a test",
        body: "Click Send a test, enter an address in Send to and click Send test. The test uses the saved version, with sample names in place of merge tags.",
        tip: "Always check the test on your phone as well as your computer before sending to customers.",
      },
      {
        title: "Schedule a one-off campaign",
        body: "Click Schedule, pick the date and time in Send at, and click Schedule. It goes to everyone in the audience who is still subscribed at that time.\n\nTo move it, click Change time. To cancel it, click Unschedule.",
      },
      {
        title: "Or send it straight away",
        body: "Click Send now and confirm. The campaign goes to every subscribed contact in the audience immediately and can't be recalled.",
      },
      {
        title: "Start a recurring newsletter",
        body: "For a Recurring newsletter, click Start newsletter. It then sends automatically on its schedule. Click Pause newsletter to stop it, and Resume newsletter to start it again.",
      },
      {
        title: "Check the send history",
        body: "Send history at the bottom of the campaign lists every send. Each send keeps a copy of the content exactly as it was at that moment.",
      },
    ],
    related: ["marketing-email-campaign", "marketing-campaign-design", "marketing-contacts"],
  },
  {
    slug: "marketing-contacts",
    title: "How to manage email contacts and lists",
    summary: "Import, add and organise the people who receive your campaigns, and keep unsubscribes respected.",
    category: "marketing",
    permission: "campaigns.view",
    keywords: ["contacts", "subscribers", "lists", "import", "export", "unsubscribe", "newsletter", "csv", "excel"],
    steps: [
      {
        title: "Open Contacts",
        body: "Go to Campaigns and open the Contacts tab. The cards at the top show your total Contacts, Subscribed, Unsubscribed and Website signups.",
        image: "/help/marketing/contacts-1.png",
        imageAlt: "Contacts tab with contact counts, lists and the contact table",
      },
      {
        title: "Import contacts",
        body: "Click Import, then Choose file to upload an Excel (.xlsx) or CSV file. Optionally add everyone to one or more lists, then click Import.",
        tip: "Only add people who agreed to hear from you.",
      },
      {
        title: "Add a single contact",
        body: "Click Add contact, enter their Email, First name and Last name, and any Lists (press Enter after each). Click Add contact to save.",
      },
      {
        title: "Organise contacts into lists",
        body: "Lists group contacts so you can target them in a campaign. Tick contacts in the table, then click Add to list or Remove from list.\n\nIn the Lists card, click a list to filter the table, or use its menu to Rename or Remove list. The website signup popup and imports create lists too.",
      },
      {
        title: "Unsubscribe or export",
        body: "Use a contact's actions menu to Edit, Unsubscribe or Delete them. Unsubscribed contacts are never emailed again.\n\nClick Export to download your contacts.",
      },
    ],
    related: ["marketing-email-campaign", "storefront-signup-popup"],
  },
  {
    slug: "marketing-follow-ups",
    title: "How to set up post-purchase follow-up emails",
    summary: "Automatically email customers a few days after their order to ask them to rate what they bought.",
    category: "marketing",
    permission: "campaigns.create",
    keywords: ["follow-up", "post-purchase", "review", "rating", "feedback", "automatic email", "after order"],
    steps: [
      {
        title: "Start a new follow-up",
        body: "Go to Campaigns, open the Follow-ups tab and click New follow-up.\n\nFollow-ups only email orders completed after you switch them on, and eBay orders are never included.",
        image: "/help/marketing/follow-ups-1.png",
        imageAlt: "Follow-ups tab with the New follow-up button",
      },
      {
        title: "Choose when it's sent",
        body: "Under When it's sent, set Days after shipping for courier orders and Days after handover for pickup and local delivery.\n\nUnder Orders from, choose Website orders and/or Counter sales (with an email).",
        image: "/help/marketing/follow-ups-2.png",
        imageAlt: "New follow-up form with When it's sent and Orders from",
      },
      {
        title: "Write the subject and design",
        body: "Under Inbox, enter the Subject line and Preview text. Click Edit design (or the Email design tab) to change the message. The products and rating stars are added below your design automatically.",
      },
      {
        title: "Set up ratings and alerts",
        body: "Under Ratings, keep Ask them to rate each product on to add 1–5 stars for each item in their order.\n\nUse Email me when someone rates to get an alert for low ratings, and Send alerts to to choose the address (blank uses your store email).",
        tip: "Alerts for 2 stars or fewer let you contact unhappy customers quickly.",
      },
      {
        title: "Save and switch it on",
        body: "Click Create follow-up. It is saved switched off. When you're ready, click Switch on at the top of the page, or use the On/Off switch in the Follow-ups list.",
      },
      {
        title: "Review the ratings",
        body: "Ratings land in the Feedback tab, with the Average rating, Happy (4–5★), Unhappy (1–2★) and Response rate. Filter by rating or search by product, customer or comment.",
        image: "/help/marketing/feedback-1.png",
        imageAlt: "Feedback tab with rating summary cards and feedback table",
      },
    ],
    related: ["marketing-email-campaign", "marketing-campaign-design"],
  },
  {
    slug: "marketing-discount-codes",
    title: "How to create a discount code",
    summary: "Create a promo code or an automatic deal for your website, with conditions, limits and a schedule.",
    category: "marketing",
    permission: "discounts.create",
    keywords: ["discount", "promo code", "coupon", "voucher", "automatic deal", "sale", "free shipping", "percent off"],
    steps: [
      {
        title: "Open Discounts",
        body: "Go to Storefront and click the Discounts card. The list shows each discount with its status (Live, Scheduled, Paused, Ended or Used up).",
      },
      {
        title: "Pick a starting point",
        body: "Click New discount and choose a template: Promo code, Automatic deal, Returning customer reward, Welcome offer, Free shipping over $X or Category sale. You can change everything before saving.",
        image: "/help/marketing/discounts-2.png",
        imageAlt: "New discount menu listing the discount templates",
      },
      {
        title: "Fill in the basics",
        body: "Enter a Name, shown in the cart and on orders. Choose Promo code (shoppers type it at checkout) or Automatic deal (applies on its own when the cart qualifies).\n\nFor a promo code, type the code or click Generate. Then choose % Off, $ Off order or Free shipping and enter the amount.",
      },
      {
        title: "Choose which orders qualify",
        body: "Open Which orders to limit it to a customer's First order, 2nd order, Repeat orders or a Custom range.\n\nOpen Conditions to set a Minimum order ($) and whether it Applies to the Whole store or Selected categories.",
      },
      {
        title: "Set limits and a schedule",
        body: "Open Limits and switch on Limit the total number of uses to cap it. Promo codes can be used once per email address.\n\nOpen Schedule to set when it Starts and Ends. Leave them blank to start now with no end date.",
      },
      {
        title: "Check the summary and create it",
        body: "The Summary card on the right sums up how it applies. Keep Active on, then click Create discount.",
        tip: "Only one discount applies per order. If several automatic deals overlap, the shopper gets the biggest saving.",
      },
    ],
    related: ["marketing-manage-discounts", "storefront-flash-sale", "storefront-signup-popup"],
  },
  {
    slug: "marketing-manage-discounts",
    title: "How to edit, pause or duplicate a discount",
    summary: "Change an existing discount, pause it, copy it as a starting point, and see the orders that used it.",
    category: "marketing",
    permission: "discounts.view",
    keywords: ["edit discount", "pause", "resume", "duplicate", "delete", "redemptions", "usage", "promo code"],
    steps: [
      {
        title: "Find the discount",
        body: "Go to Storefront and click the Discounts card. Filter with All, Live, Scheduled or Inactive, or search by name or code.",
      },
      {
        title: "Use the actions menu",
        body: "Open a discount's actions menu (⋯) to Edit it, Duplicate it as a new discount, Pause or Resume it, or Delete it.\n\nDeleting stops it working immediately; past orders keep their discount.",
        image: "/help/marketing/discounts-4.png",
        imageAlt: "Discount actions menu with Edit, Duplicate, Pause and Delete",
      },
      {
        title: "Check how it's performing",
        body: "Open a discount to see its Orders, Order total and Total discounted, plus the Recent orders that used it.",
      },
      {
        title: "Save your changes",
        body: "After editing, click Save changes in the Summary card.",
        tip: "Signup popup codes are managed from Storefront > Signup popup, not from this list.",
      },
    ],
    related: ["marketing-discount-codes", "storefront-flash-sale"],
  },
];
