import { IntegrationCard } from "@/components/settings/integrations/IntegrationCard";
import { INTEGRATION_CATALOGUE, INTEGRATION_GROUPS, isIntegrationOffered, type IntegrationId } from "@/config/integrations";
import type { IntegrationState } from "@/types/integration";

interface IntegrationsOverviewProps {
  states: Record<IntegrationId, IntegrationState>;
  logoUrl?: string | null;
  // Registry keys enabled for the organisation; undefined shows them all.
  enabled?: string[];
}

function summaryText(states: IntegrationState[]): string | null {
  if (states.some((s) => s.status === "loading")) return null;
  // Coming soon, unavailable and defaults aren't things to connect yet.
  const live = states.filter((s) => !["coming_soon", "unavailable", "default"].includes(s.status));
  const connected = live.filter((s) => s.status === "connected").length;
  const attention = live.filter((s) => s.status === "error" || s.status === "incomplete").length;
  const parts = [`${connected} of ${live.length} connected`];
  if (attention) parts.push(`${attention} ${attention === 1 ? "needs" : "need"} attention`);
  return parts.join(" · ");
}

/** All integrations, grouped by what they're for. */
export function IntegrationsOverview({ states, logoUrl, enabled }: IntegrationsOverviewProps) {
  const offered = INTEGRATION_CATALOGUE.filter((i) => isIntegrationOffered(i, enabled));
  const summary = summaryText(offered.map((i) => states[i.id]));

  return (
    <div className="space-y-8">
      {summary ? <p className="text-xs font-medium text-fg/60">{summary}</p> : null}
      {INTEGRATION_GROUPS.filter((group) => offered.some((i) => i.group === group.id)).map((group) => (
        <section key={group.id} aria-labelledby={`integrations-${group.id}`} className="space-y-3">
          <div>
            <h2 id={`integrations-${group.id}`} className="text-sm font-semibold text-fg">
              {group.label}
            </h2>
            <p className="mt-0.5 text-xs text-fg/55">{group.description}</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {offered.filter((i) => i.group === group.id).map((integration) => (
              <IntegrationCard key={integration.id} integration={integration} state={states[integration.id]} logoUrl={logoUrl} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
