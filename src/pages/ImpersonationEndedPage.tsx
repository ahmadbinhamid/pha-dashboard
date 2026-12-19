import { useEffect } from "react";
import { LogOut } from "lucide-react";
import { AuthCardLayout } from "@/components/auth/AuthCardLayout";
import { CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/auth";

// Where a closed, expired or revoked impersonation lands.
export default function ImpersonationEndedPage() {
  const { isImpersonating, leaveImpersonation } = useAuth();

  useEffect(() => {
    if (isImpersonating) leaveImpersonation();
  }, [isImpersonating, leaveImpersonation]);

  return (
    <AuthCardLayout>
      <CardContent className="flex flex-col items-center gap-4 pb-8">
        <EmptyState
          icon={LogOut}
          title="Impersonation ended"
          description="This dealer session is closed. Start a new one from the admin console if you need to continue."
          className="pb-0"
        />
        <Button variant="outline" onClick={() => window.close()}>
          Close this tab
        </Button>
      </CardContent>
    </AuthCardLayout>
  );
}
