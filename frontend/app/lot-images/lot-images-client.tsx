"use client";
/* eslint-disable @next/next/no-img-element */

import { useMutation, useQuery } from "@tanstack/react-query";
import { BarChart3, Download, Filter, ImageIcon, Info, Layers3, Search } from "lucide-react";
import { useDeferredValue, useMemo, useState, type FormEvent } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { AppShell } from "@/components/dashboard/app-shell";
import { DataGridCard } from "@/components/dashboard/data-grid-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/apiClient";
import type {
  LookupOption,
  LotImageRecord,
  LotImagesCategoriesResponse,
  LotImagesFilterValuesResponse,
  LotImagesQueryResponse,
  LotImagesSummary,
} from "@/lib/lot-images-types";

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Request failed";
}

function renderImageUrl(row: LotImageRecord) {
  return row.display_image || row.resize_image || row.raw_image || "";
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

function getDefaultFilterAttr(processValue: string) {
  const config = processValue.split(";", 2)[1] || "";
  return config.split(",", 1)[0]?.trim() || "";
}

function getRowKey(row: LotImageRecord) {
  return row.row_id || [row.category, row.captured_at, row.hd_num, row.defect_code, row.bc_num].join("|");
}

function buildGridRows(rows: LotImageRecord[]) {
  return rows.map((row) => ({
    row_key: getRowKey(row),
    inspect: "",
    category: row.category,
    captured_at: row.captured_at,
    hd_num: row.hd_num,
    defect_status: row.defect_status,
    defect_code: row.defect_code,
    bc_num: row.bc_num,
    preview: "",
    attr_count: Object.keys(row.attrs || {}).length,
  }));
}

function escapeCsvValue(value: unknown) {
  const stringValue = value === null || value === undefined ? "" : String(value);
  const escaped = stringValue.replaceAll('"', '""');
  return `"${escaped}"`;
}

function downloadCsv(filename: string, rows: LotImageRecord[], attrKeys: string[]) {
  if (rows.length === 0 || typeof window === "undefined") {
    return;
  }

  const columns = [
    "category",
    "captured_at",
    "hd_num",
    "defect_status",
    "defect_code",
    "bc_num",
    "display_image",
    "resize_image",
    "raw_image",
    ...attrKeys.map((key) => `attr:${key}`),
  ];

  const lines = [
    columns.join(","),
    ...rows.map((row) =>
      columns
        .map((column) => {
          if (column.startsWith("attr:")) {
            return escapeCsvValue(row.attrs[column.slice(5)] || "");
          }
          return escapeCsvValue(row[column as keyof LotImageRecord]);
        })
        .join(","),
    ),
  ];

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.URL.revokeObjectURL(url);
}

function matchesTableSearch(row: LotImageRecord, query: string) {
  if (!query) {
    return true;
  }

  const attrEntries = Object.entries(row.attrs || {}).flatMap(([key, value]) => [key, value]);
  const haystack = [
    row.category,
    row.captured_at,
    row.hd_num,
    row.defect_status,
    row.defect_code,
    row.bc_num,
    ...attrEntries,
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(query);
}

function buildVisibleSummary(rows: LotImageRecord[]): LotImagesSummary {
  const categoryCounts = new Map<string, number>();
  const statusCounts = new Map<string, number>();
  const hdNums = new Set<string>();
  const bcNums = new Set<string>();
  const defectCodes = new Set<string>();
  const attrKeys = new Set<string>();

  let previewableCount = 0;
  let resizeImageCount = 0;
  let rawImageCount = 0;
  let latestCapturedAt = "";

  rows.forEach((row) => {
    const category = row.category || "UNKNOWN";
    const status = row.defect_status || "UNKNOWN";
    categoryCounts.set(category, (categoryCounts.get(category) || 0) + 1);
    statusCounts.set(status, (statusCounts.get(status) || 0) + 1);

    if (renderImageUrl(row)) {
      previewableCount += 1;
    }
    if (row.resize_image) {
      resizeImageCount += 1;
    }
    if (row.raw_image) {
      rawImageCount += 1;
    }
    if (row.captured_at && row.captured_at > latestCapturedAt) {
      latestCapturedAt = row.captured_at;
    }
    if (row.hd_num) {
      hdNums.add(row.hd_num);
    }
    if (row.bc_num) {
      bcNums.add(row.bc_num);
    }
    if (row.defect_code) {
      defectCodes.add(row.defect_code);
    }
    Object.keys(row.attrs || {}).forEach((key) => {
      if (key) {
        attrKeys.add(key);
      }
    });
  });

  const toBreakdown = (source: Map<string, number>) =>
    [...source.entries()]
      .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
      .map(([label, count]) => ({ label, count }));

  return {
    total_records: rows.length,
    previewable_count: previewableCount,
    resize_image_count: resizeImageCount,
    raw_image_count: rawImageCount,
    latest_captured_at: latestCapturedAt || null,
    distinct_hd_num_count: hdNums.size,
    distinct_bc_num_count: bcNums.size,
    distinct_defect_code_count: defectCodes.size,
    available_attr_keys: [...attrKeys].sort((left, right) => left.localeCompare(right)),
    categories: toBreakdown(categoryCounts),
    statuses: toBreakdown(statusCounts),
  };
}

export function LotImagesClient() {
  const [lotId, setLotId] = useState("");
  const [process, setProcess] = useState("");
  const [category, setCategory] = useState("");
  const [filterAttr, setFilterAttr] = useState("");
  const [selectedFilterValues, setSelectedFilterValues] = useState<string[]>([]);
  const [tableSearch, setTableSearch] = useState("");
  const [selectedRowId, setSelectedRowId] = useState("");
  const [showAllImages, setShowAllImages] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const deferredSearch = useDeferredValue(tableSearch.trim().toLowerCase());

  const processQuery = useQuery({
    queryKey: ["lot-images", "processes"],
    queryFn: () => apiClient<LookupOption[]>("/api/lot-images/processes", { cache: "no-store" }),
    staleTime: 300000,
  });

  const filtersQuery = useQuery({
    queryKey: ["lot-images", "filters"],
    queryFn: () => apiClient<LookupOption[]>("/api/lot-images/filters", { cache: "no-store" }),
    staleTime: 300000,
  });

  const categoriesQuery = useQuery({
    queryKey: ["lot-images", "categories", lotId, process],
    queryFn: () =>
      apiClient<LotImagesCategoriesResponse>(
        `/api/lot-images/categories?lot_id=${encodeURIComponent(lotId)}&process=${encodeURIComponent(process)}`,
        { cache: "no-store" },
      ),
    enabled: Boolean(lotId.trim() && process),
    staleTime: 60000,
  });

  const availableCategories = categoriesQuery.data?.categories ?? [];
  const effectiveCategory = category && availableCategories.includes(category) ? category : "";

  const filterValuesQuery = useQuery({
    queryKey: ["lot-images", "filter-values", lotId, process, effectiveCategory, filterAttr],
    queryFn: () => {
      const params = new URLSearchParams({ lot_id: lotId, process, attr_name: filterAttr });
      if (effectiveCategory) {
        params.set("category", effectiveCategory);
      }
      return apiClient<LotImagesFilterValuesResponse>(`/api/lot-images/filter-values?${params.toString()}`, {
        cache: "no-store",
      });
    },
    enabled: Boolean(lotId.trim() && process && filterAttr),
    staleTime: 60000,
  });

  const availableFilterValues = useMemo(() => filterValuesQuery.data?.values ?? [], [filterValuesQuery.data?.values]);
  const effectiveSelectedFilterValues = useMemo(
    () => selectedFilterValues.filter((value) => availableFilterValues.includes(value)),
    [availableFilterValues, selectedFilterValues],
  );

  const queryMutation = useMutation({
    mutationFn: (payload: {
      lot_id: string;
      process: string;
      category: string;
      filter_attr: string;
      filter_values: string[];
    }) => apiClient<LotImagesQueryResponse>("/api/lot-images/query", { method: "POST", json: payload }),
    onSuccess: (queryResult) => {
      setErrorMessage("");
      setTableSearch("");
      setSelectedRowId("");
      setShowAllImages(false);
      setMessage(`Loaded ${queryResult.summary.total_records} image rows (${queryResult.previewable_rows} previewable) for ${queryResult.lot_id}.`);
    },
    onError: (error) => {
      setMessage("");
      setErrorMessage(getErrorMessage(error));
    },
  });

  const result = queryMutation.data;
  const rows = useMemo(() => result?.rows ?? [], [result?.rows]);
  const summary = result?.summary;
  const availableAttrKeys = useMemo(
    () => result?.available_attr_keys ?? summary?.available_attr_keys ?? [],
    [result?.available_attr_keys, summary?.available_attr_keys],
  );
  const filteredRows = useMemo(
    () => rows.filter((row) => matchesTableSearch(row, deferredSearch)),
    [deferredSearch, rows],
  );
  const visibleSummary = useMemo(() => buildVisibleSummary(filteredRows), [filteredRows]);
  const categoryData = useMemo(() => visibleSummary.categories, [visibleSummary.categories]);
  const statusData = useMemo(() => visibleSummary.statuses, [visibleSummary.statuses]);
  const imageRows = useMemo(() => filteredRows.filter((row) => Boolean(renderImageUrl(row))), [filteredRows]);
  const visibleImageRows = useMemo(() => (showAllImages ? imageRows : imageRows.slice(0, 24)), [imageRows, showAllImages]);
  const tableRows = useMemo(() => filteredRows.slice(0, 150), [filteredRows]);
  const gridRows = useMemo(() => buildGridRows(filteredRows), [filteredRows]);
  const rowMap = useMemo(() => new Map(filteredRows.map((row) => [getRowKey(row), row])), [filteredRows]);
  const hasScopedTableFilter = Boolean(deferredSearch);

  const selectedRow = useMemo(
    () => filteredRows.find((row) => getRowKey(row) === selectedRowId) ?? filteredRows[0] ?? null,
    [filteredRows, selectedRowId],
  );
  const selectedRowKey = selectedRow ? getRowKey(selectedRow) : "";
  const selectedRowAttrs = useMemo(() => {
    if (!selectedRow) {
      return [] as Array<[string, string]>;
    }
    const selectedAttrs = selectedRow.attrs || {};
    const preferredKeys = availableAttrKeys.filter((key) => key in selectedAttrs);
    const extraKeys = Object.keys(selectedAttrs)
      .filter((key) => !preferredKeys.includes(key))
      .sort((left, right) => left.localeCompare(right));
    return [...preferredKeys, ...extraKeys].map((key) => [key, selectedAttrs[key]] as [string, string]);
  }, [availableAttrKeys, selectedRow]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");
    if (!lotId.trim() || !process) {
      setErrorMessage("Lot ID and Process are required.");
      return;
    }

    queryMutation.mutate({
      lot_id: lotId.trim().toUpperCase(),
      process,
      category: effectiveCategory,
      filter_attr: filterAttr,
      filter_values: effectiveSelectedFilterValues,
    });
  }

  function toggleFilterValue(value: string) {
    setSelectedFilterValues((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
  }

  function resetWorkspace() {
    setLotId("");
    setProcess("");
    setCategory("");
    setFilterAttr("");
    setSelectedFilterValues([]);
    setTableSearch("");
    setSelectedRowId("");
    setShowAllImages(false);
    setMessage("");
    setErrorMessage("");
    queryMutation.reset();
  }

  function handleExportCsv() {
    const filename = [result?.lot_id || lotId || "lot-images", process.split(";", 1)[0] || "process", "rows.csv"]
      .filter(Boolean)
      .join("-")
      .replaceAll(/\s+/g, "_");
    downloadCsv(filename, filteredRows, availableAttrKeys);
  }

  function renderGridCell(value: unknown, row: Record<string, unknown>, column: string) {
    const rowKey = String(row.row_key || "");
    const originalRow = rowMap.get(rowKey);
    if (!originalRow) {
      return renderCell(value);
    }

    if (column === "inspect") {
      const isSelected = rowKey === selectedRowKey;
      return (
        <Button type="button" variant={isSelected ? "default" : "outline"} className="rounded-full" onClick={() => setSelectedRowId(rowKey)}>
          {isSelected ? "Selected" : "Inspect"}
        </Button>
      );
    }

    if (column === "preview") {
      return (
        <div className="flex flex-wrap gap-2">
          {originalRow.resize_image ? (
            <a href={originalRow.resize_image} target="_blank" rel="noreferrer" className="text-primary underline-offset-4 hover:underline">
              Resize
            </a>
          ) : null}
          {originalRow.raw_image ? (
            <a href={originalRow.raw_image} target="_blank" rel="noreferrer" className="text-primary underline-offset-4 hover:underline">
              Raw
            </a>
          ) : !originalRow.resize_image ? (
            <span className="text-muted-foreground">-</span>
          ) : null}
        </div>
      );
    }

    return renderCell(value);
  }

  return (
    <AppShell
      title="Lot Images"
      description="Dedicated lot image workspace on the modern stack, with process/category lookup, image filters, preview gallery, export, and row-level inspection sourced from Django APIs."
    >
      <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card className="surface-panel border-border/60 bg-card/85">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Search className="h-4 w-4" />
                Query Workspace
              </CardTitle>
              <CardDescription>
                Choose process, optional category, and image attributes before loading the result set.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Lot ID</label>
                  <Input value={lotId} onChange={(event) => setLotId(event.target.value)} placeholder="LOT ID" autoComplete="off" />
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Process</label>
                  <select
                    value={process}
                    onChange={(event) => {
                      const nextProcess = event.target.value;
                      setProcess(nextProcess);
                      setCategory("");
                      setSelectedFilterValues([]);
                      setFilterAttr(getDefaultFilterAttr(nextProcess));
                    }}
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                  >
                    <option value="">Select process</option>
                    {(processQuery.data ?? []).map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.text}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Category</label>
                  <select
                    value={effectiveCategory}
                    onChange={(event) => {
                      setCategory(event.target.value);
                      setSelectedFilterValues([]);
                    }}
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                    disabled={!lotId.trim() || !process || categoriesQuery.isPending}
                  >
                    <option value="">All categories</option>
                    {(categoriesQuery.data?.categories ?? []).map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Filter attribute</label>
                  <select
                    value={filterAttr}
                    onChange={(event) => {
                      setFilterAttr(event.target.value);
                      setSelectedFilterValues([]);
                    }}
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                  >
                    <option value="">No attribute filter</option>
                    {(filtersQuery.data ?? []).map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.text}
                      </option>
                    ))}
                  </select>
                </div>
                {filterAttr ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium">Filter values</label>
                      <Button
                        type="button"
                        variant="ghost"
                        className="h-8 rounded-full px-0 text-primary"
                        onClick={() => setSelectedFilterValues([])}
                      >
                        Clear
                      </Button>
                    </div>
                    <div className="max-h-56 space-y-2 overflow-auto pr-1">
                      {availableFilterValues.map((value) => (
                        <label
                          key={value}
                          className="flex items-center gap-3 rounded-2xl border border-border/50 bg-background/70 px-3 py-2 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={effectiveSelectedFilterValues.includes(value)}
                            onChange={() => toggleFilterValue(value)}
                            className="h-4 w-4 accent-primary"
                          />
                          <span className="truncate">{value}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ) : null}
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" className="rounded-full" disabled={queryMutation.isPending}>
                    {queryMutation.isPending ? "Loading..." : "Load images"}
                  </Button>
                  <Button type="button" variant="outline" className="rounded-full" onClick={resetWorkspace}>
                    Reset
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
          <Card className="border-border/60 bg-background/70">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Filter className="h-4 w-4" />
                Runtime lookups
              </CardTitle>
              <CardDescription>Django-backed process, category, and attribute values used by the new page.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <div>Processes: {(processQuery.data ?? []).length}</div>
              <div>Categories: {(categoriesQuery.data?.categories ?? []).length}</div>
              <div>Attribute values: {availableFilterValues.length}</div>
              <div>Available attrs in result: {availableAttrKeys.length}</div>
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
          {result?.notes?.length ? (
            <Card className="border-border/60 bg-background/80">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Info className="h-4 w-4" />
                  Workflow notes
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                {result.notes.map((note) => (
                  <p key={note}>{note}</p>
                ))}
              </CardContent>
            </Card>
          ) : null}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Card className="border-border/60 bg-card/80"><CardContent className="p-4"><p className="text-xs text-muted-foreground">Visible rows</p><p className="mt-2 text-2xl font-semibold">{visibleSummary.total_records}</p><p className="mt-1 text-xs text-muted-foreground">Loaded: {summary?.total_records ?? 0}</p></CardContent></Card>
            <Card className="border-border/60 bg-card/80"><CardContent className="p-4"><p className="text-xs text-muted-foreground">Previewable rows</p><p className="mt-2 text-2xl font-semibold">{visibleSummary.previewable_count}</p><p className="mt-1 text-xs text-muted-foreground">Rows with RESIZE or RAW image</p></CardContent></Card>
            <Card className="border-border/60 bg-card/80"><CardContent className="p-4"><p className="text-xs text-muted-foreground">Resize images</p><p className="mt-2 text-2xl font-semibold">{visibleSummary.resize_image_count}</p><p className="mt-1 text-xs text-muted-foreground">Preferred preview source</p></CardContent></Card>
            <Card className="border-border/60 bg-card/80"><CardContent className="p-4"><p className="text-xs text-muted-foreground">Raw images</p><p className="mt-2 text-2xl font-semibold">{visibleSummary.raw_image_count}</p><p className="mt-1 text-xs text-muted-foreground">Fallback when resize is missing</p></CardContent></Card>
            <Card className="border-border/60 bg-card/80"><CardContent className="p-4"><p className="text-xs text-muted-foreground">Distinct HD NUM</p><p className="mt-2 text-2xl font-semibold">{visibleSummary.distinct_hd_num_count}</p><p className="mt-1 text-xs text-muted-foreground">Distinct BC: {visibleSummary.distinct_bc_num_count}</p></CardContent></Card>
            <Card className="border-border/60 bg-card/80"><CardContent className="p-4"><p className="text-xs text-muted-foreground">Distinct defect codes</p><p className="mt-2 text-2xl font-semibold">{visibleSummary.distinct_defect_code_count}</p><p className="mt-1 text-xs text-muted-foreground">Latest captured: {visibleSummary.latest_captured_at ?? "-"}</p></CardContent></Card>
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <Card className="border-border/60 bg-card/85"><CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><BarChart3 className="h-4 w-4" />Category breakdown</CardTitle><CardDescription>{hasScopedTableFilter ? "Scoped to the current result search." : "All rows in the current query result."}</CardDescription></CardHeader><CardContent>{categoryData.length === 0 ? <p className="text-sm text-muted-foreground">Load data to see category distribution.</p> : <div className="h-[280px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={categoryData}><CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.24)" /><XAxis dataKey="label" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="count" fill="#2563eb" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div>}</CardContent></Card>
            <Card className="border-border/60 bg-card/85"><CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Layers3 className="h-4 w-4" />Defect status</CardTitle><CardDescription>{hasScopedTableFilter ? "Scoped to the current result search." : "All rows in the current query result."}</CardDescription></CardHeader><CardContent>{statusData.length === 0 ? <p className="text-sm text-muted-foreground">Load data to see defect status distribution.</p> : <div className="h-[280px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={statusData}><CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.24)" /><XAxis dataKey="label" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} /><Tooltip /><Bar dataKey="count" fill="#0f766e" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div>}</CardContent></Card>
          </div>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <Card className="border-border/60 bg-card/85">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Filter className="h-4 w-4" />
                  Result controls
                </CardTitle>
                <CardDescription>
                  Filter the current result set, export scoped rows, and decide how many preview cards to render.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
                  <Input
                    value={tableSearch}
                    onChange={(event) => setTableSearch(event.target.value)}
                    placeholder="Filter by category, HD_NUM, defect code, BC_NUM, or attribute value"
                    autoComplete="off"
                  />
                  <Button type="button" variant="outline" className="rounded-full" onClick={() => setTableSearch("")}>Clear filter</Button>
                  <Button type="button" variant="outline" className="rounded-full" disabled={filteredRows.length === 0} onClick={handleExportCsv}>
                    <Download className="mr-2 h-4 w-4" />
                    Export CSV
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full"
                    disabled={imageRows.length <= 24}
                    onClick={() => setShowAllImages((current) => !current)}
                  >
                    {showAllImages ? "Show first 24" : "Show all images"}
                  </Button>
                </div>
                <div className="grid gap-3 text-sm text-muted-foreground md:grid-cols-2 xl:grid-cols-4">
                  <div>Showing {filteredRows.length} of {rows.length} rows</div>
                  <div>Previewable {visibleSummary.previewable_count} of {imageRows.length} image rows</div>
                  <div>Distinct BC {visibleSummary.distinct_bc_num_count}</div>
                  <div>Latest captured {visibleSummary.latest_captured_at ?? "-"}</div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-border/60 bg-card/85">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ImageIcon className="h-4 w-4" />
                  Row inspector
                </CardTitle>
                <CardDescription>
                  Select a gallery card or detail row to inspect full metadata.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!selectedRow ? (
                  <p className="text-sm text-muted-foreground">Load and filter a result set to inspect a specific row.</p>
                ) : (
                  <div className="space-y-4 text-sm">
                    <div className="rounded-2xl border border-border/60 bg-background/70 p-3">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div><span className="text-xs text-muted-foreground">Category</span><div className="font-medium">{selectedRow.category || "-"}</div></div>
                        <div><span className="text-xs text-muted-foreground">Captured</span><div className="font-medium">{selectedRow.captured_at || "-"}</div></div>
                        <div><span className="text-xs text-muted-foreground">HD NUM</span><div className="font-medium">{selectedRow.hd_num || "-"}</div></div>
                        <div><span className="text-xs text-muted-foreground">BC NUM</span><div className="font-medium">{selectedRow.bc_num || "-"}</div></div>
                        <div><span className="text-xs text-muted-foreground">Defect status</span><div className="font-medium">{selectedRow.defect_status || "-"}</div></div>
                        <div><span className="text-xs text-muted-foreground">Defect code</span><div className="font-medium">{selectedRow.defect_code || "-"}</div></div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {selectedRow.resize_image ? <a href={selectedRow.resize_image} target="_blank" rel="noreferrer" className="text-primary underline-offset-4 hover:underline">Open resize</a> : null}
                        {selectedRow.raw_image ? <a href={selectedRow.raw_image} target="_blank" rel="noreferrer" className="text-primary underline-offset-4 hover:underline">Open raw</a> : null}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-border/60 bg-background/70 p-3">
                      <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Attributes</div>
                      {selectedRowAttrs.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No attribute data on the selected row.</p>
                      ) : (
                        <div className="max-h-64 space-y-2 overflow-auto pr-1">
                          {selectedRowAttrs.map(([key, value]) => (
                            <div key={key} className="flex items-start justify-between gap-4 rounded-xl border border-border/50 bg-background px-3 py-2">
                              <span className="font-medium text-foreground">{key}</span>
                              <span className="text-right text-muted-foreground">{value || "-"}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          <Card className="border-border/60 bg-card/85">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ImageIcon className="h-4 w-4" />
                Image gallery
              </CardTitle>
              <CardDescription>
                {visibleImageRows.length} of {imageRows.length} previewable rows{imageRows.length > 24 && !showAllImages ? " (showing first 24)" : ""}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {imageRows.length === 0 ? (
                <p className="text-sm text-muted-foreground">No previewable images found in the current result set.</p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {visibleImageRows.map((row) => {
                    const rowKey = getRowKey(row);
                    const isSelected = rowKey === selectedRowKey;
                    return (
                      <div key={rowKey} className={`overflow-hidden rounded-2xl border bg-background/80 ${isSelected ? "border-primary shadow-sm shadow-primary/20" : "border-border/60"}`}>
                        <div className="aspect-[4/3] bg-muted">
                          {renderImageUrl(row) ? (
                            <img src={renderImageUrl(row)} alt={`${row.category} ${row.hd_num}`} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">No image preview</div>
                          )}
                        </div>
                        <div className="space-y-3 p-4 text-sm">
                          <div>
                            <div className="font-medium text-foreground">{row.category || "Unknown category"}</div>
                            <div className="text-muted-foreground">HD: {row.hd_num || "-"} | Status: {row.defect_status || "-"}</div>
                            <div className="text-muted-foreground">{row.captured_at || "-"}</div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Button type="button" variant={isSelected ? "default" : "outline"} className="rounded-full" onClick={() => setSelectedRowId(rowKey)}>
                              {isSelected ? "Selected" : "Inspect"}
                            </Button>
                            {row.resize_image ? <a href={row.resize_image} target="_blank" rel="noreferrer" className="text-primary underline-offset-4 hover:underline">Resize</a> : null}
                            {row.raw_image ? <a href={row.raw_image} target="_blank" rel="noreferrer" className="text-primary underline-offset-4 hover:underline">Raw</a> : null}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
          <DataGridCard
            title="Detail rows"
            description={`${filteredRows.length} rows in scope${filteredRows.length > tableRows.length ? ` (showing first ${tableRows.length})` : ""}`}
            rows={gridRows}
            columns={["inspect", "category", "captured_at", "hd_num", "defect_status", "defect_code", "bc_num", "preview", "attr_count"]}
            emptyText="Run a lot-images query to inspect row-level detail."
            maxRows={150}
            searchable
            exportable
            exportFilename="lot-images-detail-grid.csv"
            searchPlaceholder="Filter visible detail rows"
            rowKey={(row) => String(row.row_key || "")}
            renderCell={renderGridCell}
          />
        </div>
      </div>
    </AppShell>
  );
}
