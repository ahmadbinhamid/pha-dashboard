import { Navigate } from "react-router-dom";
import { FullPageSpinner } from "@/components/shared/FullPageSpinner";
import { useAuth } from "@/context/auth";

export function GuestRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <FullPageSpinner />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
