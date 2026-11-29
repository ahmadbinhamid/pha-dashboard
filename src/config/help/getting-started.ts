import type { HelpArticle } from "@/types/help";

export const GETTING_STARTED_ARTICLES: HelpArticle[] = [
  {
    slug: "find-your-way-around",
    title: "How to find your way around Parts Manager",
    summary: "Learn the sidebar, the top bar and where each part of the dashboard lives.",
    category: "getting-started",
    keywords: ["navigation", "sidebar", "menu", "top bar", "layout", "collapse", "pages"],
    steps: [
      {
        title: "Use the sidebar to move between sections",
        body: "The sidebar on the left lists every section you can open: Dashboard, Products, Categories, Inventory, Tag manager, Customers, Businesses, Orders, Payments, Storefront, SEO & Content, Campaigns, Reports, Channel sync, Activity Log, Settings and Help Centre.\n\nClick a name to open that page. The page you're on is highlighted.",
        image: "/help/getting-started/navigation-sidebar.png",
        imageAlt: "Dashboard with the sidebar listing every section on the left",
        tip: "You only see the sections your role allows. If a section is missing, ask your store admin for access.",
      },
      {
        title: "Collapse the sidebar for more room",
        body: "Click the small square button on the edge of the sidebar, beside the store name, to shrink the sidebar to icons only. Click it again to expand it.\n\nHover over an icon to see the section's name while the sidebar is collapsed. Parts Manager remembers your choice on this computer.",
      },
      {
        title: "Open the menu on a phone or tablet",
        body: "On a narrow screen the sidebar is hidden. Tap the menu button (three lines) at the top left of the screen to open it, then tap a section.",
      },
      {
        title: "Use the top bar",
        body: "The bar across the top of every page holds:\n\nSearch… opens the global search (see “How to search everything with ⌘K”).\n\nThe cart icon opens Create Order, and shows how many items are in the order you're building.\n\nThe bell shows your notifications.\n\nYour initials open your account menu.",
      },
    ],
    related: ["search-everything", "check-notifications", "use-account-menu"],
  },
  {
    slug: "search-everything",
    title: "How to search everything with ⌘K",
    summary: "Jump straight to any page, product, order or customer from anywhere in the dashboard.",
    category: "getting-started",
    keywords: ["search", "global search", "command palette", "cmd k", "ctrl k", "find", "sku", "shortcut"],
    steps: [
      {
        title: "Open the search",
        body: "Click Search… in the top bar, or press ⌘K on a Mac (Ctrl+K on Windows) from any page.\n\nWith nothing typed, you'll see two shortcuts: Browse Products and View All Orders.",
      },
      {
        title: "Type what you're looking for",
        body: "Type a product title, SKU, order number, customer name or page name. Results appear after a moment, grouped under Pages, Products, Orders and Customers.\n\nProduct results show the SKU, category, price and stock level. Order results show the customer, total and fulfilment status.",
        image: "/help/getting-started/global-search.png",
        imageAlt: "Search window showing product and order results",
      },
      {
        title: "Open a result",
        body: "Click a result, or use the Up and Down arrow keys to highlight one and press Enter. The search closes and the product, order, customer or page opens.\n\nPress ESC to close the search without opening anything.",
        tip: "You only get results for areas you have access to, e.g. no orders if your role can't view orders.",
      },
    ],
    related: ["find-your-way-around", "search-filter-products"],
  },
  {
    slug: "check-notifications",
    title: "How to check your notifications",
    summary: "See new orders and overdue invoices, and mark them as read.",
    category: "getting-started",
    keywords: ["notifications", "bell", "alerts", "unread", "new order", "invoice overdue", "mark all read"],
    steps: [
      {
        title: "Open the notification bell",
        body: "Click the bell in the top bar. The orange number on the bell is how many notifications you haven't read yet.",
        image: "/help/getting-started/notifications.png",
        imageAlt: "Notifications panel open from the bell, with All, Orders and Invoices tabs",
      },
      {
        title: "Filter by type",
        body: "Use the tabs at the top of the panel to switch between All, Orders and Invoices. Each tab shows its own unread count.",
      },
      {
        title: "Open a notification",
        body: "Click a notification to open the order it's about. It's marked as read automatically.",
      },
      {
        title: "Mark everything as read",
        body: "Click Mark all read at the top right of the panel to clear the unread count for the tab you're on.",
      },
      {
        title: "Choose which notifications you get",
        body: "Click Notification settings at the bottom of the panel to choose which events notify you.",
      },
    ],
    related: ["find-your-way-around", "read-the-dashboard"],
  },
  {
    slug: "use-account-menu",
    title: "How to use your account menu",
    summary: "Switch between light and dark mode, open your profile or settings, and log out.",
    category: "getting-started",
    keywords: ["account", "profile", "avatar", "theme", "dark mode", "light mode", "log out", "logout", "sign out"],
    steps: [
      {
        title: "Open the account menu",
        body: "Click your initials at the top right of the screen. The menu shows your name and email address.",
        image: "/help/getting-started/user-menu.png",
        imageAlt: "Account menu with theme switch, Profile, Settings and Logout",
      },
      {
        title: "Switch between light and dark mode",
        body: "Under Theme, click Light or Dark. The change applies straight away.",
      },
      {
        title: "Open your profile or settings",
        body: "Click Profile to update your own name and password. Click Settings to open the store settings.",
      },
      {
        title: "Log out",
        body: "Click Logout at the bottom of the menu. Always log out on a shared counter computer at the end of your shift.",
      },
    ],
    related: ["update-your-profile", "find-your-way-around"],
  },
  {
    slug: "update-your-profile",
    title: "How to update your name and password",
    summary: "Change the name shown on your account, set a new password and turn on two-factor authentication.",
    category: "getting-started",
    keywords: ["profile", "name", "password", "change password", "two factor", "2fa", "security", "account"],
    steps: [
      {
        title: "Open your profile",
        body: "Click your initials at the top right, then click Profile.",
        image: "/help/getting-started/profile.png",
        imageAlt: "Profile page with Personal Information and Security Settings",
      },
      {
        title: "Update your name",
        body: "Under Personal Information, edit First Name and Last Name, then click Save Changes.\n\nYour name appears in the activity log and on anything you send to customers. Your Email Address can't be changed here.",
      },
      {
        title: "Change your password",
        body: "Click Change Password, either in the menu on the left or under Security Settings.\n\nEnter your Current Password, then type your New Password and enter it again in Confirm Password. Click Update Password. You'll stay signed in on this computer.",
        image: "/help/getting-started/change-password.png",
        imageAlt: "Change Password form with current, new and confirm password fields",
      },
      {
        title: "Turn on two-factor authentication",
        body: "Under Security Settings, switch on Two Factor Authentication to add an extra layer of security when you sign in.",
      },
    ],
    related: ["use-account-menu"],
  },
  {
    slug: "read-the-dashboard",
    title: "How to read the Dashboard",
    summary: "Understand the stat cards, sales charts, channel health and low stock alerts on the Dashboard.",
    category: "getting-started",
    permission: "dashboard.view",
    keywords: ["dashboard", "overview", "home", "revenue", "stats", "low stock", "pending orders", "sync", "charts", "reorder"],
    steps: [
      {
        title: "Check the four stat cards",
        body: "The cards at the top show:\n\nTotal Inventory Value: what your stock is worth across all locations.\n\nLow Stock Items: how many products are running low.\n\nPending Orders: orders still waiting to be packed.\n\nSync Stability: how healthy your sales channel syncs are.\n\nClick any card to jump to the matching page, e.g. Pending Orders opens the orders list filtered to pending.",
        image: "/help/getting-started/dashboard-overview.png",
        imageAlt: "Dashboard with stat cards and the revenue chart",
      },
      {
        title: "Pick a date range",
        body: "Use the date button at the top right to choose 7D, 14D, 30D or 90D, or pick a start and end date on the calendar and click Apply. The charts below update to match.\n\nClick the refresh button beside it to reload the figures now. They also refresh on their own every few minutes.",
        image: "/help/getting-started/dashboard-date-range.png",
        imageAlt: "Date range picker open with 7D, 14D, 30D and 90D presets",
      },
      {
        title: "Read the sales charts",
        body: "Revenue Trends & Channel Analytics shows Period Revenue, Daily Average and Peak Day. Switch between Total and Channels to compare sales by channel.\n\nOrder Volume & Fulfillment shows Total Orders, Total Revenue and Shipped Items for each day.",
      },
      {
        title: "Check your sales channels",
        body: "Sales Channels lists each connected channel, its status and when it last synced. A channel showing Not connected has no listings yet.",
      },
      {
        title: "Watch recent activity and low stock",
        body: "Recent Activity shows the latest changes made by your team; click View all for the full log.\n\nLow Stock Alert lists products that need restocking. Click View inventory to open the Inventory page.",
        image: "/help/getting-started/dashboard-low-stock.png",
        imageAlt: "Recent Activity and Low Stock Alert cards",
      },
      {
        title: "Record stock you've received",
        body: "When new stock arrives for a product in Low Stock Alert, click Reorder beside it. In Record Reorder, enter the Quantity received and click Add Stock.",
        tip: "Add Stock changes your stock levels straight away, so only use it once the parts are on the shelf.",
      },
    ],
    related: ["view-stock-levels", "find-your-way-around"],
  },
  {
    slug: "use-the-help-centre",
    title: "How to use the Help Centre",
    summary: "Find step-by-step guides for any task and search them by keyword.",
    category: "getting-started",
    keywords: ["help", "help centre", "guides", "support", "how to", "search help", "articles"],
    steps: [
      {
        title: "Open the Help Centre",
        body: "Click Help Centre at the bottom of the sidebar. Guides are grouped by area, such as Products & inventory and Orders, invoices & payments.",
        image: "/help/getting-started/help-centre.png",
        imageAlt: "Help Centre page with guides grouped by section",
        tip: "You only see guides for the parts of Parts Manager your role can use.",
      },
      {
        title: "Search for a guide",
        body: "Type a few words in the search box at the top, e.g. “send invoice” or “print tag”. The list filters as you type and shows how many articles were found.",
        image: "/help/getting-started/help-search.png",
        imageAlt: "Help Centre search results for the word invoice",
      },
      {
        title: "Follow the steps",
        body: "Click a guide to open it. Work through the numbered steps in order; screenshots show what you should see.",
      },
      {
        title: "Go back or keep reading",
        body: "Related articles at the bottom of a guide suggest what to read next. Click Help Centre in the breadcrumb at the top to return to the list; your search is kept.",
      },
    ],
    related: ["find-your-way-around"],
  },
];
