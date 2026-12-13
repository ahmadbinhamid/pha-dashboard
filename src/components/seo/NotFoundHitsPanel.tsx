import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CornerDownRight, LinkIcon, X } from "lucide-react";
import { Can } from "@/components/auth/Can";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { SkeletonText } from "@/components/ui/Skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { RedirectFormModal } from "@/components/seo/RedirectFormModal";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";
import { PERMISSIONS } from "@/config/permissions";
import { useToast } from "@/context";
import { SEO_QUERY_KEY, dismissNotFoundHit, getNotFoundHits } from "@/lib/api/seo";
import { formatRelativeTime } from "@/utils/format";

/** Storefront addresses that showed "not found", most visited first. */
export function NotFoundHitsPanel() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
  const [redirectFrom, setRedirectFrom] = useState<string | null>(null);

  const params = { page, limit };
  const { data, isLoading, isFetching } = useQuery({
    queryKey: [...SEO_QUERY_KEY, "not-found", params],
    queryFn: () => getNotFoundHits(params),
    placeholderData: keepPreviousData,
  });
  const hits = data?.data?.items ?? [];

  const dismiss = useMutation({
    mutationFn: dismissNotFoundHit,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: SEO_QUERY_KEY }),
    onError: (err: Error) => toast({ title: "Couldn't dismiss", description: err.message, tone: "danger" }),
  });

  return (
    <Card>
      <CardHeader
        title="Broken links visitors hit"
        description="Old or mistyped addresses that showed a 'not found' page. Redirect each to the closest live page."
      />
      {isLoading ? (
        <div className="p-5">
          <SkeletonText lines={4} />
        </div>
      ) : hits.length === 0 ? (
        <EmptyState icon={LinkIcon} title="No broken links logged" description="When a visitor lands on a missing page, it shows up here." />
      ) : (
        <div className="overflow-x-auto">
          <Table className="min-w-160">
            <TableHeader>
              <TableRow>
                <TableHead>Address</TableHead>
                <TableHead className="text-right">Visits</TableHead>
                <TableHead>Last seen</TableHead>
                <TableHead className="w-44" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {hits.map((h) => (
                <TableRow key={h._id}>
                  <TableCell className="font-mono text-xs text-fg">{h.path}</TableCell>
                  <TableCell className="text-right text-fg/70">{h.hits}</TableCell>
                  <TableCell className="text-xs text-fg/60">{formatRelativeTime(h.last_hit_at)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Can permission={PERMISSIONS.seo.create}>
                        <Button variant="secondary" size="sm" onClick={() => setRedirectFrom(h.path)}>
                          <CornerDownRight className="h-3.5 w-3.5" />
                          Redirect
                        </Button>
                      </Can>
                      <Can permission={PERMISSIONS.seo.update}>
                        <Button variant="ghost" size="icon" aria-label={`Dismiss ${h.path}`} onClick={() => dismiss.mutate(h._id)}>
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </Can>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <Pagination
        currentPage={page}
        totalPages={data?.data?.totalPages ?? 1}
        totalItems={data?.data?.total ?? 0}
        itemsPerPage={limit}
        onLimitChange={(l) => { setLimit(l); setPage(1); }}
        isLoading={isFetching}
        onPageChange={setPage}
      />
      <RedirectFormModal
        open={redirectFrom !== null}
        onOpenChange={(o) => !o && setRedirectFrom(null)}
        redirect={null}
        initialFromPath={redirectFrom ?? ""}
      />
    </Card>
  );
}
