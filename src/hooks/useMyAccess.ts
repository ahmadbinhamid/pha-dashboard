import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { MY_ACCESS_QUERY_KEY, getMyAccess } from "@/lib/api/access";
import type { PermissionCheck } from "@/config/permissions";
import { TENANT_UNAVAILABLE_CODE } from "@/config/access";

const isUnavailable = (err: unknown) => (err as { code?: string } | null)?.code === TENANT_UNAVAILABLE_CODE;

// The signed-in user's role and permissions in the current organisation.
export function useMyAccess({ enabled = true }: { enabled?: boolean } = {}) {
  const { data, isLoading, error } = useQuery({
    queryKey: MY_ACCESS_QUERY_KEY,
    queryFn: getMyAccess,
    staleTime: 60_000,
    enabled,
    // A suspended organisation answers the same way however often we ask.
    retry: (count, err) => !isUnavailable(err) && count < 1,
  });
  const access = data?.data;
  const isTenantAdmin = !!access?.is_tenant_admin;
  const permissions = useMemo(() => access?.permissions ?? [], [access]);
  const granted = useMemo(() => new Set(permissions), [permissions]);

  // The Admin's list is module-masked too, so being Admin isn't a bypass.
  const can = useCallback(
    (check: PermissionCheck) => (typeof check === "string" ? granted.has(check) : check.some((p) => granted.has(p))),
    [granted],
  );
  const modules = useMemo(() => access?.modules ?? [], [access]);
  // undefined until loaded, or from an API that predates the registry.
  const integrations = access?.integrations;

  // NOTE: a missing flag (older API) means an organisation, as before.
  const hasOrganisation = access?.has_organisation !== false;

  const isOrganisationUnavailable = isUnavailable(error);

  return {
    isTenantAdmin,
    hasOrganisation,
    isOrganisationUnavailable,
    tenantId: access?.tenant_id ?? null,
    role: access?.role ?? null,
    permissions,
    can,
    modules,
    integrations,
    impersonation: access?.impersonation ?? null,
    isLoading,
  };
}
