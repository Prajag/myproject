"use client";

import { CalendarRange, Download, ExternalLink, Filter, LoaderCircle, RefreshCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  OpYieldDashboardResponse,
  OpYieldDateRequestState,
  OpYieldSelectionState,
  OpYieldViewState,
} from "@/lib/op-yield-types";
import {
  OP_YIELD_DATE_GROUP_OPTIONS,
  OP_YIELD_GROUP_VIEW_OPTIONS,
  OP_YIELD_PERIOD_OPTIONS,
} from "@/lib/op-yield-logic";
import { cn } from "@/lib/utils";

type MultiSelectSectionProps = {
  title: string;
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
  description?: string;
};

function toggleOption(selected: string[], option: string, checked: boolean) {
  const next = new Set(selected);
  if (checked) {
    next.add(option);
  } else {
    next.delete(option);
  }
  return optionsOrder(Array.from(next));
}

function optionsOrder(values: string[]) {
  return [...values].sort((left, right) => left.localeCompare(right));
}

function MultiSelectSection({ title, options, selected, onChange, description }: MultiSelectSectionProps) {
  return (
    <section className="rounded-[1.4rem] border border-border/60 bg-background/70 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-foreground">{title}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {selected.length}/{options.length} selected
          </p>
          {description ? <p className="mt-2 max-w-[18rem] text-xs text-muted-foreground">{description}</p> : null}
        </div>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="ghost" onClick={() => onChange([])}>
            Clear
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => onChange(options)}>
            All
          </Button>
        </div>
      </div>

      <div className="mt-4 max-h-52 space-y-2 overflow-y-auto pr-1">
        {options.length ? (
          options.map((option) => {
            const checked = selected.includes(option);
            return (
              <label
                key={option}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-2xl border px-3 py-2.5 text-sm transition-colors",
                  checked ? "border-primary/40 bg-primary/10" : "border-border/60 bg-card/80 hover:bg-secondary/80",
                )}
              >
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                  checked={checked}
                  onChange={(event) => onChange(toggleOption(selected, option, event.target.checked))}
                />
                <span className="min-w-0 break-words text-foreground">{option}</span>
              </label>
            );
          })
        ) : (
          <div className="rounded-2xl border border-dashed border-border/70 px-3 py-4 text-xs text-muted-foreground">No options in this slice.</div>
        )}
      </div>
    </section>
  );
}

type OpYieldFilterRailProps = {
  isFetching: boolean;
  draftDateRequest: OpYieldDateRequestState;
  onDraftDateRequestChange: (next: Partial<OpYieldDateRequestState>) => void;
  onApplyDateFilters: () => void;
  onResetDateFilters: () => void;
  viewState: OpYieldViewState;
  onViewStateChange: (next: Partial<OpYieldViewState>) => void;
  options: OpYieldDashboardResponse["options"];
  selections: OpYieldSelectionState;
  productOptions: string[];
  onProductGroupsChange: (next: string[]) => void;
  onProductsChange: (next: string[]) => void;
  onStepnamesChange: (next: string[]) => void;
  onReasoncodesChange: (next: string[]) => void;
  onDefCodesChange: (next: string[]) => void;
  summary?: OpYieldDashboardResponse["summary"];
  exportHref: string;
  legacyHref?: string;
};

