"use client";

import { Download, FilterX } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type DataGridCardProps = {
  title: string;
  description?: string;
  rows: Array<Record<string, unknown>>;
  emptyText: string;
  maxRows?: number;
  columns?: string[];
  searchable?: boolean;
  exportable?: boolean;
  exportFilename?: string;
  searchPlaceholder?: string;
  renderCell?: (value: unknown, row: Record<string, unknown>, column: string) => ReactNode;
  rowKey?: (row: Record<string, unknown>, rowIndex: number) => string;
};

function renderCellText(value: unknown): string {
  if (value === null || value === undefined) return "-";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function getHeaders(rows: Array<Record<string, unknown>>) {
  const ordered = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) ordered.add(key);
  }
  return Array.from(ordered);
}

function toColumnLabel(value: string) {
  return value.replaceAll("_", " ").toUpperCase();
}

function csvEscape(value: string) {
  if (/[",\n]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

function downloadCsv(filename: string, columns: string[], rows: Array<Record<string, unknown>>) {
  const header = columns.map((column) => csvEscape(column)).join(",");
  const lines = rows.map((row) => columns.map((column) => csvEscape(renderCellText(row[column]))).join(","));
  const csv = [header, ...lines].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function DataGridCard({
  title,
  description,
  rows,
  emptyText,
  maxRows = 120,
  columns,
  searchable = false,
  exportable = false,
  exportFilename = "data-grid.csv",
  searchPlaceholder = "Filter visible rows",
  renderCell,
  rowKey,
}: DataGridCardProps) {
  const [search, setSearch] = useState("");

  const headers = useMemo(() => columns ?? getHeaders(rows), [columns, rows]);
  const term = search.trim().toLowerCase();
  const filteredRows = useMemo(() => {
    if (!term) {
      return rows;
    }
    return rows.filter((row) => headers.some((header) => renderCellText(row[header]).toLowerCase().includes(term)));
  }, [headers, rows, term]);
  const visibleRows = useMemo(() => filteredRows.slice(0, maxRows), [filteredRows, maxRows]);

  return (
    <Card className="surface-panel border-border/60 bg-card/85">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>
          {description ?? `${filteredRows.length} rows`}
          {filteredRows.length > maxRows ? ` (showing first ${maxRows})` : ""}
          {term ? ` • filtered from ${rows.length}` : ""}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {searchable || exportable ? (
          <div className="flex flex-wrap items-center gap-3">
            {searchable ? (
              <>
                <Input
                  className="min-w-[260px] max-w-[420px]"
                  placeholder={searchPlaceholder}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <Button type="button" variant="outline" className="rounded-full" onClick={() => setSearch("")}>
                  <FilterX className="mr-2 h-4 w-4" />
                  Clear filter
                </Button>
              </>
            ) : null}
            {exportable ? (
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                disabled={filteredRows.length === 0}
                onClick={() => downloadCsv(exportFilename, headers, filteredRows)}
              >
                <Download className="mr-2 h-4 w-4" />
                Export CSV
              </Button>
            ) : null}
          </div>
        ) : null}
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          <div className="overflow-auto rounded-2xl border border-border/60">
            <table className="min-w-full text-sm">
              <thead className="sticky top-0 z-10 bg-secondary/90 text-left text-muted-foreground backdrop-blur">
                <tr>
                  {headers.map((header) => (
                    <th key={header} className="whitespace-nowrap border-b border-border/60 px-3 py-2 font-medium">
                      {toColumnLabel(header)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row, rowIndex) => (
                  <tr
                    key={rowKey ? rowKey(row, rowIndex) : String(rowIndex)}
                    className="border-b border-border/50 align-top odd:bg-background/70 even:bg-background/30"
                  >
                    {headers.map((header) => (
                      <td key={`${rowIndex}-${header}`} className="max-w-[360px] whitespace-pre-wrap break-words px-3 py-2 font-mono text-xs text-foreground/90">
                        {renderCell ? renderCell(row[header], row, header) : renderCellText(row[header])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
