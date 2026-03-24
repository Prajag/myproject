"use client";

import Link from "next/link";
import { Eye, Image as ImageIcon, ScanSearch, Table2 } from "lucide-react";

import { ViewerWorkspaceShell } from "@/components/dashboard/viewer-workspace-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function ViewerPage() {
  return (
    <ViewerWorkspaceShell
      title="Viewer Shell"
      description="Reusable shell for viewer-style tools with a search rail, result grids, metadata panels, and drilldown surfaces."
      badge="Phase 2 shell"
      summary="This route now acts as the shared viewer-family entry point so we can migrate read-only tools without rebuilding layout and interaction patterns each time."
      stats={[
        { label: "Viewer routes", value: 2, hint: "Shared shell + PSID Viewer live", icon: Eye },
        { label: "Reusable surfaces", value: 3, hint: "Rail, grid, and detail panel", icon: Table2 },
        { label: "Live business slice", value: 1, hint: "PSID Viewer now runs on Django APIs", icon: ScanSearch },
      ]}
      sidebar={
        <>
          <Card className="surface-panel border-border/60 bg-card/85">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Viewer family</CardTitle>
              <CardDescription>Prioritize viewer-style modules that benefit from the same read/search/detail shell.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button asChild className="w-full justify-start rounded-full">
                <Link href="/psid-viewer">
                  <ScanSearch className="mr-2 h-4 w-4" />
                  Open PSID Viewer
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start rounded-full">
                <Link href="/lot-images">
                  <ImageIcon className="mr-2 h-4 w-4" />
                  Open Lot Images
                </Link>
              </Button>
            </CardContent>
          </Card>
          <Card className="surface-panel border-border/60 bg-card/85">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Shell goals</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <p>Keep filter/search controls in a stable left rail.</p>
              <p>Reuse searchable/exportable data grids for list results.</p>
              <p>Reserve a detail pane for metadata, links, or previews.</p>
            </CardContent>
          </Card>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="surface-panel border-border/60 bg-card/85">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">What ships with the shell</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>Search rail with focused actions and stateful lookups.</p>
            <p>Shared table/grid surfaces compatible with CSV export and inline filtering.</p>
            <p>Detail-side panel for previews, metadata, and follow-on drilldown actions.</p>
          </CardContent>
        </Card>
        <Card className="surface-panel border-border/60 bg-card/85">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Next candidates</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>`psid_viewer` is now the first business page on this shell.</p>
            <p>`lot_images` already shares related grid patterns and can keep borrowing pieces.</p>
            <p>The next likely target is a viewer-heavy legacy read tool that needs search + detail without full workflow mutation.</p>
          </CardContent>
        </Card>
      </div>
    </ViewerWorkspaceShell>
  );
}
