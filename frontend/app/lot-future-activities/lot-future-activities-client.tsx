"use client";

import { useMutation } from "@tanstack/react-query";
import { Clock3, ExternalLink, Route, ShieldAlert } from "lucide-react";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";

import { AppShell } from "@/components/dashboard/app-shell";
import { DataGridCard } from "@/components/dashboard/data-grid-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/apiClient";

const splitIds = (value: string) =>
  value
    .replaceAll(",", "\n")
    .split(/\r?\n/)
    .map((item) => item.trim().toUpperCase())
    .filter(Boolean);

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  return "Request failed";
}

type FutureActivityItem = { time: string; description?: string; proc_in?: string; comment: string };
type FutureActivityResult = {
  lot_id: string;
  psid: string;
  sbr: string;
  future_hold: FutureActivityItem[];
  future_terminate: FutureActivityItem[];
  alternate_flow: FutureActivityItem[];
  counts: {
    future_hold: number;
    future_terminate: number;
    alternate_flow: number;
    total_events: number;
  };
  links: {
    lot_history: string;
    legacy_future: string;
  };
};
type FutureActivityResponse = {
  requested_lot_ids: string[];
  missing_lot_ids: string[];
  results: FutureActivityResult[];
  max_lot_ids: number;
  totals: {
    requested: number;
    found: number;
    missing: number;
    future_hold: number;
    future_terminate: number;
    alternate_flow: number;
    total_events: number;
  };
  notes: string[];
};

