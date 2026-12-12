import { PauseCircle } from "lucide-react";
import { AuthCardLayout } from "@/components/auth/AuthCardLayout";
import { CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/auth";

// The organisation itself is suspended or archived by the platform.
export function OrganisationUnavailableState() {
  const { logout } = useAuth();

  return (
    <AuthCardLayout>
      <CardContent className="flex flex-col items-center gap-4 pb-8">
        <EmptyState
          icon={PauseCircle}
          title="This organisation is suspended"
          description="Your organisation's account is paused, so its dashboard and store are offline. Contact support to restore access."
          className="pb-0"
        />
        <Button variant="outline" onClick={logout}>
          Sign out
        </Button>
      </CardContent>
    </AuthCardLayout>
  );
}
