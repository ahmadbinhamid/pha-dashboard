import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Globe, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { SkeletonText } from "@/components/ui/Skeleton";
import { Table, TableHeader, TableRow, TableHead, TableBody } from "@/components/ui/Table";
import { AddDomainModal } from "@/components/domains/AddDomainModal";
import { DomainRow } from "@/components/domains/DomainRow";
import { useToast } from "@/context";
import { getDomains, deleteDomain } from "@/lib/api/domains";
import type { Domain } from "@/types/domain";

/** The store's custom domains: add, verify, set default, remove. */
export function DomainsPanel() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Domain | null>(null);

  const { data, isLoading } = useQuery({ queryKey: ["domains"], queryFn: getDomains });
  const domains: Domain[] = data?.data ?? [];

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteDomain(id),
    onSuccess: () => {
      toast({ title: "Domain removed", tone: "success" });
      void queryClient.invalidateQueries({ queryKey: ["domains"] });
      setDeleteTarget(null);
    },
    onError: (err: Error) => {
      toast({ title: "Couldn't remove domain", description: err.message, tone: "danger" });
      setDeleteTarget(null);
    },
  });

  return (
    <>
      <Card>
        <CardHeader
          title="Domains"
          description="Verify a domain you own to serve your storefront on it."
          right={
            <Button size="sm" className="gap-1.5" onClick={() => setAddOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Add domain
            </Button>
          }
        />
        {isLoading ? (
          <SkeletonText lines={3} className="p-5" />
        ) : domains.length === 0 ? (
          <EmptyState
            icon={Globe}
            title="No domains yet"
            description="Add a domain you own, then add the DNS record we show you to verify it."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Domain</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Default</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {domains.map((domain) => (
                  <DomainRow key={domain._id} domain={domain} onRequestDelete={setDeleteTarget} />
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      <AddDomainModal open={addOpen} onOpenChange={setAddOpen} />

      <ConfirmModal
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Remove domain?"
        description={
          <>
            <span className="font-medium text-fg">{deleteTarget?.hostname}</span> will no longer be trusted for this
            account. This can't be undone.
          </>
        }
        confirmLabel="Remove"
        tone="danger"
        confirming={deleteMutation.isPending}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget._id)}
      />
    </>
  );
}
