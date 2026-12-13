import { Link } from "react-router-dom";
import { AlertTriangle, Info } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { integrationPath } from "@/config/integrations";
import { PERMISSIONS } from "@/config/permissions";
import { useMyAccess } from "@/hooks/useMyAccess";
import { MAILJET_STATUS_QUERY_KEY, getMailjetStatus } from "@/lib/api/mailjet";

/** How campaigns go out right now, with the next step to use Mailjet. */
export function CampaignDeliveryNotice() {
  const { can } = useMyAccess();
  const { data } = useQuery({ queryKey: MAILJET_STATUS_QUERY_KEY, queryFn: getMailjetStatus });
  const status = data?.data;
  if (!status) return null;

  const link = can(PERMISSIONS.integrations.view) ? (
    <Link to={integrationPath("mailjet")} className="font-medium underline">
      {status.connection_status === "not_connected" ? "Connect Mailjet" : "Open Mailjet settings"}
    </Link>
  ) : (
    "Ask an admin to finish it in Settings → Integrations."
  );

  if (status.connection_status === "error") {
    return (
      <InlineNotice variant="danger" icon={AlertTriangle} className="rounded-xl px-4 py-3">
        Mailjet stopped accepting your keys, so campaigns are going out through your SMTP mailbox. {link}
      </InlineNotice>
    );
  }
  if (!status.connected) {
    return (
      <InlineNotice variant="info" icon={Info} className="rounded-xl px-4 py-3">
        Campaigns send through your SMTP mailbox: a smaller limit per send, without open or click tracking. {link}
      </InlineNotice>
    );
  }
  if (status.sender_status !== "active") {
    return (
      <InlineNotice variant="warn" icon={AlertTriangle} className="rounded-xl px-4 py-3">
        Mailjet is connected, but its sender address isn't activated yet, so campaigns still use your SMTP mailbox. {link}
      </InlineNotice>
    );
  }
  return null;
}
