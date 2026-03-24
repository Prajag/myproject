import { CardDescription } from "@/components/ui/card";
import { formatMatrix } from "@/lib/op-yield-logic";
import type { OpYieldMatrixSection, OpYieldMatrixRow } from "@/lib/op-yield-types";
import { cn } from "@/lib/utils";

function dailyCellTone(row: OpYieldMatrixRow, value: number | null) {
  if (value == null) {
    return "text-muted-foreground";
  }
  if (row.utl2 != null && value > row.utl2) {
    return "bg-rose-100/90 text-rose-950 dark:bg-rose-950/40 dark:text-rose-100";
  }
  if (row.ucl1 != null && value > row.ucl1) {
    return "bg-amber-100/90 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100";
  }
  if (row.lcl1 != null && value <= row.lcl1) {
    return "bg-emerald-100/90 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100";
  }
  return "";
}

type OpYieldControlMatrixProps = {
  sections: OpYieldMatrixSection[];
};

export function OpYieldControlMatrix({ sections }: OpYieldControlMatrixProps) {
  if (!sections.length) {
    return (
      <div className="rounded-[1.5rem] border border-dashed border-border/70 bg-background/60 px-4 py-10 text-sm text-muted-foreground">
        No matrix data is available for the current OP Yield selection.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {sections.map((section) => (
        <section key={`${section.productGroupLabel}-${section.productLabel}`} className="rounded-[1.5rem] border border-border/60 bg-background/50 p-3 sm:p-4">
          <div className="flex flex-col gap-3 border-b border-border/60 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              <span className="rounded-full border border-border/60 bg-card px-3 py-1">PG: {section.productGroupLabel}</span>
              <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-primary">Product: {section.productLabel}</span>
            </div>
            <CardDescription className="text-xs">Recent columns show the latest 7 daily buckets inside the current date window.</CardDescription>
          </div>

          {section.note ? <p className="mt-3 text-xs text-muted-foreground">{section.note}</p> : null}

          <div className="mt-4 overflow-x-auto rounded-[1.25rem] border border-border/60">
            <table className="min-w-full border-separate border-spacing-0 text-xs sm:text-sm">
              <thead className="bg-secondary/85 text-left text-muted-foreground">
                <tr>
                  <th className="sticky left-0 z-20 min-w-[160px] border-b border-r border-border/60 bg-secondary/95 px-3 py-2.5 font-semibold">Defect type</th>
                  {section.quarterHeaders.map((label) => (
                    <th key={`${section.productLabel}-${label}`} className="min-w-[122px] border-b border-r border-border/60 px-3 py-2.5 font-semibold">
                      Baseline {label}
                    </th>
                  ))}
                  <th className="min-w-[122px] border-b border-r border-border/60 px-3 py-2.5 font-semibold">Baseline {section.baselineWeekLabel}</th>
                  <th className="min-w-[110px] border-b border-r border-border/60 px-3 py-2.5 font-semibold">Avg. 7Day BL</th>
                  <th className="min-w-[104px] border-b border-r border-border/60 px-3 py-2.5 font-semibold">LCL(1 sigma)</th>
                  <th className="min-w-[104px] border-b border-r border-border/60 px-3 py-2.5 font-semibold">UCL(1 sigma)</th>
                  <th className="min-w-[104px] border-b border-r border-border/60 px-3 py-2.5 font-semibold">LTL(2 sigma)</th>
                  <th className="min-w-[104px] border-b border-r border-border/60 px-3 py-2.5 font-semibold">UTL(2 sigma)</th>
                  {section.recentDates.map((day) => (
                    <th key={`${section.productLabel}-${day}`} className="min-w-[98px] border-b border-r border-border/60 px-3 py-2.5 font-semibold last:border-r-0">
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {section.rows.map((row) => (
                  <tr key={`${section.productLabel}-${row.key}`} className="text-foreground">
                    <td className="sticky left-0 z-10 border-b border-r border-border/60 bg-card/95 px-3 py-2.5 font-semibold">
                      {row.label}
                    </td>
                    {[
                      ...row.quarterValues,
                      row.baselineFw,
                      row.avg7,
                      row.lcl1,
                      row.ucl1,
                      row.ltl2,
                      row.utl2,
                    ].map((value, index) => (
                      <td
                        key={`${row.key}-baseline-${index}`}
                        className={cn(
                          "border-b border-r border-border/60 px-3 py-2 text-right font-medium last:border-r-0",
                          value == null ? "text-muted-foreground" : "",
                        )}
                      >
                        {formatMatrix(value)}
                      </td>
                    ))}
                    {row.days.map((entry) => (
                      <td
                        key={`${row.key}-${entry.day}`}
                        className={cn(
                          "border-b border-r border-border/60 px-3 py-2 text-right font-semibold last:border-r-0",
                          dailyCellTone(row, entry.value),
                        )}
                      >
                        {formatMatrix(entry.value)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
