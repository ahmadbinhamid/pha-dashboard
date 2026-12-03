import type { ComponentType } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

interface NotFoundStateProps {
  icon: ComponentType<{ className?: string }>;
  title: string;
  backHref: string;
  backLabel: string;
  description?: string;
}

/** Detail-page fallback for a bad or deleted id, with a link back. */
export function NotFoundState({
  icon,
  title,
  backHref,
  backLabel,
  description = "It may have been removed, or the link is incorrect.",
}: NotFoundStateProps) {
  return (
    <EmptyState
      icon={icon}
      title={title}
      description={description}
      className="py-20"
      action={
        <Button asChild variant="secondary" className="gap-2">
          <Link to={backHref}>
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
        </Button>
      }
    />
  );
}
