import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import Link from "@/components/ui/Link";
import { IntegrationIcon } from "@/components/settings/integrations/IntegrationIcon";
import { IntegrationStatusBadge } from "@/components/settings/integrations/IntegrationStatusBadge";
import { integrationPath, type IntegrationDefinition } from "@/config/integrations";
import { cn } from "@/utils/cn";
import type { IntegrationState, IntegrationStatus } from "@/types/integration";

interface IntegrationCardProps {
  integration: IntegrationDefinition;
  state: IntegrationState;
  logoUrl?: string | null;
}

const CTA: Record<IntegrationStatus, string | null> = {
  connected: "Manage",
  default: "Change",
  incomplete: "Finish setup",
  not_started: "Start mapping",
  not_connected: "Set up",
  error: "Fix it",
  unavailable: "See what's needed",
  unknown: "Open",
  coming_soon: null,
  loading: "Open",
};

/** Integrations tile; the whole card opens the integration. */
export function IntegrationCard({ integration, state, logoUrl }: IntegrationCardProps) {
  const cta = CTA[state.status];
  const body = (
    <Card
      className={cn(
        "flex h-full flex-col p-4 transition-colors",
        cta ? "group-hover:border-fg/25" : "opacity-60",
      )}
    >
      <div className="flex items-start gap-3">
        <IntegrationIcon integration={integration} logoUrl={logoUrl} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="truncate pt-0.5 text-sm font-semibold text-fg">{integration.name}</h3>
            <IntegrationStatusBadge status={state.status} />
          </div>
          {state.note ? (
            <p className="mt-0.5 truncate text-2xs text-fg/55" title={state.note}>
              {state.note}
            </p>
          ) : null}
        </div>
      </div>
      <p className="mt-3 line-clamp-2 flex-1 text-xs leading-relaxed text-fg/55">{integration.description}</p>
      {cta ? (
        <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-fg/70 transition-colors group-hover:text-fg">
          {cta}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      ) : null}
    </Card>
  );

  if (!cta) return body;
  return (
    <Link
      href={integrationPath(integration.id)}
      className="group block rounded-2xl outline-none! focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
    >
      {body}
    </Link>
  );
}
