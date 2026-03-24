"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Boxes, Layers3, Network, ScanSearch, Search } from "lucide-react";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";

import { DataGridCard } from "@/components/dashboard/data-grid-card";
import { ViewerWorkspaceShell } from "@/components/dashboard/viewer-workspace-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiClient } from "@/lib/apiClient";
import type {
  PsidViewerFlowResponse,
  PsidViewerProcessesResponse,
  PsidViewerPsidsResponse,
} from "@/lib/psid-viewer-types";

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Request failed";
}

function makeGridColumns(width: number) {
  return ["row_label", ...Array.from({ length: width }, (_, index) => `col_${String(index + 1).padStart(2, "0")}`)];
}

function buildGridRows(rows: string[][], width: number) {
  return rows.map((row, rowIndex) => {
    const gridRow: Record<string, unknown> = { row_label: `Row ${rowIndex + 1}` };
    for (let index = 0; index < width; index += 1) {
      gridRow[`col_${String(index + 1).padStart(2, "0")}`] = row[index] || "";
    }
    return gridRow;
  });
}

export function PsidViewerClient() {
  const [selectedProcess, setSelectedProcess] = useState("");
  const [psidInput, setPsidInput] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const processesQuery = useQuery({
    queryKey: ["psid-viewer-processes"],
    queryFn: () => apiClient<PsidViewerProcessesResponse>("/api/psid-viewer/processes", { cache: "no-store" }),
    staleTime: 300000,
  });

  const psidGridMutation = useMutation({
    mutationFn: ({ process, page }: { process: string; page: number }) =>
      apiClient<PsidViewerPsidsResponse>(
        `/api/psid-viewer/psids?process=${encodeURIComponent(process)}&page=${encodeURIComponent(String(page))}`,
        { cache: "no-store" },
      ),
    onSuccess: (payload) => {
      setErrorMessage("");
      setMessage(payload.message || `Loaded PSID grid for ${payload.process}`);
    },
    onError: (error) => {
      setMessage("");
      setErrorMessage(getErrorMessage(error));
    },
  });

  const flowMutation = useMutation({
    mutationFn: (psid: string) =>
      apiClient<PsidViewerFlowResponse>(`/api/psid-viewer/flow?psid=${encodeURIComponent(psid)}`, { cache: "no-store" }),
    onSuccess: (payload) => {
      setErrorMessage("");
      setMessage(payload.message || `Loaded flow for ${payload.psid}`);
      if (payload.psid) {
        setPsidInput(payload.psid);
      }
    },
    onError: (error) => {
      setMessage("");
      setErrorMessage(getErrorMessage(error));
    },
  });

  const psidGrid = psidGridMutation.data;
  const flow = flowMutation.data;

  const gridColumns = useMemo(() => makeGridColumns(psidGrid?.width ?? 20), [psidGrid?.width]);
  const gridRows = useMemo(() => buildGridRows(psidGrid?.rows ?? [], psidGrid?.width ?? 20), [psidGrid?.rows, psidGrid?.width]);
  const flowRows = flow?.rows ?? [];
  const flowColumns = flow?.columns ?? [];

  function loadPsidGrid(process: string, page: number) {
    if (!process) {
      setErrorMessage("Please select a process first.");
      setMessage("");
      return;
    }
    psidGridMutation.mutate({ process, page });
  }

  function loadFlow(psid: string) {
    const normalized = psid.trim();
    if (!normalized) {
      setErrorMessage("Please enter a valid PSID.");
      setMessage("");
      return;
    }
    flowMutation.mutate(normalized);
  }

  function handleGridSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    loadPsidGrid(selectedProcess, 1);
  }

  function handleFlowSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    loadFlow(psidInput);
  }

  function renderGridCell(value: unknown, _row: Record<string, unknown>, column: string): ReactNode {
    if (column === "row_label") {
      return typeof value === "string" && value ? value : "-";
    }
    const psid = String(value || "").trim();
    if (!psid) {
      return "-";
    }
    return (
      <button
        type="button"
        className="font-semibold text-primary underline-offset-2 hover:underline"
        onClick={() => loadFlow(psid)}
      >
        {psid}
      </button>
    );
  }

  const pagination = psidGrid?.pagination;

  return (
    <ViewerWorkspaceShell
      title="PSID Viewer"
      description="Reusable viewer-shell implementation backed by Django APIs for process lookup, PSID grid navigation, and per-PSID flow inspection."
      badge="Viewer shell live"
      summary="This is the first business page on the shared viewer shell. It keeps the read/search/detail pattern stable while reusing the legacy RTS query logic underneath."
      stats={[
        { label: "Processes", value: processesQuery.data?.processes.length ?? 0, hint: "Available RTS descriptions", icon: Search },
        { label: "Grid rows", value: pagination?.total_rows ?? 0, hint: "20-column PSID grid rows", icon: Boxes },
        { label: "Grid page", value: pagination ? `${pagination.page_number}/${pagination.total_pages}` : "-", hint: "Current PSID page", icon: Layers3 },
        { label: "Flow steps", value: flowRows.length, hint: flow?.psid ? `Selected: ${flow.psid}` : "No PSID selected", icon: Network },
      ]}
      sidebar={
        <>
          <Card className="surface-panel border-border/60 bg-card/85">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Search className="h-4 w-4" />
                Process grid
              </CardTitle>
              <CardDescription>Load the PSID grid for a process, then click any PSID cell to inspect its flow.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={handleGridSubmit}>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">Process</label>
                  <select
                    value={selectedProcess}
                    onChange={(event) => setSelectedProcess(event.target.value)}
                    className="h-10 rounded-2xl border border-border/70 bg-background px-3 text-sm"
                  >
                    <option value="">Select process</option>
                    {(processesQuery.data?.processes ?? []).map((process) => (
                      <option key={process} value={process}>
                        {process}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" className="rounded-full" disabled={psidGridMutation.isPending}>
                    {psidGridMutation.isPending ? "Loading..." : "Load PSID grid"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full"
                    disabled={!selectedProcess}
                    onClick={() => loadPsidGrid(selectedProcess, 1)}
                  >
                    Refresh
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="surface-panel border-border/60 bg-card/85">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ScanSearch className="h-4 w-4" />
                Flow lookup
              </CardTitle>
              <CardDescription>Paste a PSID directly if you already know the exact identifier.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={handleFlowSubmit}>
                <div className="grid gap-2">
                  <label className="text-sm font-medium">PSID</label>
                  <Input value={psidInput} onChange={(event) => setPsidInput(event.target.value)} placeholder="PSID" autoComplete="off" />
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" className="rounded-full" disabled={flowMutation.isPending}>
                    {flowMutation.isPending ? "Loading..." : "Load flow"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full"
                    onClick={() => {
                      setPsidInput("");
                      flowMutation.reset();
                    }}
                  >
                    Reset
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="surface-panel border-border/60 bg-card/85">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Runtime notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              {(processesQuery.data?.notes ?? []).map((note) => (
                <p key={note}>{note}</p>
              ))}
              <p>The legacy Django page still exists at the backend route `/psid-viewer/` for parity comparison when needed.</p>
            </CardContent>
          </Card>
        </>
      }
    >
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

      {pagination ? (
        <Card className="surface-panel border-border/60 bg-card/85">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Grid pagination</CardTitle>
            <CardDescription>
              Page {pagination.page_number} of {pagination.total_pages} • {pagination.total_rows} grid rows
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              disabled={!pagination.has_previous || !selectedProcess}
              onClick={() => loadPsidGrid(selectedProcess, pagination.previous_page_number || 1)}
            >
              Previous page
            </Button>
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              disabled={!pagination.has_next || !selectedProcess}
              onClick={() => loadPsidGrid(selectedProcess, pagination.next_page_number || pagination.page_number)}
            >
              Next page
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <DataGridCard
        title="PSID grid"
        description={psidGrid?.message || "Load a process to inspect PSID coverage in grid form."}
        rows={gridRows}
        columns={gridColumns}
        emptyText="Load a process to populate the PSID grid."
        searchable
        exportable
        exportFilename="psid-viewer-grid.csv"
        searchPlaceholder="Filter visible PSID grid cells"
        renderCell={renderGridCell}
        rowKey={(row, rowIndex) => `${row.row_label || "psid-grid"}-${rowIndex}`}
      />

      <DataGridCard
        title={flow?.title || "PSID flow"}
        description={flow?.message || "Select a PSID from the grid or run a direct flow lookup."}
        rows={flowRows}
        columns={flowColumns}
        emptyText="No PSID flow selected yet."
        searchable
        exportable
        exportFilename="psid-viewer-flow.csv"
        searchPlaceholder="Filter flow rows"
        rowKey={(row, rowIndex) => `${flow?.psid || "flow"}-${rowIndex}`}
      />
    </ViewerWorkspaceShell>
  );
}
