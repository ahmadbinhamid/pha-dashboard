import { CircleCheck } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";

/** What to have to hand before filling in an integration's form. */
export function IntegrationSetupGuide({ needs }: { needs: string[] }) {
  return (
    <Card className="lg:sticky lg:top-below-header">
      <CardHeader title="What you'll need" />
      <CardContent>
        <ul className="space-y-2.5">
          {needs.map((need) => (
            <li key={need} className="flex gap-2 text-xs leading-relaxed text-fg/70">
              <CircleCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-fg/40" />
              {need}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
