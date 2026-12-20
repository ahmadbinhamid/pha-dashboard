import { Ban, Copy, Eye, Mail, ReceiptText } from "lucide-react";
import {
  ActionsMenuTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/ActionsMenu";
import { PERMISSIONS } from "@/config/permissions";
import { useMyAccess } from "@/hooks/useMyAccess";
import type { OneTimeDiscount } from "@/types/discount";

interface OneTimeDiscountRowActionsMenuProps {
  discount: OneTimeDiscount;
  onView: () => void;
  onCopy: () => void;
  onEmail: () => void;
  onDisable: () => void;
  onViewOrder: () => void;
}

export function OneTimeDiscountRowActionsMenu({
  discount,
  onView,
  onCopy,
  onEmail,
  onDisable,
  onViewOrder,
}: OneTimeDiscountRowActionsMenuProps) {
  const { can } = useMyAccess();
  const available = discount.status === "available";
  const canEmail = available && can(PERMISSIONS.oneTimeDiscounts.send);
  const canDisable = available && can(PERMISSIONS.oneTimeDiscounts.update);

  return (
    <DropdownMenu>
      <ActionsMenuTrigger />
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onView}>
          <Eye className="h-3.5 w-3.5 text-fg/50" />
          View details
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onCopy}>
          <Copy className="h-3.5 w-3.5 text-fg/50" />
          Copy code
        </DropdownMenuItem>
        {canEmail && (
          <DropdownMenuItem onSelect={onEmail}>
            <Mail className="h-3.5 w-3.5 text-fg/50" />
            {discount.last_emailed_at ? "Resend email" : "Send email"}
          </DropdownMenuItem>
        )}
        {discount.redeemed_order && (
          <DropdownMenuItem onSelect={onViewOrder}>
            <ReceiptText className="h-3.5 w-3.5 text-fg/50" />
            View redeemed order
          </DropdownMenuItem>
        )}
        {canDisable && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onSelect={onDisable}>
              <Ban className="h-3.5 w-3.5" />
              Disable
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
