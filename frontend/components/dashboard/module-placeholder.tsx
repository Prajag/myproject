import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, Sparkles } from "lucide-react";
import { AppShell } from "@/components/dashboard/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type ModulePlaceholderProps = { title: string; description: string; badge: string; summary: string; nextSteps: string[]; legacyHref?: string; relatedLinks?: Array<{ href: string; label: string; icon?: LucideIcon }>; };

export function ModulePlaceholder({ title, description, badge, summary, nextSteps, legacyHref, relatedLinks = [] }: ModulePlaceholderProps) {
  return (
    <AppShell title={title} description={description}>
      <Card className="surface-panel border-border/60 bg-card/85">
        <CardHeader>
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary"><Sparkles className="h-3.5 w-3.5" />{badge}</div>
          <CardTitle className="text-2xl">Migration shell ready</CardTitle>
          <CardDescription>{summary}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-2xl border border-border/60 bg-background/60 p-5">
            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Next steps</h3>
            <div className="mt-4 space-y-3">{nextSteps.map((step) => <div key={step} className="rounded-2xl border border-border/50 bg-background/70 px-4 py-3 text-sm text-foreground/90">{step}</div>)}</div>
          </div>
          <div className="space-y-4">
            {legacyHref ? <Card className="border-border/60 bg-background/70"><CardHeader className="pb-3"><CardTitle className="text-base">Legacy route</CardTitle><CardDescription>Keep the original workflow available while we migrate parity-driven pieces.</CardDescription></CardHeader><CardContent><Button asChild className="rounded-full"><Link href={legacyHref}>Open legacy route<ArrowRight className="ml-2 h-4 w-4" /></Link></Button></CardContent></Card> : null}
            {relatedLinks.length > 0 ? <Card className="border-border/60 bg-background/70"><CardHeader className="pb-3"><CardTitle className="text-base">Related routes</CardTitle></CardHeader><CardContent className="space-y-3">{relatedLinks.map(({ href, label, icon: Icon }) => <Button key={href} asChild variant="outline" className="w-full justify-start rounded-full"><Link href={href}>{Icon ? <Icon className="mr-2 h-4 w-4" /> : null}{label}</Link></Button>)}</CardContent></Card> : null}
          </div>
        </CardContent>
      </Card>
    </AppShell>
  );
}