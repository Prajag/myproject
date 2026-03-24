import { Activity, BarChart3, LineChart, Table2 } from "lucide-react";

import { ModulePlaceholder } from "@/components/dashboard/module-placeholder";
import { top10Modules } from "@/lib/migration-modules";

export default function ChartsPage() {
  return (
    <ModulePlaceholder
      title="Charts Hub"
      description="Launchpad for the business dashboard migration stream beyond OP Yield."
      badge="Parity-driven charts"
      summary="AQF Monitor is now the first non-OP-Yield chart slice on the Next.js workspace, while the rest of the legacy chart namespace can be migrated one dashboard at a time."
      nextSteps={[
        "Push AQF Monitor exports and saved filter presets into dedicated BFF routes once the first slice is stable.",
        "Select the next high-value legacy dashboard under /charts and reuse the API contract + analytics snapshot pattern.",
        "Keep the chart hub as the catalog for migrated dashboards and parity status while the legacy namespace is still active.",
      ]}
      legacyHref="/charts/"
      relatedLinks={[
        { href: "/aqf-monitor", label: "Open AQF Monitor", icon: Activity },
        { href: "/op-yield", label: "Open OP Yield", icon: LineChart },
        { href: "/query-lot-detail", label: "Open Query Lot Detail", icon: Table2 },
        { href: top10Modules[0]?.href ?? "/charts", label: "Top-10 registry", icon: BarChart3 },
      ]}
    />
  );
}
