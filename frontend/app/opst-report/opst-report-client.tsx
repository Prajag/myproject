"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { AlertTriangle, FileBarChart, Filter, Layers3, Package2, Search } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";

import { AppShell } from "@/components/dashboard/app-shell";
import { DataGridCard } from "@/components/dashboard/data-grid-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/apiClient";
import type {
  OpstReportDisplayOption,
  OpstReportOptionsResponse,
  OpstReportQueryResponse,
} from "@/lib/opst-report-types";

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

function optionStateFromOptions(options: OpstReportDisplayOption[]) {
  return Object.fromEntries(options.map((option) => [option.key, option.default])) as Record<string, boolean>;
}

export function OpstReportClient() {
  const [queryType, setQueryType] = useState<string | null>(null);
  const [selectionType, setSelectionType] = useState<string | null>(null);
  const [sbrNumbers, setSbrNumbers] = useState("");
  const [staticDaysMoreThan, setStaticDaysMoreThan] = useState("");
  const [displayOptions, setDisplayOptions] = useState<Record<string, boolean> | null>(null);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const optionsQuery = useQuery({
    queryKey: ["opst-report-options"],
    queryFn: () => apiClient<OpstReportOptionsResponse>("/api/opst-report/options", { cache: "no-store" }),
    staleTime: 300000,
  });

  const defaultQueryType = optionsQuery.data?.default_query_type || "Summary";
  const defaultSelectionType = optionsQuery.data?.default_selection_type || "sel";
  const defaultDisplayOptions = useMemo(
    () => optionStateFromOptions(optionsQuery.data?.display_options ?? []),
    [optionsQuery.data?.display_options],
  );
  const effectiveQueryType = queryType ?? defaultQueryType;
  const effectiveSelectionType = selectionType ?? defaultSelectionType;
  const effectiveDisplayOptions = displayOptions ?? defaultDisplayOptions;

  const queryMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiClient<OpstReportQueryResponse>("/api/opst-report/query", {
        method: "POST",
        json: payload,
      }),
    onSuccess: (payload) => {
      setErrorMessage("");
      setMessage(
        payload.row_count > 0
          ? `Loaded ${payload.row_count} OPST rows across ${payload.summary.distinct_lot_count} lots.`
          : "No data found for the specified criteria.",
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
  const supportedDisplayCount = useMemo(
    () => (optionsQuery.data?.display_options ?? []).filter((option) => option.supported).length,
    [optionsQuery.data?.display_options],
  );

  const cards = [
    {
      label: "Rows",
      value: result?.summary.row_count ?? 0,
      hint: `Columns: ${result?.summary.column_count ?? 0}`,
      icon: FileBarChart,
    },
    {
      label: "Distinct lots",
      value: result?.summary.distinct_lot_count ?? 0,
      hint: `First lot: ${result?.summary.first_lot || "-"}`,
      icon: Package2,
    },
    {
      label: "Distinct steps",
      value: result?.summary.distinct_step_count ?? 0,
      hint: `Owners: ${result?.summary.distinct_owner_count ?? 0}`,
      icon: Layers3,
    },
    {
      label: "Total curqty",
      value: result?.summary.total_curqty ?? 0,
      hint: `Supported display toggles: ${supportedDisplayCount}`,
      icon: Filter,
    },
  ];

  function toggleDisplayOption(key: string) {
    setDisplayOptions((current) => {
      const base = current ?? defaultDisplayOptions;
      return { ...base, [key]: !base[key] };
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");

    queryMutation.mutate({
      query_type: effectiveQueryType,
      waf_selection_type: effectiveSelectionType,
      sbr_numbers: sbrNumbers,
      static_days_more_than: staticDaysMoreThan ? Number(staticDaysMoreThan) : null,
      ...effectiveDisplayOptions,
    });
  }

  function resetForm() {
    setQueryType(null);
    setSelectionType(null);
    setSbrNumbers("");
    setStaticDaysMoreThan("");
    setDisplayOptions(null);
    setMessage("");
    setErrorMessage("");
    queryMutation.reset();
  }

  return (
    <AppShell
      title="OPST Report"
      description="First business-report slice on the modern stack, with a focused Django API contract, compatibility notes for legacy-only filters, and a searchable/exportable result grid."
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
              <CardTitle className="flex items-center gap-2 text-base">
                <Search className="h-4 w-4" />
                Report controls
              </CardTitle>
              <CardDescription>Start with SBR numbers and static-day filtering. Unsupported legacy controls are still visible as planned toggles.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Report type</label>
                  <select
                    value={effectiveQueryType}
                    onChange={(event) => setQueryType(event.target.value)}
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                  >
                    {(optionsQuery.data?.query_types ?? []).map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-2">
                  <label className="text-sm font-medium">Primary selection mode</label>
                  <select
                    value={effectiveSelectionType}
                    onChange={(event) => setSelectionType(event.target.value)}
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                  >
                    {(optionsQuery.data?.selection_types ?? []).map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-2">
                  <label className="text-sm font-medium">SBR Numbers</label>
                  <textarea
                    className="min-h-[180px] w-full rounded-2xl border border-input bg-background/80 px-4 py-3 text-sm shadow-sm"
                    placeholder="Enter SBR numbers, one per line"
                    value={sbrNumbers}
                    onChange={(event) => setSbrNumbers(event.target.value)}
                  />
                </div>

                <div className="grid gap-2">
                  <label className="text-sm font-medium">Static days more than</label>
                  <Input
                    type="number"
                    min={0}
                    value={staticDaysMoreThan}
                    onChange={(event) => setStaticDaysMoreThan(event.target.value)}
                    placeholder="0"
                  />
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-medium">Display options</p>
                    <p className="text-xs text-muted-foreground">Live options affect the current query builder. Planned options stay visible for parity planning.</p>
                  </div>
                  <div className="grid gap-2">
                    {(optionsQuery.data?.display_options ?? []).map((option) => (
                      <label key={option.key} className="rounded-2xl border border-border/60 bg-background/70 px-3 py-3 text-sm">
                        <div className="flex items-center justify-between gap-3">
                          <span className="flex items-center gap-2 font-medium">
                            <input
                              type="checkbox"
                              checked={Boolean(effectiveDisplayOptions[option.key])}
                              onChange={() => toggleDisplayOption(option.key)}
                            />
                            {option.label}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                              option.supported
                                ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border border-amber-200 bg-amber-50 text-amber-700"
                            }`}
                          >
                            {option.supported ? "Live" : "Planned"}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">{option.note}</p>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button type="submit" className="rounded-full" disabled={queryMutation.isPending}>
                    {queryMutation.isPending ? "Loading..." : "Generate report"}
                  </Button>
                  <Button type="button" variant="outline" className="rounded-full" onClick={resetForm}>
                    Reset
                  </Button>
                  <Button asChild type="button" variant="ghost" className="rounded-full">
                    <a href="/opst/" target="_blank" rel="noreferrer">Open legacy page</a>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="surface-panel border-border/60 bg-card/85">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">API notes</CardTitle>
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

          {result?.compatibility_notes?.length ? (
            <Card className="border-amber-200 bg-amber-50/70">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base text-amber-900">
                  <AlertTriangle className="h-4 w-4" />
                  Compatibility notes
                </CardTitle>
                <CardDescription className="text-amber-800">Some requested filters or display toggles are still being tracked for parity and are not active in the SQL builder yet.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-amber-900">
                {result.compatibility_notes.map((note) => (
                  <p key={note}>• {note}</p>
                ))}
              </CardContent>
            </Card>
          ) : null}

          <DataGridCard
            title="OPST result grid"
            description={rows.length > 0 ? `${rows.length} rows • ${headers.length} columns` : "Generate a report to inspect result rows."}
            rows={rows}
            columns={headers}
            emptyText="Generate a report to inspect result rows."
            searchable
            exportable
            exportFilename="opst-report.csv"
            searchPlaceholder="Filter report rows"
            rowKey={(row, rowIndex) => `${String(row.lotid || row.assembly || "opst-row")}-${rowIndex}`}
            renderCell={(value) => renderCell(value)}
          />
        </div>
      </section>
    </AppShell>
  );
}
