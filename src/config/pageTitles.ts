import { matchPath } from "react-router-dom";
import { APP_NAME } from "@/components/branding/AppLogoMark";
import { findSettingsTab } from "@/config/settingsTabs";

// Most specific first: matchPath takes the first pattern that fits.
const PAGE_TITLES: ReadonlyArray<{ path: string; title: string }> = [
  { path: "/login", title: "Sign in" },
  { path: "/auth/forgot-password", title: "Forgot password" },
  { path: "/auth/reset-password", title: "Reset password" },
  { path: "/set-password", title: "Set password" },
  { path: "/invite", title: "Accept invite" },
  { path: "/pay/:orderId", title: "Pay order" },
  { path: "/", title: "Home" },
  { path: "/products/new", title: "New product" },
  { path: "/products/:slug/edit", title: "Edit product" },
  { path: "/products", title: "Products" },
  { path: "/channel-sync", title: "Channel sync" },
  { path: "/listings/new", title: "New listing" },
  { path: "/listings/:id/edit", title: "Edit listing" },
  { path: "/categories", title: "Categories" },
  { path: "/inventory", title: "Inventory" },
  { path: "/tags", title: "Tags" },
  { path: "/customers/:id", title: "Customer" },
  { path: "/customers", title: "Customers" },
  { path: "/businesses/:id", title: "Business" },
  { path: "/businesses", title: "Businesses" },
  { path: "/create-order", title: "New order" },
  { path: "/orders/:id", title: "Order" },
  { path: "/orders", title: "Orders" },
  { path: "/payments", title: "Payments" },
  { path: "/storefront/discounts/new", title: "New discount" },
  { path: "/storefront/discounts/:id", title: "Discount" },
  { path: "/storefront", title: "Storefront" },
  { path: "/seo/articles/new", title: "New article" },
  { path: "/seo/articles/:id", title: "Article" },
  { path: "/seo/pages/new", title: "New page" },
  { path: "/seo/pages/:id", title: "Page" },
  { path: "/seo", title: "SEO" },
  { path: "/campaigns/follow-ups/new", title: "New follow-up" },
  { path: "/campaigns/follow-ups/:id", title: "Follow-up" },
  { path: "/campaigns/automations/:kind", title: "Automation" },
  { path: "/campaigns/new", title: "New campaign" },
  { path: "/campaigns/:id", title: "Campaign" },
  { path: "/campaigns", title: "Campaigns" },
  { path: "/reports", title: "Reports" },
  { path: "/activity-log", title: "Activity log" },
  { path: "/profile", title: "Profile" },
  { path: "/help/:slug", title: "Help article" },
  { path: "/help", title: "Help center" },
];

function settingsTitle(pathname: string): string | null {
  const match = matchPath("/settings/:tab/*", pathname);
  if (!match) return null;
  const tab = findSettingsTab(match.params.tab);
  return tab ? `${tab.label} · Settings` : "Settings";
}

/** Browser-tab title for a path, e.g. "Sign in | Parts Manager". */
export function pageTitleFor(pathname: string): string {
  const title =
    settingsTitle(pathname) ??
    PAGE_TITLES.find(({ path }) => matchPath(path, pathname))?.title;
  return title ? `${title} | ${APP_NAME}` : APP_NAME;
}
