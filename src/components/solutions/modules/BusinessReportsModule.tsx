import { useEffect, useMemo, useState } from 'react';
import {
  buildCsvDocument,
  formatCurrencyPkr,
  type ReportPeriod,
} from '../../../utils/aiSolutionsLogic';
import { SAMPLE_BUSINESS_REPORTS } from '../../../utils/aiSolutionsData';
import { fetchOperationalRecords } from '../../../lib/recordsStore';
import {
  GeminiAnalysisPanel,
  KpiCard,
  ModuleSectionCard,
  SimpleBarChart,
} from '../ModulePrimitives';

type ReportSnapshot = (typeof SAMPLE_BUSINESS_REPORTS)[number];

interface SalesHistoryRow {
  sale_date: string;
  petrol_liters: number;
  diesel_liters: number;
  revenue_pkr: number;
  expenses_pkr: number;
  shift_count: number;
}

function buildSnapshotsFromRows(rows: SalesHistoryRow[], stockBalanceLiters: number): ReportSnapshot[] {
  const sorted = [...rows].sort((a, b) => b.sale_date.localeCompare(a.sale_date));
  const sliceToBreakdown = (items: SalesHistoryRow[]) =>
    items
      .slice()
      .reverse()
      .map((r) => {
        const salesPkr = Number(r.revenue_pkr);
        const expensesPkr = Number(r.expenses_pkr);
        return {
          label: r.sale_date.slice(5),
          salesPkr,
          expensesPkr,
          profitPkr: salesPkr - expensesPkr,
        };
      });

  const makeSnapshot = (period: ReportPeriod, label: string, items: SalesHistoryRow[]): ReportSnapshot => {
    const salesPkr = items.reduce((s, r) => s + Number(r.revenue_pkr), 0);
    const expensesPkr = items.reduce((s, r) => s + Number(r.expenses_pkr), 0);
    const fuelSoldLiters = items.reduce((s, r) => s + Number(r.petrol_liters) + Number(r.diesel_liters), 0);
    const shiftCount = items.reduce((s, r) => s + Number(r.shift_count || 0), 0);
    return {
      period,
      label,
      salesPkr,
      expensesPkr,
      profitPkr: salesPkr - expensesPkr,
      fuelSoldLiters: Math.round(fuelSoldLiters),
      stockBalanceLiters: Math.round(stockBalanceLiters),
      shiftCount,
      breakdown: sliceToBreakdown(items),
    };
  };

  return [
    makeSnapshot('daily', `Daily Report · ${sorted[0].sale_date}`, sorted.slice(0, 1)),
    makeSnapshot('weekly', `Weekly Report · Latest ${Math.min(7, sorted.length)} Days`, sorted.slice(0, 7)),
    makeSnapshot('monthly', `Monthly Report · Latest ${Math.min(30, sorted.length)} Days`, sorted.slice(0, 30)),
  ];
}

