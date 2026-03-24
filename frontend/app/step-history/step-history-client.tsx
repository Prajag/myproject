"use client";

import { useMutation } from "@tanstack/react-query";
import { Clock3, ExternalLink, Factory, History, Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { FormEvent } from "react";

import { AppShell } from "@/components/dashboard/app-shell";
import { DataGridCard } from "@/components/dashboard/data-grid-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

type StepHistoryResponse = {
  requested_lot_ids: string[];
  rows: Array<Record<string, unknown>>;
  columns: string[];
  max_ids: number;
  found_count: number;
  missing_count: number;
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

export function StepHistoryClient() {
  const [lotIdsInput, setLotIdsInput] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const stepHistoryMutation = useMutation({
    mutationFn: (lotIds: string[]) => apiClient<StepHistoryResponse>("/api/step-history/query", { method: "POST", json: { lot_ids: lotIds } }),
    onSuccess: (result) => {
      setErrorMessage("");
      setMessage(`Loaded ${result.rows.length} latest-step rows`);
    },
    onError: (error) => {
      setMessage("");
      setErrorMessage(getErrorMessage(error));
    },
  });

  const response = stepHistoryMutation.data;
  const rows = useMemo(() => response?.rows ?? [], [response?.rows]);
  const columns = useMemo(
    () => response?.columns ?? (rows.length > 0 ? Object.keys(rows[0]) : []),
    [response?.columns, rows],
  );
  const processCount = useMemo(() => new Set(rows.map((row) => String(row.process ?? "UNKNOWN"))).size, [rows]);
  const stationCount = useMemo(() => new Set(rows.map((row) => String(row.station_id ?? "UNKNOWN"))).size, [rows]);
  const metrics = [
    { label: "Rows", value: rows.length, icon: Search },
    { label: "Found", value: response?.found_count ?? 0, icon: Factory },
    { label: "Missing", value: response?.missing_count ?? 0, icon: Clock3 },
    { label: "Stations", value: stationCount, icon: History },
  ];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");
    stepHistoryMutation.mutate(splitIds(lotIdsInput));
  }

  function handleReset() {
    setLotIdsInput("");
    setMessage("");
    setErrorMessage("");
    stepHistoryMutation.reset();
  }

  return (
    <AppShell title="Step History" description="Read-only latest-step lookup on the new stack, now powered by the shared data-grid shell with export, filtering, and direct history links.">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="surface-panel border-border/60 bg-card/85">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-2 text-3xl font-semibold">{value}</p>
              </div>
              <div className="rounded-2xl border border-primary/20 bg-primary/10 p-3 text-primary">
                <Icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      <Card className="surface-panel border-border/60 bg-card/85">
        <CardContent className="p-6">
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
                <span className="text-xs text-muted-foreground">{splitIds(lotIdsInput).length} / {response?.max_ids ?? 200}</span>
              </div>
              <textarea className="min-h-[220px] w-full rounded-2xl border border-input bg-background/80 px-4 py-3 text-sm shadow-sm" placeholder="Paste lot IDs, one per line" value={lotIdsInput} onChange={(event) => setLotIdsInput(event.target.value)} />
            </div>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" className="rounded-full" disabled={stepHistoryMutation.isPending}>{stepHistoryMutation.isPending ? "Loading..." : "Run lookup"}</Button>
              <Button type="button" variant="outline" className="rounded-full" onClick={handleReset}>Reset</Button>
              <Button asChild type="button" variant="ghost" className="rounded-full">
                <a href="/step-history/" target="_blank" rel="noreferrer">Open legacy page</a>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <DataGridCard
        title="Latest step rows"
        description={`${rows.length} rows • ${processCount} processes • ${stationCount} stations`}
        rows={rows}
        columns={columns}
        emptyText="Run a lookup to see latest-step rows."
        searchable
        exportable
        exportFilename="step_history.csv"
        searchPlaceholder="Filter visible rows"
        renderCell={(value, row, column) => {
          if (column === "lot_id") {
            const historyUrl = String(row.history_url ?? "");
            return historyUrl ? (
              <a href={historyUrl} target="_blank" rel="noreferrer" className="font-semibold text-primary underline-offset-2 hover:underline">
                {renderCell(value)}
              </a>
            ) : (
              renderCell(value)
            );
          }
          if (column === "history_url") {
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
          return renderCell(value);
        }}
        rowKey={(row, rowIndex) => `${String(row.lot_id ?? "row")}-${rowIndex}`}
      />
    </AppShell>
  );
}