function renderCell(value: unknown): string {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function ActivityBlock({ title, items, accent }: { title: string; items: FutureActivityItem[]; accent: string }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-background/70 p-4">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-semibold">{title}</h4>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${accent}`}>{items.length}</span>
      </div>
      <div className="mt-3 space-y-3">
        {items.length === 0 ? <p className="text-sm text-muted-foreground">No rows</p> : null}
        {items.map((item, index) => (
          <div key={`${title}-${index}`} className="rounded-2xl border border-border/50 bg-background/70 px-3 py-3 text-sm">
            <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.14em] text-muted-foreground">
              <span>{item.time}</span>
              {item.description ? <span>{item.description}</span> : null}
              {item.proc_in ? <span>{item.proc_in}</span> : null}
            </div>
            <p className="mt-2 text-foreground/90">{item.comment || "-"}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LotFutureActivitiesClient() {
  const [lotIdsInput, setLotIdsInput] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const queryMutation = useMutation({
    mutationFn: (lotIds: string[]) => apiClient<FutureActivityResponse>("/api/lot-future-activities/query", { method: "POST", json: { lot_ids: lotIds } }),
    onSuccess: (result) => {
      setErrorMessage("");
      setMessage(`Loaded ${result.totals.found} lots. Missing: ${result.totals.missing}`);
    },
    onError: (error) => {
      setMessage("");
      setErrorMessage(getErrorMessage(error));
    },
  });

  const response = queryMutation.data;
  const results = useMemo(() => response?.results ?? [], [response?.results]);

  const lotSummaryRows = useMemo(
    () =>
      results.map((result) => ({
        lot_id: result.lot_id,
        psid: result.psid,
        sbr: result.sbr,
        future_hold: result.counts.future_hold,
        future_terminate: result.counts.future_terminate,
        alternate_flow: result.counts.alternate_flow,
        total_events: result.counts.total_events,
        lot_history: result.links.lot_history,
        legacy_future: result.links.legacy_future,
      })),
    [results],
  );

  const eventRows = useMemo(() => {
    const rows: Array<Record<string, unknown>> = [];
    for (const result of results) {
      for (const item of result.future_hold) {
        rows.push({
          lot_id: result.lot_id,
          psid: result.psid,
          sbr: result.sbr,
          section: "Future Hold",
          time: item.time,
          description: item.description ?? "",
          proc_in: "",
          comment: item.comment,
          lot_history: result.links.lot_history,
          legacy_future: result.links.legacy_future,
        });
      }
      for (const item of result.future_terminate) {
        rows.push({
          lot_id: result.lot_id,
          psid: result.psid,
          sbr: result.sbr,
          section: "Future Terminate",
          time: item.time,
          description: item.description ?? "",
          proc_in: "",
          comment: item.comment,
          lot_history: result.links.lot_history,
          legacy_future: result.links.legacy_future,
        });
      }
      for (const item of result.alternate_flow) {
        rows.push({
          lot_id: result.lot_id,
          psid: result.psid,
          sbr: result.sbr,
          section: "Alternate Flow",
          time: item.time,
          description: "",
          proc_in: item.proc_in ?? "",
          comment: item.comment,
          lot_history: result.links.lot_history,
          legacy_future: result.links.legacy_future,
        });
      }
    }
    return rows;
  }, [results]);

  const summaryCards = [
    { label: "Requested", value: response?.totals.requested ?? 0, icon: Clock3 },
    { label: "Found", value: response?.totals.found ?? 0, icon: ShieldAlert },
    { label: "Missing", value: response?.totals.missing ?? 0, icon: ShieldAlert },
    { label: "Total Events", value: response?.totals.total_events ?? 0, icon: Route },
  ];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");
    queryMutation.mutate(splitIds(lotIdsInput));
  }

  function resetAll() {
    setLotIdsInput("");
    setMessage("");
    setErrorMessage("");
    queryMutation.reset();
  }

  return (
    <AppShell title="Lot Future Activities" description="Legacy future-hold report migrated to the modern stack, now reusing the shared data-grid shell for summary and event exports.">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="surface-panel border-border/60 bg-card/85">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-2 text-3xl font-semibold">{value}</p>
              </div>
              <div className="rounded-2xl border border-primary/20 bg-primary/10 p-3 text-primary"><Icon className="h-5 w-5" /></div>
            </CardContent>
          </Card>
        ))}
      </section>

      <Card className="surface-panel border-border/60 bg-card/85">
        <CardHeader>
          <CardTitle>Lookup future activities</CardTitle>
          <CardDescription>Paste lot IDs and inspect hold, terminate, and alternate-flow records in one workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          {message ? <p className="mb-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p> : null}
          {errorMessage ? <p className="mb-3 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{errorMessage}</p> : null}
          {response?.notes?.length ? (
            <div className="mb-4 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
              <ul className="space-y-1">
                {response.notes.map((note) => (
                  <li key={note}>• {note}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <form className="grid gap-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <label className="text-sm font-medium">Lot IDs</label>
                <span className="text-xs text-muted-foreground">{splitIds(lotIdsInput).length} / {response?.max_lot_ids ?? 50}</span>
              </div>
              <textarea className="min-h-[220px] w-full rounded-2xl border border-input bg-background/80 px-4 py-3 text-sm shadow-sm" placeholder="Paste lot IDs, one per line" value={lotIdsInput} onChange={(event) => setLotIdsInput(event.target.value)} />
            </div>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" className="rounded-full" disabled={queryMutation.isPending}>{queryMutation.isPending ? "Loading..." : "Run future activity lookup"}</Button>
              <Button type="button" variant="outline" className="rounded-full" onClick={resetAll}>Reset</Button>
              <Button asChild type="button" variant="ghost" className="rounded-full">
                <a href="/lot_future_activities/" target="_blank" rel="noreferrer">Open legacy page</a>
              </Button>
            </div>
          </form>
          {response?.missing_lot_ids?.length ? (
            <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Missing lot IDs: {response.missing_lot_ids.join(", ")}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <DataGridCard
          title="Lot summary table"
          description={`${lotSummaryRows.length} lots with counts and quick links`}
          rows={lotSummaryRows}
          emptyText="Run a future-activity lookup to see per-lot summary rows."
          searchable
          exportable
          exportFilename="lot_future_activities_summary.csv"
          searchPlaceholder="Filter by lot / PSID / SBR"
          renderCell={(value, row, column) => {
            if (column === "lot_history") {
              const href = String(value ?? "");
              return href ? (
                <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-2 hover:underline">
                  Open history
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                "-"
              );
            }
            if (column === "legacy_future") {
              const href = String(value ?? "");
              return href ? (
                <a href={href} target="_blank" rel="noreferrer" className="font-semibold text-primary underline-offset-2 hover:underline">
                  Legacy future
                </a>
              ) : (
                "-"
              );
            }
            return renderCell(value);
          }}
          rowKey={(row) => String(row.lot_id ?? "")}
        />
        <DataGridCard
          title="Future activity event grid"
          description={`${eventRows.length} flattened events ready for review and export`}
          rows={eventRows}
          emptyText="Run a future-activity lookup to see flattened event rows."
          searchable
          exportable
          exportFilename="lot_future_activities_events.csv"
          searchPlaceholder="Filter by lot, section, description, comment, or route"
          renderCell={(value, row, column) => {
            if (column === "lot_history") {
              const href = String(value ?? "");
              return href ? (
                <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-2 hover:underline">
                  Open history
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                "-"
              );
            }
            if (column === "legacy_future") {
              const href = String(value ?? "");
              return href ? (
                <a href={href} target="_blank" rel="noreferrer" className="font-semibold text-primary underline-offset-2 hover:underline">
                  Legacy future
                </a>
              ) : (
                "-"
              );
            }
            return renderCell(value);
          }}
          rowKey={(row, rowIndex) => `${String(row.lot_id ?? "event")}-${rowIndex}`}
          maxRows={200}
        />
      </div>

      <section className="grid gap-6">
        {results.map((result) => (
          <Card key={result.lot_id} className="surface-panel border-border/60 bg-card/85">
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <CardTitle className="text-lg">{result.lot_id}</CardTitle>
                  <CardDescription>PSID {result.psid} • SBR {result.sbr} • {result.counts.total_events} total events</CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild type="button" variant="outline" className="rounded-full">
                    <a href={result.links.lot_history} target="_blank" rel="noreferrer">
                      <ExternalLink className="mr-2 h-4 w-4" />
                      Lot history
                    </a>
                  </Button>
                  <Button asChild type="button" variant="ghost" className="rounded-full">
                    <a href={result.links.legacy_future} target="_blank" rel="noreferrer">Legacy future view</a>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-border/60 bg-background/70 p-3 text-sm"><div className="text-muted-foreground">Future Hold</div><div className="mt-2 text-2xl font-semibold">{result.counts.future_hold}</div></div>
                <div className="rounded-2xl border border-border/60 bg-background/70 p-3 text-sm"><div className="text-muted-foreground">Future Terminate</div><div className="mt-2 text-2xl font-semibold">{result.counts.future_terminate}</div></div>
                <div className="rounded-2xl border border-border/60 bg-background/70 p-3 text-sm"><div className="text-muted-foreground">Alternate Flow</div><div className="mt-2 text-2xl font-semibold">{result.counts.alternate_flow}</div></div>
                <div className="rounded-2xl border border-border/60 bg-background/70 p-3 text-sm"><div className="text-muted-foreground">Total Events</div><div className="mt-2 text-2xl font-semibold">{result.counts.total_events}</div></div>
              </div>
              <div className="grid gap-4 xl:grid-cols-3">
                <ActivityBlock title="Future Hold" items={result.future_hold} accent="bg-amber-100 text-amber-800" />
                <ActivityBlock title="Future Terminate" items={result.future_terminate} accent="bg-rose-100 text-rose-800" />
                <ActivityBlock title="Alternate Flow" items={result.alternate_flow} accent="bg-blue-100 text-blue-800" />
              </div>
            </CardContent>
          </Card>
        ))}
      </section>
    </AppShell>
  );
}