export function BusinessReportsModule({ geminiConfigured }: { geminiConfigured: boolean }) {
  const [period, setPeriod] = useState<ReportPeriod>('weekly');
  const [liveSnapshots, setLiveSnapshots] = useState<ReportSnapshot[] | null>(null);
  const [isDemoData, setIsDemoData] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchOperationalRecords<SalesHistoryRow>('daily_sales_history', 'sale_date', 31),
      fetchOperationalRecords<{ tank_id: string; current_liters: number }>('inventory_readings', 'updated_at', 50),
    ]).then(([salesRes, invRes]) => {
      if (!active || !salesRes.fromSupabase || !salesRes.rows) return;
      let totalStock = 0;
      if (invRes.fromSupabase && invRes.rows) {
        const seen = new Set<string>();
        for (const r of invRes.rows) {
          if (seen.has(r.tank_id)) continue;
          seen.add(r.tank_id);
          totalStock += Number(r.current_liters);
        }
      }
      setLiveSnapshots(buildSnapshotsFromRows(salesRes.rows, totalStock));
      setIsDemoData(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const snapshots = liveSnapshots ?? SAMPLE_BUSINESS_REPORTS;
  const snapshot = useMemo(
    () => snapshots.find((r) => r.period === period) ?? snapshots[0],
    [snapshots, period],
  );

  const handleExport = () => {
    const csv = buildCsvDocument(
      ['Period Slice', 'Sales PKR', 'Expenses PKR', 'Profit PKR'],
      snapshot.breakdown.map((b) => [b.label, b.salesPkr, b.expensesPkr, b.profitPkr]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fuelguard-${snapshot.period}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-[-0.025em] text-[#0B1F3A]">
            09 · AI Business Reports
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Daily, weekly, and monthly summaries covering sales, operating expenses, profit, stock balance, and shifts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 text-[12.5px] font-semibold">
            {(['daily', 'weekly', 'monthly'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`cursor-pointer rounded-[4px] px-3 py-1.5 capitalize ${
                  period === p ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <button type="button" onClick={handleExport} className="cursor-pointer rounded-md border border-slate-300 bg-white px-4 py-1.5 text-[13px] font-semibold text-[#0B1F3A] hover:bg-slate-50">
            Export CSV
          </button>
        </div>
      </div>

      <p className="text-[13px] font-medium text-slate-600">
        {snapshot.label} ({isDemoData ? 'Sample Demo Data' : 'Supabase Database Data'})
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total Sales" value={formatCurrencyPkr(snapshot.salesPkr)} hint={`${snapshot.fuelSoldLiters.toLocaleString()} L dispensed`} />
        <KpiCard label="Expenses" value={formatCurrencyPkr(snapshot.expensesPkr)} hint="Fuel cost & station overheads" />
        <KpiCard label="Estimated Profit" value={formatCurrencyPkr(snapshot.profitPkr)} hint={`${Math.round((snapshot.profitPkr / snapshot.salesPkr) * 100)}% gross margin`} tone="emerald" />
        <KpiCard label="Stock / Shifts" value={`${snapshot.stockBalanceLiters.toLocaleString()} L`} hint={`${snapshot.shiftCount} shifts covered`} />
      </div>

      <ModuleSectionCard title="Sales vs Profit Breakdown (PKR)" subtitle="Interactive slice view for selected reporting period">
        <SimpleBarChart
          unit="PKR"
          primaryLabel="Sales"
          secondaryLabel="Profit"
          data={snapshot.breakdown.map((b) => ({
            label: b.label,
            value: b.salesPkr,
            secondaryValue: b.profitPkr,
          }))}
        />
      </ModuleSectionCard>

      <ModuleSectionCard title="Financial Summary Table">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 text-[11.5px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2.5 pr-3">Segment</th>
                <th className="py-2.5 pr-3 text-right">Sales</th>
                <th className="py-2.5 pr-3 text-right">Expenses</th>
                <th className="py-2.5 pr-3 text-right">Profit</th>
                <th className="py-2.5 text-right">Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {snapshot.breakdown.map((b) => (
                <tr key={b.label} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3 font-medium text-[#0B1F3A]">{b.label}</td>
                  <td className="py-2.5 pr-3 text-right">{formatCurrencyPkr(b.salesPkr)}</td>
                  <td className="py-2.5 pr-3 text-right text-slate-600">{formatCurrencyPkr(b.expensesPkr)}</td>
                  <td className="py-2.5 pr-3 text-right font-semibold text-[#047857]">{formatCurrencyPkr(b.profitPkr)}</td>
                  <td className="py-2.5 text-right">{((b.profitPkr / Math.max(b.salesPkr, 1)) * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ModuleSectionCard>

      <GeminiAnalysisPanel
        moduleId="ai-business-reports"
        title="Gemini Executive Report Summary"
        description="Generate a concise management summary from the currently selected daily, weekly, or monthly report."
        dataset={snapshot}
        isDemoData={isDemoData}
        geminiConfigured={geminiConfigured}
        defaultQuestion="Summarize performance, margin stability, and top 3 financial or operational priorities for the owner."
      />
    </div>
  );
}
