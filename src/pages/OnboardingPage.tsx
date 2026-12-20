import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AuthCardLayout } from "@/components/auth/AuthCardLayout";
import { CardContent } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { OnboardingFormCard } from "@/components/onboarding/OnboardingFormCard";
import { OnboardingLinkError } from "@/components/onboarding/OnboardingLinkError";
import { OnboardingSubmittedState } from "@/components/onboarding/OnboardingSubmittedState";
import { ONBOARDING_LINK_ERROR } from "@/config/onboarding";
import { getOnboardingForm } from "@/lib/api/onboarding";

// Public dealer onboarding, opened from the emailed link; no account needed.
export default function OnboardingPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const queryKey = ["onboarding-form", token] as const;

  const { data, isLoading, error } = useQuery({
    queryKey,
    queryFn: () => getOnboardingForm(token),
    enabled: !!token,
    retry: false,
  });
  const form = data?.data;

  if (!token) return <OnboardingLinkError message={ONBOARDING_LINK_ERROR[404]} />;
  if (error) {
    const status = (error as Error & { status?: number }).status ?? 0;
    return <OnboardingLinkError message={ONBOARDING_LINK_ERROR[status] ?? error.message} />;
  }

  return (
    <AuthCardLayout size="wide">
      {isLoading || !form ? (
        <CardContent className="space-y-3 py-8">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-32 w-full" />
        </CardContent>
      ) : form.editable ? (
        <OnboardingFormCard token={token} form={form} queryKey={queryKey} />
      ) : (
        <OnboardingSubmittedState form={form} />
      )}
    </AuthCardLayout>
  );
}
