import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import Link from "@/components/ui/Link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { campaignQueryKey, getCampaignLinkStats } from "@/lib/api/campaigns";
import { linkParts } from "@/lib/campaigns/campaignStats";
import type { CampaignDetail } from "@/types/campaign";

interface CampaignLinkClicksCardProps {
  campaign: CampaignDetail;
}

/** Clicks per link across every send; hidden until something is clicked. */
export function CampaignLinkClicksCard({ campaign }: CampaignLinkClicksCardProps) {
  const { data } = useQuery({
    queryKey: [...campaignQueryKey(campaign._id), "links"],
    queryFn: () => getCampaignLinkStats(campaign._id),
    enabled: campaign.runs.length > 0,
  });
  const links = data?.data ?? [];
  if (!links.length) return null;

  return (
    <Card>
      <CardHeader
        title="Link clicks"
        description="Which links people clicked. Some work email filters open every link, which can add a few clicks."
      />
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Link</TableHead>
              <TableHead className="text-right">People</TableHead>
              <TableHead className="text-right">Clicks</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {links.map((l) => {
              const { page, site } = linkParts(l.url);
              return (
                <TableRow key={l.url}>
                  <TableCell className="max-w-0 w-full">
                    <Link href={l.url} target="_blank" rel="noreferrer" title={l.url} className="block truncate text-sm font-medium text-fg hover:text-accent">
                      {page}
                    </Link>
                    <span className="block truncate text-xs text-fg/50">{site}</span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{l.unique_clicks}</TableCell>
                  <TableCell className="text-right tabular-nums">{l.clicks}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
