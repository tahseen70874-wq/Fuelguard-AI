import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  computeFuelLossEntry,
  type FuelLossLog,
} from '../../../utils/aiSolutionsLogic';
import { DEMO_TODAY_ISO, SAMPLE_FUEL_LOSS_LOGS } from '../../../utils/aiSolutionsData';
import { fetchOperationalRecords, saveOperationalRecord } from '../../../lib/recordsStore';
import {
  GeminiAnalysisPanel,
  KpiCard,
  ModuleSectionCard,
  PersistenceNotice,
  SimpleBarChart,
  StatusBadge,
} from '../ModulePrimitives';

export function FuelLossModule({ geminiConfigured }: { geminiConfigured: boolean }) {
  const [logs, setLogs] = useState<FuelLossLog[]>([...SAMPLE_FUEL_LOSS_LOGS]);
  const [isDemoData, setIsDemoData] = useState(true);
  const [gradeFilter, setGradeFilter] = useState<'All' | 'Petrol' | 'Diesel'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Normal' | 'Monitor' | 'Suspicious'>('All');
  const [search, setSearch] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchOperationalRecords<{
      id: string;
      log_date: string;
      tank_name: string;
      fuel_grade: 'Petrol' | 'Diesel';
      opening_stock_l: number;
      deliveries_l: number;
      sales_l: number;
      actual_closing_l: number;
      notes: string | null;
    }>('fuel_loss_logs', 'log_date').then(({ rows, fromSupabase }) => {
      if (!active || !fromSupabase || !rows) return;
      setLogs(
        rows.map((r) => ({
          id: r.id,
          date: r.log_date,
          tankName: r.tank_name,
          fuelGrade: r.fuel_grade,
          openingStockL: Number(r.opening_stock_l),
          deliveriesL: Number(r.deliveries_l),
          salesL: Number(r.sales_l),
          actualClosingL: Number(r.actual_closing_l),
          notes: r.notes ?? '',
        })),
      );
      setIsDemoData(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const [form, setForm] = useState({
    date: DEMO_TODAY_ISO,
    tankName: 'Tank 02 · Diesel',
    fuelGrade: 'Diesel' as 'Petrol' | 'Diesel',
    openingStockL: '',
    deliveriesL: '0',
    salesL: '',
    actualClosingL: '',
    notes: '',
  });

  const computed = useMemo(() => logs.map(computeFuelLossEntry), [logs]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return computed.filter((row) => {
      if (gradeFilter !== 'All' && row.fuelGrade !== gradeFilter) return false;
      if (statusFilter !== 'All' && row.status !== statusFilter) return false;
      if (q && !`${row.tankName} ${row.notes} ${row.date}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [computed, gradeFilter, statusFilter, search]);

  const totalVariance = useMemo(
    () => Number(computed.reduce((sum, r) => sum + r.varianceL, 0).toFixed(1)),
    [computed],
  );
  const suspiciousCount = computed.filter((r) => r.status === 'Suspicious').length;

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const opening = Number(form.openingStockL);
    const deliveries = Number(form.deliveriesL || 0);
    const sales = Number(form.salesL);
    const actual = Number(form.actualClosingL);

    if (
      !form.openingStockL ||
      !form.salesL ||
      !form.actualClosingL ||
      [opening, deliveries, sales, actual].some((n) => Number.isNaN(n) || n < 0)
    ) {
      setFormError('Enter valid non-negative numbers for opening, deliveries, sales, and actual closing stock.');
      return;
    }
    setFormError(null);

    const newEntry: FuelLossLog = {
      id: `FL-${205 + logs.length}`,
      date: form.date,
      tankName: form.tankName.trim() || 'Tank 01 · Petrol',
      fuelGrade: form.fuelGrade,
      openingStockL: opening,
      deliveriesL: deliveries,
      salesL: sales,
      actualClosingL: actual,
      notes: form.notes.trim(),
    };

    setLogs((prev) => [newEntry, ...prev]);
    const res = await saveOperationalRecord('fuel_loss_logs', {
      log_date: newEntry.date,
      tank_name: newEntry.tankName,
      fuel_grade: newEntry.fuelGrade,
      opening_stock_l: newEntry.openingStockL,
      deliveries_l: newEntry.deliveriesL,
      sales_l: newEntry.salesL,
      actual_closing_l: newEntry.actualClosingL,
      notes: newEntry.notes,
    });
    setSaveMessage(res.message);
    setForm((prev) => ({ ...prev, openingStockL: '', deliveriesL: '0', salesL: '', actualClosingL: '', notes: '' }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-bold tracking-[-0.025em] text-[#0B1F3A]">
          01 · AI Fuel Loss Detection
        </h1>
        <p className="mt-1 text-[14px] text-slate-600">
          Reconcile expected closing stock (Opening + Deliveries − Sales) against physical dip readings to surface shrinkage and suspicious variances.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          label="Cumulative Net Variance"
          value={`${totalVariance > 0 ? '+' : ''}${totalVariance} L`}
          hint="Across logged sample entries"
          tone={totalVariance < -20 ? 'red' : 'amber'}
        />
        <KpiCard
          label="Suspicious Alerts"
          value={String(suspiciousCount)}
          hint="Flagged above ±25 L or ±1.0%"
          tone={suspiciousCount > 0 ? 'red' : 'emerald'}
          icon={<AlertTriangle className="h-4 w-4 text-red-600" aria-hidden="true" />}
        />
        <KpiCard
          label="Records Reviewed"
          value={String(computed.length)}
          hint="Latest physical dip reconciliations"
        />
      </div>

      <ModuleSectionCard
        title="Variance Trend (Liters)"
        subtitle="Negative bars indicate fuel shortages vs expected closing balance"
      >
        <SimpleBarChart
          unit="L"
          primaryLabel="Abs Variance"
          data={computed.slice(0, 8).reverse().map((r) => ({
            label: `${r.date.slice(5)} ${r.fuelGrade[0]}`,
            value: Math.abs(r.varianceL),
            hint: `${r.varianceL > 0 ? '+' : ''}${r.varianceL} L · ${r.status}`,
            highlight:
              r.status === 'Suspicious'
                ? 'red'
                : r.status === 'Monitor'
                  ? 'amber'
                  : 'emerald',
          }))}
        />
      </ModuleSectionCard>

      <ModuleSectionCard
        title="Log Daily Reconciliation"
        subtitle="Calculate live variance from opening stock, deliveries, sales, and actual closing reading"
      >
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="fl-date" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Date</label>
            <input id="fl-date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="fl-tank" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Tank</label>
            <input id="fl-tank" type="text" value={form.tankName} onChange={(e) => setForm({ ...form, tankName: e.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="fl-grade" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Fuel Grade</label>
            <select id="fl-grade" value={form.fuelGrade} onChange={(e) => setForm({ ...form, fuelGrade: e.target.value as 'Petrol' | 'Diesel' })} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px]">
              <option value="Petrol">Petrol</option>
              <option value="Diesel">Diesel</option>
            </select>
          </div>
          <div>
            <label htmlFor="fl-open" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Opening Stock (L)</label>
            <input id="fl-open" type="number" step="0.1" value={form.openingStockL} onChange={(e) => setForm({ ...form, openingStockL: e.target.value })} placeholder="5000" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="fl-del" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Deliveries (L)</label>
            <input id="fl-del" type="number" step="0.1" value={form.deliveriesL} onChange={(e) => setForm({ ...form, deliveriesL: e.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="fl-sales" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Meter Sales (L)</label>
            <input id="fl-sales" type="number" step="0.1" value={form.salesL} onChange={(e) => setForm({ ...form, salesL: e.target.value })} placeholder="620" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="fl-close" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Actual Closing (L)</label>
            <input id="fl-close" type="number" step="0.1" value={form.actualClosingL} onChange={(e) => setForm({ ...form, actualClosingL: e.target.value })} placeholder="4350" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="fl-notes" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Notes</label>
            <input id="fl-notes" type="text" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional dip check notes" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            {formError && <p className="mb-2 text-[12.5px] font-medium text-red-700">{formError}</p>}
            <button type="submit" className="cursor-pointer rounded-md bg-[#047857] px-5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#065f46]">
              Calculate &amp; Log Variance
            </button>
            <PersistenceNotice lastMessage={saveMessage} />
          </div>
        </form>
      </ModuleSectionCard>

      <ModuleSectionCard
        title="Variance History"
        subtitle="Filter by fuel grade, alert status, or search tank notes"
        rightSlot={
          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tank or note..."
              aria-label="Search variance records"
              className="rounded-md border border-slate-300 px-3 py-1.5 text-[12.5px]"
            />
            <select aria-label="Filter fuel grade" value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value as typeof gradeFilter)} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[12.5px]">
              <option value="All">All Grades</option>
              <option value="Petrol">Petrol</option>
              <option value="Diesel">Diesel</option>
            </select>
            <select aria-label="Filter variance status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[12.5px]">
              <option value="All">All Statuses</option>
              <option value="Normal">Normal</option>
              <option value="Monitor">Monitor</option>
              <option value="Suspicious">Suspicious</option>
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 text-[11.5px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2.5 pr-3">Date</th>
                <th className="py-2.5 pr-3">Tank</th>
                <th className="py-2.5 pr-3 text-right">Opening</th>
                <th className="py-2.5 pr-3 text-right">Deliveries</th>
                <th className="py-2.5 pr-3 text-right">Sales</th>
                <th className="py-2.5 pr-3 text-right">Expected</th>
                <th className="py-2.5 pr-3 text-right">Actual</th>
                <th className="py-2.5 pr-3 text-right">Variance</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3 text-slate-600">{row.date}</td>
                  <td className="py-2.5 pr-3 font-medium text-[#0B1F3A]">{row.tankName}</td>
                  <td className="py-2.5 pr-3 text-right">{row.openingStockL.toLocaleString()} L</td>
                  <td className="py-2.5 pr-3 text-right">{row.deliveriesL.toLocaleString()} L</td>
                  <td className="py-2.5 pr-3 text-right">{row.salesL.toLocaleString()} L</td>
                  <td className="py-2.5 pr-3 text-right">{row.expectedClosingL.toLocaleString()} L</td>
                  <td className="py-2.5 pr-3 text-right font-medium">{row.actualClosingL.toLocaleString()} L</td>
                  <td className={`py-2.5 pr-3 text-right font-semibold ${row.varianceL < -12 ? 'text-red-700' : 'text-[#0B1F3A]'}`}>
                    {row.varianceL > 0 ? '+' : ''}{row.varianceL} L ({row.variancePercent}%)
                  </td>
                  <td className="py-2.5">
                    <StatusBadge
                      label={row.status}
                      tone={row.status === 'Suspicious' ? 'alert' : row.status === 'Monitor' ? 'warn' : 'ok'}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ModuleSectionCard>

      <GeminiAnalysisPanel
        moduleId="fuel-loss-detection"
        description="Send the currently loaded reconciliation records to Gemini AI on the server to identify possible leakage, decanting shortage, or calibration anomalies."
        dataset={{ logs: computed }}
        isDemoData={isDemoData}
        geminiConfigured={geminiConfigured}
        defaultQuestion="Which tanks show suspicious fuel losses, what could explain them, and what checks should the manager do next?"
      />
    </div>
  );
}
