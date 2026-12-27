import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  buildCsvDocument,
  computeCashDiscrepancy,
  formatCurrencyPkr,
  type CashReconciliationRecord,
} from '../../../utils/aiSolutionsLogic';
import { DEMO_TODAY_ISO, SAMPLE_CASH_RECORDS } from '../../../utils/aiSolutionsData';
import { fetchOperationalRecords, saveOperationalRecord } from '../../../lib/recordsStore';
import {
  GeminiAnalysisPanel,
  KpiCard,
  ModuleSectionCard,
  PersistenceNotice,
  SimpleBarChart,
  StatusBadge,
} from '../ModulePrimitives';

export function CashManagementModule({ geminiConfigured }: { geminiConfigured: boolean }) {
  const [records, setRecords] = useState<CashReconciliationRecord[]>([...SAMPLE_CASH_RECORDS]);
  const [isDemoData, setIsDemoData] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Matched' | 'Shortage' | 'Overage'>('All');
  const [search, setSearch] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchOperationalRecords<{
      id: string;
      record_date: string;
      shift_label: string;
      cashier_name: string;
      recorded_sales_pkr: number;
      card_fleet_pkr: number;
      cash_received_pkr: number;
      notes: string | null;
    }>('cash_reconciliations', 'record_date').then(({ rows, fromSupabase }) => {
      if (!active || !fromSupabase || !rows) return;
      setRecords(
        rows.map((r) => ({
          id: r.id,
          date: r.record_date,
          shiftLabel: r.shift_label,
          cashierName: r.cashier_name,
          recordedSalesPkr: Number(r.recorded_sales_pkr),
          cardFleetPkr: Number(r.card_fleet_pkr),
          cashReceivedPkr: Number(r.cash_received_pkr),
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
    shiftLabel: 'Morning (06–14)',
    cashierName: '',
    recordedSalesPkr: '',
    cardFleetPkr: '0',
    cashReceivedPkr: '',
    notes: '',
  });

  const computed = useMemo(() => records.map(computeCashDiscrepancy), [records]);
  const filtered = computed.filter((r) => {
    if (statusFilter !== 'All' && r.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (q && !`${r.cashierName} ${r.shiftLabel} ${r.notes} ${r.date}`.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });
  const netDiscrepancy = computed.reduce((s, r) => s + r.discrepancyPkr, 0);
  const shortages = computed.filter((r) => r.status === 'Shortage').length;

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const sales = Number(form.recordedSalesPkr);
    const card = Number(form.cardFleetPkr || 0);
    const cash = Number(form.cashReceivedPkr);
    if (!form.cashierName.trim() || !form.recordedSalesPkr || !form.cashReceivedPkr || [sales, card, cash].some((n) => Number.isNaN(n) || n < 0)) {
      setFormError('Enter cashier name and valid non-negative PKR figures.');
      return;
    }
    setFormError(null);
    const entry: CashReconciliationRecord = {
      id: `CS-${105 + records.length}`,
      date: form.date,
      shiftLabel: form.shiftLabel,
      cashierName: form.cashierName.trim(),
      recordedSalesPkr: sales,
      cardFleetPkr: card,
      cashReceivedPkr: cash,
      notes: form.notes.trim(),
    };
    setRecords((prev) => [entry, ...prev]);
    const res = await saveOperationalRecord('cash_reconciliations', {
      record_date: entry.date,
      shift_label: entry.shiftLabel,
      cashier_name: entry.cashierName,
      recorded_sales_pkr: entry.recordedSalesPkr,
      card_fleet_pkr: entry.cardFleetPkr,
      cash_received_pkr: entry.cashReceivedPkr,
      notes: entry.notes,
    });
    setSaveMessage(res.message);
    setForm((prev) => ({ ...prev, cashierName: '', recordedSalesPkr: '', cardFleetPkr: '0', cashReceivedPkr: '', notes: '' }));
  };

  const handleExportCsv = () => {
    const csv = buildCsvDocument(
      ['Date', 'Shift', 'Cashier', 'Recorded Sales PKR', 'Card/Fleet PKR', 'Expected Cash PKR', 'Cash Received PKR', 'Discrepancy PKR', 'Status'],
      computed.map((r) => [r.date, r.shiftLabel, r.cashierName, r.recordedSalesPkr, r.cardFleetPkr, r.expectedCashPkr, r.cashReceivedPkr, r.discrepancyPkr, r.status]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fuelguard-cash-reconciliation.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-[-0.025em] text-[#0B1F3A]">
            05 · Cash Management
          </h1>
          <p className="mt-1 text-[14px] text-slate-600">
            Compare recorded shift sales (minus card/fleet slips) against physical cash received and export reconciliation reports.
          </p>
        </div>
        <button type="button" onClick={handleExportCsv} className="cursor-pointer rounded-md border border-slate-300 bg-white px-4 py-2 text-[13px] font-semibold text-[#0B1F3A] hover:bg-slate-50">
          Export CSV Report
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Net Cash Variance" value={formatCurrencyPkr(netDiscrepancy)} hint="Cash received vs expected" tone={netDiscrepancy < -50 ? 'red' : 'emerald'} />
        <KpiCard label="Shortage Shifts" value={String(shortages)} hint="Flagged beyond −Rs. 50" tone={shortages > 0 ? 'red' : 'emerald'} />
        <KpiCard label="Total Reconciled Shifts" value={String(computed.length)} hint="Sample shift entries" />
      </div>

      <ModuleSectionCard title="Expected vs Cash Received (PKR)" subtitle="Compare expected cash deposits against actual handed-over cash">
        <SimpleBarChart
          unit="PKR"
          primaryLabel="Expected Cash"
          secondaryLabel="Cash Received"
          data={computed.slice(0, 6).reverse().map((r) => ({
            label: r.shiftLabel.split(' ')[0],
            value: r.expectedCashPkr,
            secondaryValue: r.cashReceivedPkr,
            hint: r.status,
          }))}
        />
      </ModuleSectionCard>

      <ModuleSectionCard title="New Cash Reconciliation" subtitle="Verify shift handover cash against dispenser totals">
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="cs-cashier" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Cashier Name</label>
            <input id="cs-cashier" type="text" value={form.cashierName} onChange={(e) => setForm({ ...form, cashierName: e.target.value })} placeholder="Usman" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="cs-shift" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Shift</label>
            <select id="cs-shift" value={form.shiftLabel} onChange={(e) => setForm({ ...form, shiftLabel: e.target.value })} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px]">
              <option>Morning (06–14)</option>
              <option>Evening (14–22)</option>
              <option>Night (22–06)</option>
            </select>
          </div>
          <div>
            <label htmlFor="cs-sales" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Recorded Sales (PKR)</label>
            <input id="cs-sales" type="number" min="0" value={form.recordedSalesPkr} onChange={(e) => setForm({ ...form, recordedSalesPkr: e.target.value })} placeholder="120000" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="cs-card" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Card / Fleet Slips (PKR)</label>
            <input id="cs-card" type="number" min="0" value={form.cardFleetPkr} onChange={(e) => setForm({ ...form, cardFleetPkr: e.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="cs-rec" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Cash Received (PKR)</label>
            <input id="cs-rec" type="number" min="0" value={form.cashReceivedPkr} onChange={(e) => setForm({ ...form, cashReceivedPkr: e.target.value })} placeholder="95000" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="cs-notes" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Notes</label>
            <input id="cs-notes" type="text" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional handover note" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            {formError && <p className="mb-2 text-[12.5px] font-medium text-red-700">{formError}</p>}
            <button type="submit" className="cursor-pointer rounded-md bg-[#047857] px-5 py-2 text-[13.5px] font-semibold text-white hover:bg-[#065f46]">
              Reconcile Shift Cash
            </button>
            <PersistenceNotice lastMessage={saveMessage} />
          </div>
        </form>
      </ModuleSectionCard>

      <ModuleSectionCard
        title="Reconciliation History"
        rightSlot={
          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search cashier or shift..."
              aria-label="Search cash reconciliations"
              className="rounded-md border border-slate-300 px-3 py-1.5 text-[12.5px]"
            />
            <select aria-label="Filter cash status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[12.5px]">
              <option value="All">All Statuses</option>
              <option value="Matched">Matched</option>
              <option value="Shortage">Shortage</option>
              <option value="Overage">Overage</option>
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 text-[11.5px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2.5 pr-3">Date / Shift</th>
                <th className="py-2.5 pr-3">Cashier</th>
                <th className="py-2.5 pr-3 text-right">Recorded</th>
                <th className="py-2.5 pr-3 text-right">Card/Fleet</th>
                <th className="py-2.5 pr-3 text-right">Expected Cash</th>
                <th className="py-2.5 pr-3 text-right">Received</th>
                <th className="py-2.5 pr-3 text-right">Diff</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3">
                    <span className="font-medium text-[#0B1F3A]">{r.shiftLabel}</span>
                    <span className="block text-[11.5px] text-slate-500">{r.date}</span>
                  </td>
                  <td className="py-2.5 pr-3">{r.cashierName}</td>
                  <td className="py-2.5 pr-3 text-right">{formatCurrencyPkr(r.recordedSalesPkr)}</td>
                  <td className="py-2.5 pr-3 text-right">{formatCurrencyPkr(r.cardFleetPkr)}</td>
                  <td className="py-2.5 pr-3 text-right">{formatCurrencyPkr(r.expectedCashPkr)}</td>
                  <td className="py-2.5 pr-3 text-right font-medium">{formatCurrencyPkr(r.cashReceivedPkr)}</td>
                  <td className={`py-2.5 pr-3 text-right font-semibold ${r.discrepancyPkr < -50 ? 'text-red-700' : r.discrepancyPkr > 50 ? 'text-amber-700' : 'text-[#047857]'}`}>
                    {r.discrepancyPkr > 0 ? '+' : ''}{formatCurrencyPkr(r.discrepancyPkr)}
                  </td>
                  <td className="py-2.5">
                    <StatusBadge label={r.status} tone={r.status === 'Matched' ? 'ok' : r.status === 'Shortage' ? 'alert' : 'warn'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ModuleSectionCard>

      <GeminiAnalysisPanel
        moduleId="cash-management"
        description="Analyze cash reconciliation discrepancies across shifts with Gemini AI."
        dataset={{ reconciliations: computed }}
        isDemoData={isDemoData}
        geminiConfigured={geminiConfigured}
        defaultQuestion="Highlight any cash shortages or patterns and recommend immediate audit steps."
      />
    </div>
  );
}
