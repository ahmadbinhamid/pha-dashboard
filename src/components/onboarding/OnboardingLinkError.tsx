import { AlertTriangle } from "lucide-react";
import { AuthCardLayout } from "@/components/auth/AuthCardLayout";
import { CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

/** A link the API refused: unknown, expired, or missing its token. */
export function OnboardingLinkError({ message }: { message: string }) {
  return (
    <AuthCardLayout>
      <CardContent className="pb-8">
        <EmptyState icon={AlertTriangle} title="We can't open this form" description={message} className="pb-0" />
      </CardContent>
    </AuthCardLayout>
  );
}
