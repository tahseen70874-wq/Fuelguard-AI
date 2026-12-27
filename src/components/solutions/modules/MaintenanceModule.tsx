import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  computeMaintenanceStatus,
  type MaintenanceRecord,
} from '../../../utils/aiSolutionsLogic';
import { DEMO_TODAY_ISO, SAMPLE_MAINTENANCE_RECORDS } from '../../../utils/aiSolutionsData';
import { fetchOperationalRecords, saveOperationalRecord } from '../../../lib/recordsStore';
import {
  GeminiAnalysisPanel,
  KpiCard,
  ModuleSectionCard,
  PersistenceNotice,
  StatusBadge,
} from '../ModulePrimitives';

export function MaintenanceModule({ geminiConfigured }: { geminiConfigured: boolean }) {
  const [records, setRecords] = useState<MaintenanceRecord[]>([...SAMPLE_MAINTENANCE_RECORDS]);
  const [isDemoData, setIsDemoData] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'OK' | 'Due Soon' | 'Overdue'>('All');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchOperationalRecords<{
      id: string;
      equipment_name: string;
      equipment_type: MaintenanceRecord['equipmentType'];
      last_service_date: string;
      next_due_date: string;
      technician: string;
      service_notes: string | null;
    }>('maintenance_records', 'next_due_date').then(({ rows, fromSupabase }) => {
      if (!active || !fromSupabase || !rows) return;
      setRecords(
        rows.map((r) => ({
          id: r.id,
          equipmentName: r.equipment_name,
          equipmentType: r.equipment_type,
          lastServiceDate: r.last_service_date,
          nextDueDate: r.next_due_date,
          technician: r.technician,
          notes: r.service_notes ?? '',
        })),
      );
      setIsDemoData(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const [form, setForm] = useState({
    equipmentName: '',
    equipmentType: 'Dispenser' as MaintenanceRecord['equipmentType'],
    lastServiceDate: DEMO_TODAY_ISO,
    nextDueDate: '2027-03-20',
    technician: '',
    notes: '',
  });

  const computed = useMemo(
    () => records.map((r) => computeMaintenanceStatus(r, DEMO_TODAY_ISO)),
    [records],
  );
  const filtered = computed.filter((r) => {
    if (statusFilter !== 'All' && r.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (q && !`${r.equipmentName} ${r.technician} ${r.notes}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const overdueCount = computed.filter((r) => r.status === 'Overdue').length;
  const dueSoonCount = computed.filter((r) => r.status === 'Due Soon').length;

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.equipmentName.trim() || !form.technician.trim()) {
      setFormError('Enter equipment name and technician / vendor.');
      return;
    }
    setFormError(null);
    const entry: MaintenanceRecord = {
      id: `MT-${89 + records.length}`,
      equipmentName: form.equipmentName.trim(),
      equipmentType: form.equipmentType,
      lastServiceDate: form.lastServiceDate,
      nextDueDate: form.nextDueDate,
      technician: form.technician.trim(),
      notes: form.notes.trim(),
    };
    setRecords((prev) => [entry, ...prev]);
    const res = await saveOperationalRecord('maintenance_records', {
      equipment_name: entry.equipmentName,
      equipment_type: entry.equipmentType,
      last_service_date: entry.lastServiceDate,
      next_due_date: entry.nextDueDate,
      technician: entry.technician,
      service_notes: entry.notes,
    });
    setSaveMessage(res.message);
    setForm((prev) => ({ ...prev, equipmentName: '', technician: '', notes: '' }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-bold tracking-[-0.025em] text-[#0B1F3A]">
          07 · Predictive Maintenance
        </h1>
        <p className="mt-1 text-[14px] text-slate-600">
          Track dispenser, tank sensor, compressor, and generator service histories with due-soon reminders and overdue alerts.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Overdue Services" value={String(overdueCount)} hint="Immediate inspection advised" tone={overdueCount > 0 ? 'red' : 'emerald'} />
        <KpiCard label="Due Within 14 Days" value={String(dueSoonCount)} hint="Schedule technician visits" tone={dueSoonCount > 0 ? 'amber' : 'emerald'} />
        <KpiCard label="Tracked Assets" value={String(computed.length)} hint={isDemoData ? 'Sample equipment records' : 'Loaded from Supabase'} />
      </div>

      <ModuleSectionCard title="Log Service Record" subtitle="Add a completed inspection or calibration date">
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="mt-name" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Equipment Name</label>
            <input id="mt-name" type="text" value={form.equipmentName} onChange={(e) => setForm({ ...form, equipmentName: e.target.value })} placeholder="Dispenser Pump 04" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="mt-type" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Category</label>
            <select id="mt-type" value={form.equipmentType} onChange={(e) => setForm({ ...form, equipmentType: e.target.value as MaintenanceRecord['equipmentType'] })} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px]">
              <option>Dispenser</option>
              <option>Underground Tank</option>
              <option>Air Compressor</option>
              <option>Generator / ATS</option>
            </select>
          </div>
          <div>
            <label htmlFor="mt-tech" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Technician / Vendor</label>
            <input id="mt-tech" type="text" value={form.technician} onChange={(e) => setForm({ ...form, technician: e.target.value })} placeholder="TechServe Team" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="mt-last" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Last Service Date</label>
            <input id="mt-last" type="date" value={form.lastServiceDate} onChange={(e) => setForm({ ...form, lastServiceDate: e.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="mt-due" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Next Due Date</label>
            <input id="mt-due" type="date" value={form.nextDueDate} onChange={(e) => setForm({ ...form, nextDueDate: e.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="mt-notes" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Service Notes</label>
            <input id="mt-notes" type="text" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional remarks" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            {formError && <p className="mb-2 text-[12.5px] font-medium text-red-700">{formError}</p>}
            <button type="submit" className="cursor-pointer rounded-md bg-[#047857] px-5 py-2 text-[13.5px] font-semibold text-white hover:bg-[#065f46]">
              Save Service Record
            </button>
            <PersistenceNotice lastMessage={saveMessage} />
          </div>
        </form>
      </ModuleSectionCard>

      <ModuleSectionCard
        title="Equipment Service Schedule"
        rightSlot={
          <div className="flex flex-wrap gap-2">
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search asset..." aria-label="Search maintenance assets" className="rounded-md border border-slate-300 px-3 py-1.5 text-[12.5px]" />
            <select aria-label="Filter service status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[12.5px]">
              <option value="All">All Statuses</option>
              <option value="Overdue">Overdue</option>
              <option value="Due Soon">Due Soon</option>
              <option value="OK">OK</option>
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 text-[11.5px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2.5 pr-3">Equipment</th>
                <th className="py-2.5 pr-3">Last Serviced</th>
                <th className="py-2.5 pr-3">Next Due</th>
                <th className="py-2.5 pr-3">Technician</th>
                <th className="py-2.5 pr-3 text-right">Timeline</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3 font-medium text-[#0B1F3A]">
                    {r.equipmentName}
                    <span className="block text-[11.5px] font-normal text-slate-500">{r.equipmentType}</span>
                  </td>
                  <td className="py-2.5 pr-3 text-slate-600">{r.lastServiceDate}</td>
                  <td className="py-2.5 pr-3">{r.nextDueDate}</td>
                  <td className="py-2.5 pr-3">{r.technician}</td>
                  <td className="py-2.5 pr-3 text-right font-medium">
                    {r.daysUntilDue < 0 ? `${Math.abs(r.daysUntilDue)}d overdue` : `In ${r.daysUntilDue}d`}
                  </td>
                  <td className="py-2.5">
                    <StatusBadge label={r.status} tone={r.status === 'Overdue' ? 'alert' : r.status === 'Due Soon' ? 'warn' : 'ok'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ModuleSectionCard>

      <GeminiAnalysisPanel
        moduleId="predictive-maintenance"
        description="Ask Gemini AI to prioritize upcoming dispenser and tank equipment servicing."
        dataset={{ today: DEMO_TODAY_ISO, equipment: computed }}
        isDemoData={isDemoData}
        geminiConfigured={geminiConfigured}
        defaultQuestion="Prioritize maintenance tasks by operational risk and suggest a practical 30-day service plan."
      />
    </div>
  );
}
