"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { ClipboardPaste, Database, FileSpreadsheet, Layers3, Search } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";

import { AppShell } from "@/components/dashboard/app-shell";
import { DataGridCard } from "@/components/dashboard/data-grid-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiClient } from "@/lib/apiClient";
import type {
  MidasTableauOptionsResponse,
  MidasTableauQueryResponse,
} from "@/lib/midas-tableau-types";

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Request failed";
}

function renderCell(value: unknown) {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function normalizeAssyInput(raw: string) {
  return Array.from(
    new Set(
      raw
        .replaceAll(",", "\n")
        .split(/\r?\n/)
        .map((value) => value.trim().toUpperCase())
        .filter(Boolean),
    ),
  );
}

export function MidasTableauClient() {
  const [assyNumbers, setAssyNumbers] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const optionsQuery = useQuery({
    queryKey: ["midas-tableau-options"],
    queryFn: () => apiClient<MidasTableauOptionsResponse>("/api/midas-tableau/options", { cache: "no-store" }),
    staleTime: 300000,
  });

  const queryMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiClient<MidasTableauQueryResponse>("/api/midas-tableau/query", {
        method: "POST",
        json: payload,
      }),
    onSuccess: (payload) => {
      setErrorMessage("");
      setMessage(
        payload.row_count > 0
          ? `Loaded ${payload.row_count} rows across ${payload.summary.distinct_assy_count} assembly IDs.`
          : "No MIDAS rows found for the submitted assembly list.",
      );
    },
    onError: (error) => {
      setMessage("");
      setErrorMessage(getErrorMessage(error));
    },
  });

  const result = queryMutation.data;
  const rows = result?.rows ?? [];
  const headers = result?.headers ?? [];
  const normalizedAssyList = useMemo(() => normalizeAssyInput(assyNumbers), [assyNumbers]);

  const cards = [
    {
      label: "Rows",
      value: result?.summary.row_count ?? 0,
      hint: `Columns: ${result?.summary.column_count ?? 0}`,
      icon: FileSpreadsheet,
    },
    {
      label: "Missing candidates",
      value: result?.summary.missing_count ?? 0,
      hint: result?.uses_shared_pool ? "Shared Oracle pool" : "User Oracle credentials",
      icon: Search,
    },
    {
      label: "Distinct assy",
      value: result?.summary.distinct_assy_count ?? normalizedAssyList.length,
      hint: `First assy: ${result?.summary.first_assy || normalizedAssyList[0] || "-"}`,
      icon: Database,
    },
    {
      label: "Stations",
      value: result?.summary.distinct_station_count ?? 0,
      hint: `Products: ${result?.summary.distinct_product_count ?? 0} • Builds: ${result?.summary.distinct_build_count ?? 0}`,
      icon: Layers3,
    },
  ];

  async function pasteFromClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      setAssyNumbers(normalizeAssyInput(text).join("\n"));
    } catch {
      setErrorMessage("Clipboard permission was denied.");
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");
    queryMutation.mutate({ assy_nums: assyNumbers });
  }

  function resetForm() {
    setAssyNumbers("");
    setMessage("");
    setErrorMessage("");
    queryMutation.reset();
  }

  return (
    <AppShell
      title="Midas Tableau"
      description="First MIDAS migration slice on the modern stack. It preserves the assembly-list lookup workflow while replacing legacy inline scripts with a focused Django API and shared Next.js result grid."
    >
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, hint, icon: Icon }) => (
          <Card key={label} className="surface-panel border-border/60 bg-card/85">
            <CardContent className="flex items-center justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-2 text-3xl font-semibold">{value}</p>
                <p className="mt-2 text-xs text-muted-foreground">{hint}</p>
              </div>
              <div className="rounded-2xl border border-primary/20 bg-primary/10 p-3 text-primary">
                <Icon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card className="surface-panel border-border/60 bg-card/85">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Assembly lookup</CardTitle>
              <CardDescription>
                Paste one assembly number per line. The server normalizes comma-separated values and runs the legacy MIDAS SQL through a clean API contract.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">
                    {optionsQuery.data?.fields.assy_nums.label ?? "ASSY NUMs"}
                  </label>
                  <textarea
                    className="min-h-[220px] w-full rounded-2xl border border-input bg-background/80 px-4 py-3 text-sm shadow-sm"
                    rows={optionsQuery.data?.fields.assy_nums.rows ?? 8}
                    placeholder={
                      optionsQuery.data?.fields.assy_nums.placeholder || "One assembly per line (comma supported)"
                    }
                    value={assyNumbers}
                    onChange={(event) => setAssyNumbers(event.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Entered: {assyNumbers ? assyNumbers.replaceAll(",", "\n").split(/\r?\n/).filter((value) => value.trim()).length : 0}
                    {" • "}Unique: {normalizedAssyList.length}
                    {" • "}Chars: {assyNumbers.length}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button type="submit" className="rounded-full" disabled={queryMutation.isPending}>
                    {queryMutation.isPending ? "Loading..." : "Generate report"}
                  </Button>
                  <Button type="button" variant="outline" className="rounded-full" onClick={pasteFromClipboard}>
                    <ClipboardPaste className="mr-2 h-4 w-4" />
                    Paste
                  </Button>
                  <Button type="button" variant="outline" className="rounded-full" onClick={resetForm}>
                    Reset
                  </Button>
                  <Button asChild type="button" variant="ghost" className="rounded-full">
                    <a href="/midas/" target="_blank" rel="noreferrer">
                      Open legacy page
                    </a>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="surface-panel border-border/60 bg-card/85">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Slice notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              {(optionsQuery.data?.notes ?? []).map((note) => (
                <p key={note}>{note}</p>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          {message ? (
            <Card className="border-emerald-300/60 bg-emerald-50 dark:bg-emerald-950/20">
              <CardContent className="p-4 text-sm text-emerald-700 dark:text-emerald-300">{message}</CardContent>
            </Card>
          ) : null}

          {errorMessage ? (
            <Card className="border-destructive/40 bg-destructive/5">
              <CardContent className="p-4 text-sm text-destructive">{errorMessage}</CardContent>
            </Card>
          ) : null}

          {result?.uses_shared_pool ? (
            <Card className="border-amber-200 bg-amber-50/70">
              <CardContent className="p-4 text-sm text-amber-900">
                The query ran against the shared Oracle pool because the current user does not have per-user Oracle credentials configured.
              </CardContent>
            </Card>
          ) : null}

          <DataGridCard
            title="MIDAS result grid"
            description={
              rows.length > 0
                ? `${rows.length} rows • ${headers.length} columns • Missing candidates ${result?.summary.missing_count ?? 0}`
                : "Generate a report to inspect MIDAS rows."
            }
            rows={rows}
            columns={headers}
            emptyText="Generate a report to inspect MIDAS rows."
            searchable
            exportable
            exportFilename="midas-tableau.csv"
            searchPlaceholder="Filter result rows"
            rowKey={(row, rowIndex) => `${String(row.assy_num || row.lot_id || "midas-row")}-${rowIndex}`}
            renderCell={(value) => renderCell(value)}
          />
        </div>
      </section>
    </AppShell>
  );
}
