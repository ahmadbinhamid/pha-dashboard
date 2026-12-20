import { ExternalLink, Package } from "lucide-react";
import { Image } from "@/components/ui/Image";
import Link from "@/components/ui/Link";
import { cn } from "@/utils/cn";
import type { ChatStockLink } from "@/types/chat";

interface ChatStockLinksProps {
  links: ChatStockLink[];
  align: "start" | "end";
}

/** Shared listings as titled cards that open the public storefront page. */
export function ChatStockLinks({ links, align }: ChatStockLinksProps) {
  return (
    <ul className={cn("flex w-full max-w-4/5 flex-col gap-1.5", align === "end" ? "items-end" : "items-start")}>
      {links.map((link) => (
        <li key={link.product_id} className="w-full max-w-xs">
          <Link
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            title={link.url}
            className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-2 text-left transition-colors hover:bg-bg-2"
          >
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-bg-2">
              {link.image_url ? (
                <Image src={link.image_url} alt="" fill />
              ) : (
                <Package className="absolute inset-0 m-auto h-4 w-4 text-fg/40" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-fg">{link.title}</p>
              {link.subtitle && <p className="truncate text-2xs text-fg/55">{link.subtitle}</p>}
            </div>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-fg/40" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
