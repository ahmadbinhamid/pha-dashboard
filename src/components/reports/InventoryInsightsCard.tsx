import { useNavigate } from "react-router-dom";
import { AlertTriangle, Box, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { DashboardSectionLabel } from "@/components/dashboard/DashboardSectionLabel";
import { formatCompactNumber } from "@/utils/format";
import type { DashboardStats } from "@/types/dashboard";
import { InventoryInsightBox } from "@/components/reports/InventoryInsightBox";

export function InventoryInsightsCard({
  stats,
  turnoverRate,
  loading,
}: {
  stats?: DashboardStats;
  turnoverRate?: number;
  loading?: boolean;
}) {
  const navigate = useNavigate();

  return (
    <Card className="flex h-full flex-col p-5 shadow-card transition-shadow duration-300 hover:shadow-md">
      <DashboardSectionLabel>Inventory Insights</DashboardSectionLabel>

      <CardContent className="flex-1 px-0 pt-4">
        {loading || !stats ? (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <InventoryInsightBox
              tone="accent"
              icon={<Box className="h-3.5 w-3.5" />}
              // Short labels: full names spilled onto a 3rd line at ~125px width.
              label="Inventory Value"
              // Compact notation (A$414K): the full amount won't fit untruncated.
              value={`A$${formatCompactNumber(stats.totalInventoryValue)}`}
              caption={
                stats.inventoryValueChangePct !== null
                  ? `${stats.inventoryValueChangePct >= 0 ? "↗" : "↘"} ${Math.abs(stats.inventoryValueChangePct).toFixed(1)}% ·\u00a07d`
                  : undefined
              }
            />
            <InventoryInsightBox
              tone="warn"
              icon={<AlertTriangle className="h-3.5 w-3.5" />}
              label="Low Stock"
              value={stats.lowStockCount}
            />
            <InventoryInsightBox
              tone="danger"
              icon={<AlertTriangle className="h-3.5 w-3.5" />}
              label="Out of Stock"
              value={stats.outOfStockCount}
            />
            <InventoryInsightBox
              tone="neutral"
              icon={<RefreshCw className="h-3.5 w-3.5" />}
              label="Stock Turnover"
              value={turnoverRate !== undefined ? `${turnoverRate.toFixed(1)}x` : "—"}
            />
          </div>
        )}
      </CardContent>

      <Button variant="outline" size="sm" className="w-full" onClick={() => navigate("/inventory")}>
        View Inventory Report
      </Button>
    </Card>
  );
}
