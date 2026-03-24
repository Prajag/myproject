export type MigrationModule = { href: string; label: string; status: "migrated" | "phase_1" | "planned"; summary: string; };
export const top10Modules: MigrationModule[] = [
  { href: "/charts", label: "Charts Hub", status: "phase_1", summary: "Start parity-driven migration for non OP-Yield dashboards." },
  { href: "/query-lot-detail", label: "Query Lot Detail", status: "phase_1", summary: "Search, lot summary, and bar query now run through Django APIs." },
  { href: "/step-history", label: "Step History", status: "phase_1", summary: "Read-only lookup on the modern shell using DRF + Next BFF." },
  { href: "/lot-future-activities", label: "Lot Future Activities", status: "phase_1", summary: "Future hold/terminate/alternate-flow report on Next.js." },
  { href: "/lot-images", label: "Lot Images", status: "phase_1", summary: "Dedicated Next route that reuses the migrated history image workspace." },
  { href: "/carrier-mapping", label: "Carrier Mapping", status: "phase_1", summary: "Business workflow page with assembly resolution, mapping grid, and image drilldown on Next.js." },
  { href: "/tables", label: "Tables", status: "planned", summary: "Reusable data-grid shell placeholder for the upcoming table-heavy modules." },
  { href: "/opst-report", label: "OPST Report", status: "planned", summary: "Business report landing page for the next parity-driven migration wave." },
  { href: "/midas-tableau", label: "Midas Tableau", status: "planned", summary: "Report hub placeholder for the Tableau migration stream." },
  { href: "/viewer", label: "Viewer / PSID Viewer", status: "planned", summary: "Generic viewer shell that will be reused by viewer and psid-viewer." },
];
