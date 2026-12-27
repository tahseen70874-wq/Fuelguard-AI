import { useEffect, useMemo, useState } from 'react';
import {
  buildCsvDocument,
  buildStatisticalForecast,
  formatCurrencyPkr,
  type DailyFuelSalePoint,
} from '../../../utils/aiSolutionsLogic';
import { SAMPLE_SALES_HISTORY } from '../../../utils/aiSolutionsData';
import { fetchOperationalRecords } from '../../../lib/recordsStore';
import {
  GeminiAnalysisPanel,
  KpiCard,
  ModuleSectionCard,
  SimpleBarChart,
} from '../ModulePrimitives';

export function SalesForecastModule({ geminiConfigured }: { geminiConfigured: boolean }) {
  const [grade, setGrade] = useState<'Both' | 'Petrol' | 'Diesel'>('Both');
  const [history, setHistory] = useState<DailyFuelSalePoint[]>([...SAMPLE_SALES_HISTORY]);
  const [isDemoData, setIsDemoData] = useState(true);

  useEffect(() => {
    let active = true;
    fetchOperationalRecords<{
      sale_date: string;
      petrol_liters: number;
      diesel_liters: number;
      revenue_pkr: number;
    }>('daily_sales_history', 'sale_date', 30).then(({ rows, fromSupabase }) => {
      if (!active || !fromSupabase || !rows) return;
      const ordered = [...rows].reverse().map((r) => ({
        date: r.sale_date,
        label: r.sale_date.slice(5),
        petrolLiters: Number(r.petrol_liters),
        dieselLiters: Number(r.diesel_liters),
        revenuePkr: Number(r.revenue_pkr),
      }));
      if (ordered.length > 0) {
        setHistory(ordered);
        setIsDemoData(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const forecast = useMemo(() => buildStatisticalForecast(history, 7), [history]);

  const avgPetrol = Math.round(
    history.reduce((s, d) => s + d.petrolLiters, 0) / Math.max(history.length, 1),
  );
  const avgDiesel = Math.round(
    history.reduce((s, d) => s + d.dieselLiters, 0) / Math.max(history.length, 1),
  );
  const proj7Petrol = forecast.reduce((s, f) => s + f.projectedPetrolL, 0);
  const proj7Diesel = forecast.reduce((s, f) => s + f.projectedDieselL, 0);

  const handleExport = () => {
    const csv = buildCsvDocument(
      ['Day', 'Projected Petrol (L)', 'Projected Diesel (L)', 'Combined (L)'],
      forecast.map((f) => [
        f.label,
        f.projectedPetrolL,
        f.projectedDieselL,
        f.projectedPetrolL + f.projectedDieselL,
      ]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fuelguard-7day-forecast.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-[-0.025em] text-[#0B1F3A]">
            03 · AI Sales Forecasting
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Review 14 days of historical Petrol &amp; Diesel demand alongside a deterministic 7-day moving-average baseline and live Gemini AI commentary.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="cursor-pointer rounded-md border border-slate-300 bg-white px-4 py-2 text-[13px] font-semibold text-[#0B1F3A] hover:bg-slate-50"
        >
          Export Forecast CSV
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="14-Day Avg Petrol" value={`${avgPetrol.toLocaleString()} L/day`} hint="Sample historical mean" />
        <KpiCard label="14-Day Avg Diesel" value={`${avgDiesel.toLocaleString()} L/day`} hint="Sample historical mean" />
        <KpiCard label="7-Day Baseline Petrol" value={`${proj7Petrol.toLocaleString()} L`} hint="Statistical projection" tone="emerald" />
        <KpiCard label="7-Day Baseline Diesel" value={`${proj7Diesel.toLocaleString()} L`} hint="Statistical projection" tone="emerald" />
      </div>

      <ModuleSectionCard
        title="Historical Demand (Last 14 Days)"
        subtitle="Sample volume records by fuel grade"
        rightSlot={
          <div className="inline-flex rounded-md border border-slate-200 bg-[#F8FAFC] p-0.5 text-[12px] font-semibold">
            {(['Both', 'Petrol', 'Diesel'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setGrade(opt)}
                className={`cursor-pointer rounded-[4px] px-3 py-1 ${
                  grade === opt ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        }
      >
        <SimpleBarChart
          unit="L"
          primaryLabel={grade === 'Diesel' ? 'Diesel' : 'Petrol'}
          secondaryLabel={grade === 'Both' ? 'Diesel' : undefined}
          data={history.map((d) => ({
            label: d.label.replace('Dec ', 'D'),
            value: grade === 'Diesel' ? d.dieselLiters : d.petrolLiters,
            secondaryValue: grade === 'Both' ? d.dieselLiters : undefined,
          }))}
        />
      </ModuleSectionCard>

      <ModuleSectionCard
        title="Next 7 Days — Statistical Baseline"
        subtitle="Calculated locally from recent 7-day average, trend slope, and day-of-week pattern (not an AI prediction)"
      >
        <SimpleBarChart
          unit="L"
          primaryLabel="Projected Petrol"
          secondaryLabel="Projected Diesel"
          data={forecast.map((f) => ({
            label: f.label,
            value: f.projectedPetrolL,
            secondaryValue: f.projectedDieselL,
          }))}
        />

        <div className="mt-6 overflow-x-auto border-t border-slate-100 pt-4">
          <table className="w-full min-w-[520px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 text-[11.5px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-3">Forecast Day</th>
                <th className="py-2 pr-3 text-right">Petrol (L)</th>
                <th className="py-2 pr-3 text-right">Diesel (L)</th>
                <th className="py-2 text-right">Combined (L)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {forecast.map((f) => (
                <tr key={f.label} className="hover:bg-slate-50/70">
                  <td className="py-2 pr-3 font-medium text-[#0B1F3A]">{f.label}</td>
                  <td className="py-2 pr-3 text-right">{f.projectedPetrolL.toLocaleString()} L</td>
                  <td className="py-2 pr-3 text-right">{f.projectedDieselL.toLocaleString()} L</td>
                  <td className="py-2 text-right font-semibold text-[#047857]">
                    {(f.projectedPetrolL + f.projectedDieselL).toLocaleString()} L
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ModuleSectionCard>

      <ModuleSectionCard title="Recent Historical Log (Sample)" subtitle="Source dataset used for baseline calculations and Gemini analysis">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 text-[11.5px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3 text-right">Petrol (L)</th>
                <th className="py-2 pr-3 text-right">Diesel (L)</th>
                <th className="py-2 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {[...history].reverse().slice(0, 7).map((d) => (
                <tr key={d.date} className="hover:bg-slate-50/70">
                  <td className="py-2 pr-3 text-slate-700">{d.date}</td>
                  <td className="py-2 pr-3 text-right">{d.petrolLiters.toLocaleString()} L</td>
                  <td className="py-2 pr-3 text-right">{d.dieselLiters.toLocaleString()} L</td>
                  <td className="py-2 text-right font-medium text-[#0B1F3A]">{formatCurrencyPkr(d.revenuePkr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ModuleSectionCard>

      <GeminiAnalysisPanel
        moduleId="ai-sales-forecasting"
        description="Send the 14-day sales history and statistical baseline to Gemini AI to evaluate demand trends, peak day risks, and procurement planning."
        dataset={{ history, statisticalBaseline: forecast }}
        isDemoData={isDemoData}
        geminiConfigured={geminiConfigured}
        defaultQuestion="Analyze the Petrol and Diesel sales trajectory and highlight the highest-demand days and inventory preparation steps."
      />
    </div>
  );
}
