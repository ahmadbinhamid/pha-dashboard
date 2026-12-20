import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppProviders } from "@/components/providers/AppProviders";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { GuestRoute } from "@/components/auth/GuestRoute";
import { RequirePermission } from "@/components/auth/RequirePermission";
import { CAMPAIGNS_PAGE_PERMISSIONS } from "@/config/campaigns";
import { PERMISSIONS } from "@/config/permissions";
import { ErpLayout } from "@/components/layouts/ErpLayout";

// Auth pages
import LoginPage from "@/pages/LoginPage";
// Only imported by the commented-out /register route below.
// import RegisterPage from "@/pages/RegisterPage";
import ForgotPasswordPage from "@/pages/ForgotPasswordPage";
import ResetPasswordPage from "@/pages/ResetPasswordPage";
import SetPasswordPage from "@/pages/SetPasswordPage";

// ERP pages
import DashboardPage from "@/pages/erp/DashboardPage";
import ProductsPage from "@/pages/erp/ProductsPage";
import ProductCreatePage from "@/pages/erp/ProductCreatePage";
import ProductEditPage from "@/pages/erp/ProductEditPage";
import ChannelSyncPage from "@/pages/erp/ChannelSyncPage";
import CategoriesPage from "@/pages/erp/CategoriesPage";
import InventoryPage from "@/pages/erp/InventoryPage";
import CustomersPage from "@/pages/erp/CustomersPage";
import CustomerDetailPage from "@/pages/erp/CustomerDetailPage";
import BusinessesPage from "@/pages/erp/BusinessesPage";
import BusinessDetailPage from "@/pages/erp/BusinessDetailPage";
import OrdersPage from "@/pages/erp/OrdersPage";
import OrderDetailPage from "@/pages/erp/OrderDetailPage";
import CreateOrderPage from "@/pages/erp/CreateOrderPage";
import PaymentsPage from "@/pages/erp/PaymentsPage";
import ReportsPage from "@/pages/erp/ReportsPage";
import HelpCenterPage from "@/pages/erp/HelpCenterPage";
import HelpArticlePage from "@/pages/erp/HelpArticlePage";
import ListingCreatePage from "@/pages/erp/ListingCreatePage";
import ListingEditPage from "@/pages/erp/ListingEditPage";
import TagManagerPage from "@/pages/erp/TagManagerPage";
import ActivityLogPage from "@/pages/erp/ActivityLogPage";
import ProfilePage from "@/pages/erp/ProfilePage";
import SettingsPage from "@/pages/erp/SettingsPage";
import StorefrontPage from "@/pages/erp/StorefrontPage";
import CampaignsPage from "@/pages/erp/CampaignsPage";
import SeoPage from "@/pages/erp/SeoPage";
import MessagesPage from "@/pages/erp/MessagesPage";
import ArticleEditorPage from "@/pages/erp/ArticleEditorPage";
import ContentPageEditorPage from "@/pages/erp/ContentPageEditorPage";
import CampaignEditorPage from "@/pages/erp/CampaignEditorPage";
import FollowUpEditorPage from "@/pages/erp/FollowUpEditorPage";
import AutomationEditorPage from "@/pages/erp/AutomationEditorPage";
import DiscountEditorPage from "@/pages/erp/DiscountEditorPage";
import InvitePage from "@/pages/InvitePage";
import OnboardingPage from "@/pages/OnboardingPage";
import ImpersonatePage from "@/pages/ImpersonatePage";
import ImpersonationEndedPage from "@/pages/ImpersonationEndedPage";
import { IMPERSONATION_ENDED_PATH } from "@/config/impersonation";
import PayOrderPage from "@/pages/PayOrderPage";
import { DocumentTitle } from "@/components/shared/DocumentTitle";

