import type { HelpArticle } from "@/types/help";

export const SETTINGS_ARTICLES: HelpArticle[] = [
  {
    slug: "settings-store-details",
    title: "How to update your store details and ABN",
    summary: "Set your store name, ABN, support contacts, pickup address and trading hours.",
    category: "settings",
    permission: "settings.update",
    keywords: ["store details", "business info", "abn", "company name", "contact", "phone", "email", "pickup", "trading hours", "address"],
    steps: [
      {
        title: "Open Store Settings",
        body: "Click Settings in the sidebar. Store Settings opens first, on the General & Legal section.",
        image: "/help/settings/store-details-1.png",
        imageAlt: "Settings page on Store Settings, General and Legal section",
      },
      {
        title: "Fill in your identity and ABN",
        body: "Under Store Identity & Legal Entity, enter your Store Display Name, shown on receipts, the storefront header and eBay listings.\n\nEnter your Australian Business Number (ABN); it is printed on every tax invoice. The badge shows ABN on file once it's saved.\n\nDefault brand is used on Meta and Google for products without a brand, and is usually your store name.",
      },
      {
        title: "Add support contacts and pickup details",
        body: "Under Customer Support & Trading Hours, enter your Customer Support Email and Parts Help Desk Phone.\n\nSet the Pickup Location Name, Pickup Country and Pickup Address; these appear on invoices and pickup-ready emails. Add your Warehouse & Pickup Trading Hours, one line per row.",
        image: "/help/settings/store-details-2.png",
        imageAlt: "Customer Support and Trading Hours section with pickup fields",
      },
      {
        title: "Save",
        body: "Click Save Store Profile at the bottom of the page. Reset undoes unsaved changes.",
        tip: "Store settings apply to everyone on the account and take effect immediately.",
      },
    ],
    related: ["settings-invoices", "settings-policies", "settings-branding"],
  },
  {
    slug: "settings-branding",
    title: "How to upload your logo and change the dashboard theme",
    summary: "Add your store logo and favicon, and switch the dashboard between light and dark mode.",
    category: "settings",
    keywords: ["logo", "favicon", "branding", "dark mode", "light mode", "theme", "appearance"],
    steps: [
      {
        title: "Open Appearance & Theme",
        body: "Go to Settings and click the Appearance & Theme tab.",
        image: "/help/settings/branding-1.png",
        imageAlt: "Appearance and Theme tab with Interface Theme and Brand Identity",
      },
      {
        title: "Pick a dashboard theme",
        body: "Under Interface Theme, choose Light Mode, Dark Mode or System Default. This only changes the dashboard on this device and browser.",
      },
      {
        title: "Upload your logo and favicon",
        body: "Under Brand Identity, upload a Store Logo (PNG or SVG, at least 256×256). It is used on invoices, emails and the storefront header.\n\nUpload a Favicon (square, 64×64 or larger) for the browser tab.",
        tip: "Changing the logo needs permission to update settings.",
      },
      {
        title: "Save",
        body: "Click Save Branding. Reset undoes unsaved changes.",
      },
    ],
    related: ["settings-store-details"],
  },
  {
    slug: "settings-invoices",
    title: "How to set invoice numbering and bank details",
    summary: "Choose order and invoice number prefixes and the bank details printed on tax invoices.",
    category: "settings",
    permission: "settings.update",
    keywords: ["invoice", "docket", "prefix", "order number", "bank details", "bsb", "account number", "remittance"],
    steps: [
      {
        title: "Open Invoices & Dockets",
        body: "Go to Settings, open Store Settings and click Invoices & Dockets.",
      },
      {
        title: "Set your number prefixes",
        body: "Under Document Numbering, enter the Order Number Prefix and Invoice Number Prefix, using letters and digits only. The dash before the number is added automatically, for example INV-00076.\n\nA new order prefix only affects orders created from now on.",
      },
      {
        title: "Enter your bank details",
        body: "Under Remittance & Bank Details, enter the Bank Name, Account Name, BSB and Account Number. They print in the Payment Details block on every tax invoice and docket.",
      },
      {
        title: "Save",
        body: "Click Save Invoice Settings.",
      },
    ],
    related: ["settings-store-details", "settings-policies"],
  },
  {
    slug: "settings-policies",
    title: "How to add your warranty and legal wording",
    summary: "Set the warranty, returns and fitment disclaimer text printed on invoices and shown before checkout.",
    category: "settings",
    permission: "settings.update",
    keywords: ["warranty", "returns", "policy", "disclaimer", "fitment", "legal", "terms"],
    steps: [
      {
        title: "Open Fitment & Warranty Policies",
        body: "Go to Settings, open Store Settings and click Fitment & Warranty Policies.",
        image: "/help/settings/policies-1.png",
        imageAlt: "Fitment and Warranty Policies section with two text editors",
      },
      {
        title: "Write your warranty and returns policy",
        body: "Under Warranty & Returns, write your policy. Bold, italic and bullet points appear on the invoice as written, and headings print as a bold line.",
      },
      {
        title: "Add your legal disclaimer",
        body: "Under Legal Disclaimer, add your fitment liability and compatibility wording, for example that customers must confirm part compatibility before purchase.",
      },
      {
        title: "Save",
        body: "Click Save Policies. The text prints at the foot of every tax invoice and is shown to buyers before checkout.",
      },
    ],
    related: ["settings-invoices", "settings-store-details"],
  },
  {
    slug: "settings-locations",
    title: "How to view your warehouses and pickup locations",
    summary: "See the sites your stock is counted against and set the pickup address customers see.",
    category: "settings",
    permission: "settings.view",
    keywords: ["warehouse", "location", "hub", "pickup", "stock location", "site"],
    steps: [
      {
        title: "Open Warehouses & Hubs",
        body: "Go to Settings, open Store Settings and click Warehouses & Hubs. Each site shows whether it is Active or Inactive.",
        image: "/help/settings/locations-1.png",
        imageAlt: "Warehouses and Hubs section listing locations",
      },
      {
        title: "Understand how locations are used",
        body: "Inventory rows and pickup orders are assigned to these sites. If none are listed, stock is counted against your default location.",
      },
      {
        title: "Set the pickup address customers see",
        body: "The pickup name, address and trading hours on invoices and pickup emails come from General & Legal. See How to update your store details and ABN.",
      },
    ],
    related: ["settings-store-details"],
  },
  {
    slug: "settings-invite-user",
    title: "How to invite a team member",
    summary: "Give a colleague their own login with the right role, and manage their access later.",
    category: "settings",
    permission: "users.create",
    keywords: ["invite", "user", "team", "staff", "member", "add user", "employee", "access", "suspend"],
    steps: [
      {
        title: "Open User Management",
        body: "Go to Settings and click the User Management tab. Members lists everyone who can sign in, with their role, status and when they were last active.",
        image: "/help/settings/users-1.png",
        imageAlt: "User Management tab with the Members table and Add Team Member button",
      },
      {
        title: "Add the person",
        body: "Click Add Team Member. Enter their First name, Last name and Email address, then choose a Role.",
        image: "/help/settings/users-2.png",
        imageAlt: "Add a team member window with name, email and role fields",
      },
      {
        title: "Send the invite",
        body: "Click Send invite. They get an email with a link to set their password. The link lasts 24 hours.",
      },
      {
        title: "Follow up on pending invites",
        body: "Invites waiting for a password appear under Pending Invitations. Use the actions menu to Resend invite (the old link stops working) or Revoke invite.",
      },
      {
        title: "Change or remove access",
        body: "Use a member's actions menu to Change role, Suspend access (or Restore access), or Remove from organisation.",
        tip: "Suspend access is useful for staff on leave: their account stays set up, ready to restore.",
      },
    ],
    related: ["settings-roles", "settings-profile"],
  },
  {
    slug: "settings-roles",
    title: "How to set up roles and permissions",
    summary: "Create roles that decide exactly what each team member can see and do.",
    category: "settings",
    permission: "roles.view",
    keywords: ["roles", "permissions", "access", "admin", "staff", "restrict", "security", "custom role"],
    steps: [
      {
        title: "Open Roles & Permissions",
        body: "Go to Settings and click the Roles & Permissions tab. Every member holds one role, and the role decides what they can reach. Built-in roles are marked Built in.",
        image: "/help/settings/roles-1.png",
        imageAlt: "Roles and Permissions tab listing roles with member and permission counts",
      },
      {
        title: "Create a new role",
        body: "Click New role. Enter a Role name, such as Warehouse Lead, and a Description of what the role is for.",
        image: "/help/settings/roles-2.png",
        imageAlt: "New role form with Role name, Description and the permission grid",
      },
      {
        title: "Choose its permissions",
        body: "Under Permissions, tick what the role can do in each area, such as viewing products or sending campaigns. Use Select all or Clear all to change a whole area at once.\n\nHelp Centre articles for areas a role can't use are hidden from its members.",
      },
      {
        title: "Save the role",
        body: "Click Create role. Then assign it to people from User Management with Change role, or when you invite them.",
      },
      {
        title: "Edit or delete a role",
        body: "Use a role's actions menu to Edit role or Delete role. Built-in admin roles show View permissions instead, as they can't be changed.",
      },
    ],
    related: ["settings-invite-user"],
  },
  {
    slug: "settings-integrations",
    title: "How to find and manage your integrations",
    summary: "See every connected service, from payments and email to shipping, domains and sales channels.",
    category: "settings",
    permission: "integrations.view",
    keywords: ["integrations", "connect", "stripe", "email", "smtp", "transdirect", "domains", "ebay", "google", "meta"],
    steps: [
      {
        title: "Open Integrations",
        body: "Go to Settings and click the Integrations tab. Each card shows its status: Connected, Needs attention, Not connected or Configure.",
        image: "/help/settings/integrations-1.png",
        imageAlt: "Integrations tab with a card for each service",
      },
      {
        title: "Open an integration",
        body: "Click Manage (or Set up) on a card to open its settings. Click All integrations to go back to the list.",
      },
      {
        title: "Know what each one does",
        body: "Stripe Payments takes card payments. Transactional Email sends order emails from your own mailbox. Transdirect Shipping prices courier delivery by postcode. Custom Domains and Payment Link Domain control your web addresses.\n\neBay, Google Shopping, Meta and Channel Categories connect your sales channels; see the Sales channels section of the Help Centre.",
      },
    ],
    related: ["settings-stripe", "settings-email-smtp", "settings-shipping", "settings-custom-domains"],
  },
  {
    slug: "settings-stripe",
    title: "How to connect your Stripe account",
    summary: "Add your own Stripe keys and webhook so checkout, payment links and refunds use your account.",
    category: "settings",
    permission: "integrations.update",
    keywords: ["stripe", "payments", "card payments", "api key", "secret key", "publishable key", "webhook", "checkout"],
    steps: [
      {
        title: "Open Stripe Payments",
        body: "Go to Settings > Integrations and click Manage (or Set up) on Stripe Payments.",
        image: "/help/settings/stripe-1.png",
        imageAlt: "Stripe Payments settings with key fields",
      },
      {
        title: "Enter your API keys",
        body: "In your Stripe Dashboard, go to Developers > API keys. Paste the Secret key (starts sk_live_ or sk_test_) and the Publishable key (starts pk_live_).\n\nOnce connected, leave Secret key blank to keep the saved key.",
        tip: "Never share your secret key by email or chat. Paste it only into this field.",
      },
      {
        title: "Save",
        body: "Click Save changes at the top of the page. The status changes to Connected when the keys work.",
      },
      {
        title: "Add the webhook",
        body: "Copy the Webhook URL shown under Webhook. In Stripe, go to Developers > Webhooks and add it as an endpoint.\n\nPaste the whsec_… value Stripe shows into Signing secret and click Save. The card then shows Webhook connected.",
      },
    ],
    related: ["settings-payment-link-domain", "settings-integrations"],
  },
  {
    slug: "settings-email-smtp",
    title: "How to send order emails from your own mailbox",
    summary: "Connect your SMTP email so order confirmations, pickup notices and invoices come from your address.",
    category: "settings",
    permission: "integrations.update",
    keywords: ["email", "smtp", "order emails", "from address", "mailbox", "gmail", "transactional email"],
    steps: [
      {
        title: "Open Transactional Email",
        body: "Go to Settings > Integrations and click Manage (or Set up) on Transactional Email.",
        image: "/help/settings/email-1.png",
        imageAlt: "Order emails settings with SMTP fields",
      },
      {
        title: "Enter your SMTP details",
        body: "Under Order emails, enter the SMTP host and SMTP port (587 or 465 are most common), your Username and Password. Your email provider lists these; for Gmail, use an app password.\n\nOnce connected, leave Password blank to keep the saved one.",
      },
      {
        title: "Set the sender",
        body: "Set the From name customers see (defaults to your business name) and the From email (defaults to the username).",
      },
      {
        title: "Save",
        body: "Click Save changes at the top of the page. The status shows Connected once the details work.",
      },
    ],
    related: ["settings-integrations", "settings-store-details"],
  },
  {
    slug: "settings-shipping",
    title: "How to set up calculated shipping with Transdirect",
    summary: "Price courier delivery at checkout from the customer's postcode using your Transdirect account.",
    category: "settings",
    permission: "shipping.update",
    keywords: ["shipping", "freight", "courier", "transdirect", "postcode", "delivery", "calculated shipping"],
    steps: [
      {
        title: "Open Transdirect Shipping",
        body: "Go to Settings > Integrations and click Manage (or Set up) on Transdirect Shipping.",
        image: "/help/settings/shipping-1.png",
        imageAlt: "Calculated shipping settings with Transdirect fields",
      },
      {
        title: "Enter your API key",
        body: "Under Calculated shipping, paste your Transdirect API key. You'll find it in the Transdirect members area under API modules.",
      },
      {
        title: "Set where you ship from",
        body: "Enter your Ship-from postcode, Suburb and State, and choose the Pickup address type.",
      },
      {
        title: "Test and save",
        body: "Click Test connection to check the key, then click Save changes at the top of the page.\n\nProducts set to Calculated shipping are then priced at checkout using the cheapest Transdirect courier.",
      },
    ],
    related: ["settings-integrations", "settings-store-details"],
  },
  {
    slug: "settings-custom-domains",
    title: "How to connect your own domain",
    summary: "Add a domain you own, verify it with a DNS record and make it your storefront's default address.",
    category: "settings",
    permission: "integrations.view",
    keywords: ["domain", "custom domain", "dns", "verify", "website address", "url", "storefront address"],
    steps: [
      {
        title: "Open Custom Domains",
        body: "Go to Settings > Integrations and click Manage on Custom Domains.",
        image: "/help/settings/domains-1.png",
        imageAlt: "Domains settings with the domain list and Add Domain button",
      },
      {
        title: "Add your domain",
        body: "Click Add Domain, enter the Domain (for example shop.example.com) and click Add domain.",
      },
      {
        title: "Add the DNS record",
        body: "The domain shows Pending Verification with a DNS record (Host and Value). Add that record where your domain is managed, such as your registrar or DNS provider.",
      },
      {
        title: "Verify it",
        body: "Click Verify. If the record isn't found yet, wait a while and click Check again; DNS changes can take time to spread. Once found, the status changes to Verified.",
      },
      {
        title: "Make it the default",
        body: "Switch on Default for the verified domain to use it as your storefront address.",
      },
    ],
    related: ["settings-payment-link-domain", "seo-search-console"],
  },
  {
    slug: "settings-payment-link-domain",
    title: "How to choose the domain for payment links",
    summary: "Pick which web address customers see on payment links and payment pages.",
    category: "settings",
    permission: "integrations.update",
    keywords: ["payment link", "payment page", "domain", "pay link", "invoice link"],
    steps: [
      {
        title: "Open Payment Link Domain",
        body: "Go to Settings > Integrations and click Manage on Payment Link Domain.",
        image: "/help/settings/payment-domain-1.png",
        imageAlt: "Payment page address settings with the Payment domain option",
      },
      {
        title: "Choose the domain",
        body: "Under Payment page address, choose a Payment domain: Use default payment domain, or one of your verified domains. The example shows the links customers will see.",
      },
      {
        title: "Save",
        body: "Click Save changes at the top of the page.",
      },
    ],
    related: ["settings-custom-domains", "settings-stripe"],
  },
  {
    slug: "settings-notifications",
    title: "How to choose which notifications you get",
    summary: "Pick the events that appear in your notification bell and turn pop-up alerts on or off.",
    category: "settings",
    permission: "settings.view",
    keywords: ["notifications", "alerts", "bell", "pop-up", "new order", "overdue invoice"],
    steps: [
      {
        title: "Open Notifications",
        body: "Go to Settings and click the Notifications tab. These settings are just for you and don't change what your team sees.",
        image: "/help/settings/notifications-1.png",
        imageAlt: "Notifications tab with event switches and Pop-up alerts",
      },
      {
        title: "Choose what notifies you",
        body: "Under What notifies you, switch events on or off, such as Storefront orders, eBay orders, In-store orders and Overdue invoices.",
      },
      {
        title: "Choose how you're notified",
        body: "Under How you're notified, switch on Pop-up alerts to see a pop-up when a new notification arrives. The bell always updates either way.",
      },
    ],
    related: ["settings-profile"],
  },
  {
    slug: "settings-profile",
    title: "How to update your profile, password and two-factor login",
    summary: "Change your name, set a new password and turn on two-factor authentication.",
    category: "settings",
    keywords: ["profile", "password", "change password", "two-factor", "2fa", "security", "account", "name"],
    steps: [
      {
        title: "Open your profile",
        body: "Click your initials in the top-right corner and choose Profile.",
        image: "/help/settings/profile-1.png",
        imageAlt: "Profile page with Personal Information and Security Settings",
      },
      {
        title: "Update your name",
        body: "Under Personal Information, change your First Name or Last Name and click Save Changes. Your name shows on your account, in the activity log and on anything you send to customers.",
      },
      {
        title: "Turn on two-factor authentication",
        body: "Under Security Settings, switch on Two Factor Authentication to add an extra layer of security when you sign in.",
      },
      {
        title: "Change your password",
        body: "Click Change Password (in Security Settings or the side menu). Enter your Current Password, then your New Password twice, and click Update Password. You stay signed in on this device.",
        image: "/help/settings/profile-2.png",
        imageAlt: "Change Password form with current, new and confirm password fields",
      },
    ],
    related: ["settings-notifications", "settings-invite-user"],
  },
];