export function OpYieldFilterRail({
  isFetching,
  draftDateRequest,
  onDraftDateRequestChange,
  onApplyDateFilters,
  onResetDateFilters,
  viewState,
  onViewStateChange,
  options,
  selections,
  productOptions,
  onProductGroupsChange,
  onProductsChange,
  onStepnamesChange,
  onReasoncodesChange,
  onDefCodesChange,
  summary,
  exportHref,
  legacyHref,
}: OpYieldFilterRailProps) {
  const refreshLabel = summary?.last_loaded_at ? new Date(summary.last_loaded_at).toLocaleString() : "Unknown";

  return (
    <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
      <Card className="surface-panel border-border/60 bg-card/85">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Filter className="h-4 w-4 text-primary" />
            Dashboard Controls
          </CardTitle>
          <CardDescription>All active filters are URL-backed and refresh the Django analytics slice while keeping the raw date-window options stable.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-[1.4rem] border border-border/60 bg-background/70 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <CalendarRange className="h-4 w-4 text-primary" />
              Date Filtering
            </div>
            <div className="mt-4 space-y-4">
              <label className="space-y-2 text-sm">
                <span className="font-medium text-foreground">Period</span>
                <select
                  className="h-10 w-full rounded-2xl border border-input bg-background px-3 text-sm"
                  value={draftDateRequest.lookbackDays}
                  onChange={(event) => onDraftDateRequestChange({ lookbackDays: Number(event.target.value) })}
                >
                  {OP_YIELD_PERIOD_OPTIONS.map((value) => (
                    <option key={value} value={value}>{`Last ${value} days`}</option>
                  ))}
                </select>
              </label>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                <label className="space-y-2 text-sm">
                  <span className="font-medium text-foreground">Start date</span>
                  <input
                    type="date"
                    value={draftDateRequest.startDate}
                    onChange={(event) => onDraftDateRequestChange({ startDate: event.target.value })}
                    className="h-10 w-full rounded-2xl border border-input bg-background px-3 text-sm"
                  />
                </label>
                <label className="space-y-2 text-sm">
                  <span className="font-medium text-foreground">End date</span>
                  <input
                    type="date"
                    value={draftDateRequest.endDate}
                    onChange={(event) => onDraftDateRequestChange({ endDate: event.target.value })}
                    className="h-10 w-full rounded-2xl border border-input bg-background px-3 text-sm"
                  />
                </label>
              </div>
              <div className="flex gap-2">
                <Button type="button" className="flex-1 rounded-full" disabled={isFetching} onClick={onApplyDateFilters}>
                  {isFetching ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Apply
                </Button>
                <Button type="button" variant="outline" className="rounded-full" onClick={onResetDateFilters}>
                  <RefreshCcw className="mr-2 h-4 w-4" />
                  Reset
                </Button>
              </div>
            </div>
          </div>

          <div className="rounded-[1.4rem] border border-border/60 bg-background/70 p-4">
            <p className="text-sm font-semibold text-foreground">View Options</p>
            <div className="mt-4 space-y-4">
              <label className="space-y-2 text-sm">
                <span className="font-medium text-foreground">Date group</span>
                <select
                  className="h-10 w-full rounded-2xl border border-input bg-background px-3 text-sm"
                  value={viewState.dateGroup}
                  onChange={(event) => onViewStateChange({ dateGroup: event.target.value as OpYieldViewState["dateGroup"] })}
                >
                  {OP_YIELD_DATE_GROUP_OPTIONS.map((value) => (
                    <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium text-foreground">Group view</span>
                <select
                  className="h-10 w-full rounded-2xl border border-input bg-background px-3 text-sm"
                  value={viewState.groupView}
                  onChange={(event) => onViewStateChange({ groupView: event.target.value as OpYieldViewState["groupView"] })}
                >
                  {OP_YIELD_GROUP_VIEW_OPTIONS.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium text-foreground">Category</span>
                <select
                  className="h-10 w-full rounded-2xl border border-input bg-background px-3 text-sm"
                  value={viewState.category}
                  onChange={(event) => onViewStateChange({ category: event.target.value })}
                >
                  <option value="(All)">(All)</option>
                  {options.categories.map((value) => (
                    <option key={value} value={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-2 text-sm">
                <span className="font-medium text-foreground">% Trigger</span>
                <input
                  type="number"
                  step="0.01"
                  value={viewState.trigger}
                  onChange={(event) => onViewStateChange({ trigger: Number(event.target.value || 0) })}
                  className="h-10 w-full rounded-2xl border border-input bg-background px-3 text-sm"
                />
              </label>
            </div>
          </div>

          <div className="rounded-[1.4rem] border border-border/60 bg-accent/30 p-4 text-sm">
            <div className="mb-4 flex flex-wrap gap-2">
              <Button asChild type="button" className="rounded-full">
                <a href={exportHref}>
                  <Download className="mr-2 h-4 w-4" />
                  Export Excel
                </a>
              </Button>
              {legacyHref ? (
                <Button asChild type="button" variant="outline" className="rounded-full">
                  <a href={legacyHref} target="_blank" rel="noreferrer">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Open Legacy
                  </a>
                </Button>
              ) : null}
            </div>
            <p className="font-semibold text-foreground">Dataset Snapshot</p>
            <p className="mt-2 text-muted-foreground">Rows in mart: {summary?.row_count?.toLocaleString() ?? "-"}</p>
            <p className="mt-1 text-muted-foreground">Range: {summary?.min_day ?? "-"} to {summary?.max_day ?? "-"}</p>
            <p className="mt-1 text-muted-foreground">Last refresh: {refreshLabel}</p>
          </div>
        </CardContent>
      </Card>

      <Card className="surface-panel border-border/60 bg-card/85">
        <CardHeader>
          <CardTitle className="text-lg">Scope Filters</CardTitle>
          <CardDescription>These filters scope the Django analytics snapshot and keep the current OP Yield view shareable through the URL.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <MultiSelectSection
            title="Product Group"
            options={options.product_groups}
            selected={selections.productGroups}
            onChange={onProductGroupsChange}
            description="Changing product groups resets product selection to all products available in the chosen groups."
          />
          <MultiSelectSection title="Product" options={productOptions} selected={selections.products} onChange={onProductsChange} />
          <MultiSelectSection title="DEF_CODE" options={options.def_codes} selected={selections.defCodes} onChange={onDefCodesChange} />
          <MultiSelectSection title="STEPNAME" options={options.stepnames} selected={selections.stepnames} onChange={onStepnamesChange} />
          <MultiSelectSection title="REASONCODE" options={options.reasoncodes} selected={selections.reasoncodes} onChange={onReasoncodesChange} />
        </CardContent>
      </Card>
    </aside>
  );
}