export default function App() {
  return (
    <BrowserRouter>
      <AppProviders>
        <DocumentTitle />
        <Routes>
          {/* Public: order id + guest token only, shared by every tenant's pay links. */}
          <Route path="/pay/:orderId" element={<PayOrderPage />} />

          {/* Not behind GuestRoute: signed-in users accept, new users sign up. */}
          <Route path="/invite" element={<InvitePage />} />
          {/* Admin-added members set their first password here. */}
          <Route path="/set-password" element={<SetPasswordPage />} />
          {/* Prospective dealers, from the onboarding email; no account yet. */}
          <Route path="/onboarding" element={<OnboardingPage />} />
          {/* Super admin console entry; the token arrives in the fragment. */}
          <Route path="/impersonate" element={<ImpersonatePage />} />
          <Route path={IMPERSONATION_ENDED_PATH} element={<ImpersonationEndedPage />} />

          <Route
            path="/login"
            element={
              <GuestRoute>
                <LoginPage />
              </GuestRoute>
            }
          />

          {/* Self-signup disabled (invite-only), kept for a one-line re-enable.
          <Route
            path="/register"
            element={
              <GuestRoute>
                <RegisterPage />
              </GuestRoute>
            }
          />
          */}

          <Route
            path="/auth/forgot-password"
            element={
              <GuestRoute>
                <ForgotPasswordPage />
              </GuestRoute>
            }
          />

          <Route path="/auth/reset-password" element={<ResetPasswordPage />} />

          <Route
            element={
              <ProtectedRoute>
                <ErpLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<RequirePermission permission={PERMISSIONS.dashboard.view}><DashboardPage /></RequirePermission>} />
            {/* Old /dashboard URL, redirected for existing bookmarks. */}
            <Route path="/dashboard" element={<Navigate to="/" replace />} />
            <Route path="/products" element={<RequirePermission permission={PERMISSIONS.products.view}><ProductsPage /></RequirePermission>} />
            {/* Old /catalogue URL, redirected for existing bookmarks. */}
            <Route path="/catalogue" element={<Navigate to="/products" replace />} />
            <Route path="/products/new" element={<RequirePermission permission={PERMISSIONS.products.create}><ProductCreatePage /></RequirePermission>} />
            <Route path="/products/:slug/edit" element={<RequirePermission permission={PERMISSIONS.products.view}><ProductEditPage /></RequirePermission>} />
            <Route path="/channel-sync" element={<RequirePermission permission={PERMISSIONS.listings.view}><ChannelSyncPage /></RequirePermission>} />
            <Route path="/listings" element={<Navigate to="/channel-sync" replace />} />
            <Route path="/categories" element={<RequirePermission permission={PERMISSIONS.categories.view}><CategoriesPage /></RequirePermission>} />
            <Route path="/inventory" element={<RequirePermission permission={PERMISSIONS.inventory.view}><InventoryPage /></RequirePermission>} />
            <Route path="/tags" element={<RequirePermission permission={PERMISSIONS.tags.view}><TagManagerPage /></RequirePermission>} />
            <Route path="/customers" element={<RequirePermission permission={PERMISSIONS.customers.view}><CustomersPage /></RequirePermission>} />
            <Route path="/customers/:id" element={<RequirePermission permission={PERMISSIONS.customers.view}><CustomerDetailPage /></RequirePermission>} />
            <Route path="/businesses" element={<RequirePermission permission={PERMISSIONS.businesses.view}><BusinessesPage /></RequirePermission>} />
            <Route path="/businesses/:id" element={<RequirePermission permission={PERMISSIONS.businesses.view}><BusinessDetailPage /></RequirePermission>} />
            <Route path="/create-order" element={<RequirePermission permission={PERMISSIONS.orders.create}><CreateOrderPage /></RequirePermission>} />
            <Route path="/orders" element={<RequirePermission permission={PERMISSIONS.orders.view}><OrdersPage /></RequirePermission>} />
            <Route path="/orders/:id" element={<RequirePermission permission={PERMISSIONS.orders.view}><OrderDetailPage /></RequirePermission>} />
            <Route path="/payments" element={<RequirePermission permission={PERMISSIONS.payments.view}><PaymentsPage /></RequirePermission>} />
            {/* Discounts moved under Storefront. */}
            <Route path="/discounts" element={<Navigate to="/storefront?tab=discounts" replace />} />
            <Route path="/storefront/discounts/new" element={<RequirePermission permission={PERMISSIONS.discounts.create}><DiscountEditorPage /></RequirePermission>} />
            <Route path="/storefront/discounts/:id" element={<RequirePermission permission={PERMISSIONS.discounts.view}><DiscountEditorPage /></RequirePermission>} />
            <Route path="/storefront" element={<RequirePermission permission={PERMISSIONS.storefront.view}><StorefrontPage /></RequirePermission>} />
            <Route path="/messages" element={<RequirePermission permission={PERMISSIONS.messages.view}><MessagesPage /></RequirePermission>} />
            <Route path="/seo" element={<RequirePermission permission={PERMISSIONS.seo.view}><SeoPage /></RequirePermission>} />
            <Route path="/seo/articles/new" element={<RequirePermission permission={PERMISSIONS.seo.create}><ArticleEditorPage /></RequirePermission>} />
            <Route path="/seo/articles/:id" element={<RequirePermission permission={PERMISSIONS.seo.view}><ArticleEditorPage /></RequirePermission>} />
            <Route path="/seo/pages/new" element={<RequirePermission permission={PERMISSIONS.seo.create}><ContentPageEditorPage /></RequirePermission>} />
            <Route path="/seo/pages/:id" element={<RequirePermission permission={PERMISSIONS.seo.view}><ContentPageEditorPage /></RequirePermission>} />
            <Route path="/campaigns" element={<RequirePermission permission={CAMPAIGNS_PAGE_PERMISSIONS}><CampaignsPage /></RequirePermission>} />
            <Route path="/campaigns/follow-ups/new" element={<RequirePermission permission={PERMISSIONS.followUps.create}><FollowUpEditorPage /></RequirePermission>} />
            <Route path="/campaigns/follow-ups/:id" element={<RequirePermission permission={PERMISSIONS.followUps.view}><FollowUpEditorPage /></RequirePermission>} />
            <Route path="/campaigns/automations/:kind" element={<RequirePermission permission={PERMISSIONS.automations.view}><AutomationEditorPage /></RequirePermission>} />
            <Route path="/campaigns/new" element={<RequirePermission permission={PERMISSIONS.campaigns.create}><CampaignEditorPage /></RequirePermission>} />
            <Route path="/campaigns/:id" element={<RequirePermission permission={PERMISSIONS.campaigns.view}><CampaignEditorPage /></RequirePermission>} />
            <Route path="/reports" element={<RequirePermission permission={PERMISSIONS.reports.view}><ReportsPage /></RequirePermission>} />
            <Route path="/listings/new" element={<RequirePermission permission={PERMISSIONS.listings.create}><ListingCreatePage /></RequirePermission>} />
            <Route path="/listings/:id/edit" element={<RequirePermission permission={PERMISSIONS.listings.update}><ListingEditPage /></RequirePermission>} />
            <Route path="/activity-log" element={<RequirePermission permission={PERMISSIONS.activity.view}><ActivityLogPage /></RequirePermission>} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/help" element={<HelpCenterPage />} />
            <Route path="/help/:slug" element={<HelpArticlePage />} />

            {/* URL-driven settings tabs, pre-redesign URLs redirect to their new tab. */}
            <Route path="/settings" element={<Navigate to="/settings/store" replace />} />
            <Route path="/settings/business-info" element={<Navigate to="/settings/store/general" replace />} />
            <Route path="/settings/payment-account" element={<Navigate to="/settings/integrations/stripe" replace />} />
            <Route path="/settings/payment-settings" element={<Navigate to="/settings/integrations/payment-links" replace />} />
            <Route path="/settings/email" element={<Navigate to="/settings/integrations/email" replace />} />
            <Route path="/settings/ebay" element={<Navigate to="/settings/integrations/ebay" replace />} />
            <Route path="/settings/google" element={<Navigate to="/settings/integrations/google" replace />} />
            <Route path="/settings/domains" element={<Navigate to="/settings/integrations/domains" replace />} />
            <Route path="/settings/:tab" element={<SettingsPage />} />
            <Route path="/settings/:tab/:section" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AppProviders>
    </BrowserRouter>
  );
}
