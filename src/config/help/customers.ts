import type { HelpArticle } from "@/types/help";

export const CUSTOMER_ARTICLES: HelpArticle[] = [
  {
    slug: "add-a-customer",
    title: "How to add a customer",
    summary: "Create a customer record with contact details and addresses for invoicing.",
    category: "customers",
    permission: "customers.create",
    keywords: ["new customer", "add customer", "create customer", "walk-in", "contact"],
    steps: [
      {
        title: "Open Customers",
        body: "Click Customers in the sidebar, then click New Customer at the top right.",
        image: "/help/customers/add-customer-1.png",
        imageAlt: "Customers page with the New Customer button",
      },
      {
        title: "Enter their details",
        body: "Type the customer's Name (required), and their Email and Phone if you have them. An email is needed to send invoices and payment links.",
        image: "/help/customers/add-customer-2.png",
        imageAlt: "New customer window",
      },
      {
        title: "Link a business (optional)",
        body: "If they buy on behalf of a business, pick it in the Business field, or type a new name in \"Search or add a business…\" to create it. Leave it as No business for private customers.",
        tip: "Each representative of a business is a separate customer, and they may share an email.",
      },
      {
        title: "Add their addresses",
        body: "Fill in the Shipping address. Tick \"Use a different billing address\" if invoices should go somewhere else.",
      },
      {
        title: "Save",
        body: "Click Create customer. They can now be picked when you create an order.",
        tip: "You can also add a customer mid-sale with + New customer on the Create Order screen.",
      },
    ],
    related: ["find-a-customer", "create-a-business", "create-an-order"],
  },
  {
    slug: "find-a-customer",
    title: "How to find a customer",
    summary: "Search your customer list and see who owes money at a glance.",
    category: "customers",
    permission: "customers.view",
    keywords: ["search customers", "customer list", "storefront customers", "online account", "outstanding", "unpaid invoices"],
    steps: [
      {
        title: "Open Customers",
        body: "Click Customers in the sidebar. The cards at the top show Total Customers, Online Accounts, Unpaid Invoices (customers with money owing) and New This Month.",
        image: "/help/customers/find-customer-1.png",
        imageAlt: "Customers page with stat cards and the customer table",
      },
      {
        title: "Search",
        body: "Type in \"Search name, business, email, phone…\". The list shows each customer's Phone, number of Orders, Outstanding amount, Account type and Created date.",
      },
      {
        title: "Include website customers",
        body: "Customers who signed up on your online store are hidden by default. Turn on Storefront customers to include them.",
      },
      {
        title: "Understand the Account badge",
        body: "Online Account: can sign in to your storefront.\n\nWebsite: came from the online store without an account.\n\nWalk-in: added by your team in the dashboard.\n\nA Subscribed badge means they've opted in to marketing emails.",
      },
      {
        title: "Open the customer",
        body: "Click a row to open the customer's page.",
      },
    ],
    related: ["view-customer-details", "add-a-customer"],
  },
  {
    slug: "view-customer-details",
    title: "How to view a customer's orders and invoices",
    summary: "Use the customer page to see their order history, unpaid invoices and contact details.",
    category: "customers",
    permission: "customers.view",
    keywords: ["customer details", "order history", "outstanding invoices", "customer profile", "unpaid"],
    steps: [
      {
        title: "Open the customer",
        body: "Go to Customers and click the customer. The header shows their name, account badge, business (if any) and when they became a customer.",
        image: "/help/customers/customer-details-1.png",
        imageAlt: "Customer detail page with Order History and contact cards",
      },
      {
        title: "Check their Order History",
        body: "Order History lists every order with its Invoice #, Channel, Status, Total and Date. Click an order to open it.",
      },
      {
        title: "Check what they owe",
        body: "Outstanding Invoices lists orders still awaiting payment, with the total in red. Click one to open it and record a payment or send a payment link.",
      },
      {
        title: "Check contact and address details",
        body: "On the right are the Contact, Shipping address, Billing address and Summary cards. If they belong to a business, the Business card links to it and lists the other representatives.",
      },
    ],
    related: ["edit-or-delete-a-customer", "record-a-payment", "send-a-payment-link"],
  },
  {
    slug: "edit-or-delete-a-customer",
    title: "How to edit or delete a customer",
    summary: "Update a customer's details, or permanently remove their record.",
    category: "customers",
    permission: "customers.update",
    keywords: ["edit customer", "update customer", "change email", "change address", "delete customer", "remove customer"],
    steps: [
      {
        title: "Edit from the list or their page",
        body: "On Customers, click the pencil button in the customer's row. Or open the customer and click Edit at the top right.",
      },
      {
        title: "Update and save",
        body: "In Edit customer, change the Name, Business, Email, Phone or addresses, then click Save changes.",
        tip: "This updates the customer record. To change the details on an existing invoice, edit the order instead.",
      },
      {
        title: "Delete a customer",
        body: "Click Delete on the customer's page (or the bin button in their row). Read the warning, then click Delete to confirm.\n\nThis is permanent and can't be undone, so only delete records created by mistake. You'll need the delete customers permission.",
      },
    ],
    related: ["view-customer-details", "edit-an-order"],
  },
  {
    slug: "create-a-business",
    title: "How to set up a business account",
    summary: "Group a trade customer's representatives under one business with account terms.",
    category: "customers",
    permission: "customers.create",
    keywords: ["business", "trade account", "company", "account terms", "30-day account", "credit terms", "wholesale"],
    steps: [
      {
        title: "Open Businesses",
        body: "Click Businesses in the sidebar, then click New Business.",
        image: "/help/customers/business-1.png",
        imageAlt: "Businesses page with the New Business button",
      },
      {
        title: "Name the business and set terms",
        body: "Enter the Business name. Choose Account terms: None (due on receipt), 7-day account, 14-day account or 30-day account. Terms set the invoice due date on this business's orders.",
        image: "/help/customers/business-2.png",
        imageAlt: "New business window with Account terms and Representatives",
      },
      {
        title: "Add representatives",
        body: "Under Representatives, enter each person's name, Email and Phone. Click Add representative for more. Each one becomes a separate customer you can pick on an order.",
      },
      {
        title: "Create it",
        body: "Click Create business.",
        tip: "Account invoices that pass their due date while still unpaid are flagged Overdue on the Orders page.",
      },
    ],
    related: ["manage-business-representatives", "edit-or-delete-a-business", "find-and-filter-orders"],
  },
  {
    slug: "manage-business-representatives",
    title: "How to link customers to a business",
    summary: "Add new or existing customers as representatives of a business, or remove them.",
    category: "customers",
    permission: "customers.update",
    keywords: ["representative", "rep", "link customer", "business contacts", "move customer"],
    steps: [
      {
        title: "Open the business",
        body: "Go to Businesses and click the business. Representatives lists everyone who can be invoiced for it.",
        image: "/help/customers/representatives-1.png",
        imageAlt: "Business page with the Representatives table",
      },
      {
        title: "Add a representative",
        body: "Click Add representative. Choose Existing customer to link someone already on file, or New customer to create a new rep for this business.",
        image: "/help/customers/representatives-2.png",
        imageAlt: "Add representative menu with Existing customer and New customer",
      },
      {
        title: "Link an existing customer",
        body: "In Add existing customer, pick the Customer and click Add to business. If they already belong to another business, the button reads Move here. Their past invoices are unchanged.",
      },
      {
        title: "Remove a representative",
        body: "Click the remove button on their row, then Remove. They stay a customer, just no longer under this business.",
        tip: "You can also link a customer from their own Edit customer window using the Business field.",
      },
    ],
    related: ["create-a-business", "edit-or-delete-a-business"],
  },
  {
    slug: "edit-or-delete-a-business",
    title: "How to edit or delete a business",
    summary: "Rename a business, change its account terms, or remove it.",
    category: "customers",
    permission: "customers.update",
    keywords: ["edit business", "account terms", "rename business", "delete business"],
    steps: [
      {
        title: "Edit the business",
        body: "Open the business and click Edit. Change the Business name or Account terms and click Save changes. Past invoices keep the name and terms they were issued under.",
        image: "/help/customers/edit-business-1.png",
        imageAlt: "Edit business window",
      },
      {
        title: "Delete the business",
        body: "Click Delete on the business page. A business with representatives can't be deleted, so remove or move its representatives first, then confirm with Delete.",
      },
    ],
    related: ["manage-business-representatives", "create-a-business"],
  },
  {
    slug: "email-product-details-to-a-customer",
    title: "How to email part details and photos to a customer",
    summary: "Send a product's title, SKU and all its images to a customer's inbox.",
    category: "customers",
    permission: "products.view",
    keywords: ["send product", "email photos", "part images", "product info", "quote", "send email"],
    steps: [
      {
        title: "Open the product",
        body: "Go to Products and open the part you want to send.",
      },
      {
        title: "Choose Send email",
        body: "Next to Add to Cart at the top of the product page, click the small arrow and choose Send email.",
      },
      {
        title: "Enter the recipient",
        body: "In Send product by email, type the Recipient name and Recipient email.",
      },
      {
        title: "Send",
        body: "Click Send Email. The customer receives the product's title and SKU with every product image attached.",
      },
    ],
    related: ["send-documents-to-a-customer", "create-an-order"],
  },
  {
    slug: "send-documents-to-a-customer",
    title: "How to send invoices and links to a customer",
    summary: "Find the right place to email a customer an invoice, payment link, tracking or part photos.",
    category: "customers",
    keywords: ["email customer", "send invoice", "send link", "contact customer", "send tracking"],
    steps: [
      {
        title: "Make sure they have an email",
        body: "Open the customer and check the Contact card. If there's no email, click Edit and add one. Emails to the customer about an order use the email on that order, which you can change with Edit on the order's Customer & Addresses card.",
      },
      {
        title: "Invoices and receipts",
        body: "Open the order, click Actions, then Send Email. See \"How to email an invoice to a customer\".",
      },
      {
        title: "Payment links",
        body: "On an unpaid order, click Send Payment Link in the Payment card. See \"How to send a payment link\".",
      },
      {
        title: "Shipping and tracking",
        body: "For online store delivery orders, Send Email marks the order shipped and emails tracking. See \"How to mark an order as shipped and add tracking\".",
      },
      {
        title: "Part details and photos",
        body: "From a product page, use Send email next to Add to Cart. See \"How to email part details and photos to a customer\".",
      },
    ],
    related: ["email-an-invoice", "send-a-payment-link", "mark-an-order-as-shipped", "email-product-details-to-a-customer"],
  },
];
