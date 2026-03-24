import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type StatCardProps = {
  label: string;
  value: number | string;
  helper: string;
  icon: LucideIcon;
};

export function StatCard({ label, value, helper, icon: Icon }: StatCardProps) {
  return (
    <Card className="surface-panel border-border/60 bg-card/90">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-3">
        <div>
          <CardDescription className="text-xs font-semibold uppercase tracking-[0.18em]">{label}</CardDescription>
          <CardTitle className="mt-3 text-3xl font-semibold">{value}</CardTitle>
        </div>
        <div className="rounded-2xl border border-primary/20 bg-primary/10 p-3 text-primary">
          <Icon className="h-5 w-5" />
        </div>
      </CardHeader>
      <CardContent className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{helper}</span>
        <ArrowUpRight className="h-4 w-4 text-primary" />
      </CardContent>
    </Card>
  );
}
