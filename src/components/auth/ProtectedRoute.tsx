import { Navigate, useLocation } from "react-router-dom";
import { FullPageSpinner } from "@/components/shared/FullPageSpinner";
import { useAuth } from "@/context/auth";
import { useMyAccess } from "@/hooks/useMyAccess";
import { NoOrganisationState } from "@/components/auth/NoOrganisationState";
import { OrganisationUnavailableState } from "@/components/auth/OrganisationUnavailableState";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const { isLoading: accessLoading, hasOrganisation, isOrganisationUnavailable } = useMyAccess({
    enabled: isAuthenticated,
  });
  const location = useLocation();

  // Waits for permissions too, so the nav and page guards render once, complete.
  if (isLoading || (isAuthenticated && accessLoading)) {
    return <FullPageSpinner />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (isOrganisationUnavailable) return <OrganisationUnavailableState />;
  if (!hasOrganisation) return <NoOrganisationState />;

  return <>{children}</>;
}
