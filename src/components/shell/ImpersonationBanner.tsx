import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/auth";
import { useMyAccess } from "@/hooks/useMyAccess";
import { exitImpersonation } from "@/lib/api/impersonation";
import { IMPERSONATION_ENDED_PATH } from "@/config/impersonation";
import { formatDateTimeLabel } from "@/utils/dateTime";

/** Fixed notice while a super admin acts inside this organisation. */
export function ImpersonationBanner() {
  const { impersonation } = useMyAccess();
  const { leaveImpersonation } = useAuth();
  const navigate = useNavigate();

  const exit = useMutation({
    mutationFn: exitImpersonation,
    // Leave locally even if the server call fails; the token expires anyway.
    onSettled: () => {
      leaveImpersonation();
      void navigate(IMPERSONATION_ENDED_PATH, { replace: true });
      window.close();
    },
  });

  if (!impersonation) return null;
  const admin = impersonation.actor_name || impersonation.actor_email;

  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-danger/30 bg-tag-danger-bg px-4 py-2 text-tag-danger-fg sm:px-6 print:hidden"
    >
      <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-xs">
        <span className="font-semibold">Impersonating {impersonation.tenant_name}</span>
        <span className="text-tag-danger-fg/80">
          {" "}
          as {admin} · every change is logged to you · ends {formatDateTimeLabel(impersonation.expires_at)}
        </span>
      </p>
      <Button size="sm" variant="danger" onClick={() => exit.mutate()} disabled={exit.isPending}>
        {exit.isPending ? "Exiting…" : "Exit impersonation"}
      </Button>
    </div>
  );
}
