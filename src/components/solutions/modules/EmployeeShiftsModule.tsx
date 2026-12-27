import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { formatCurrencyPkr, type ShiftRecord } from '../../../utils/aiSolutionsLogic';
import { DEMO_TODAY_ISO, SAMPLE_SHIFT_RECORDS } from '../../../utils/aiSolutionsData';
import { fetchOperationalRecords, saveOperationalRecord } from '../../../lib/recordsStore';
import {
  KpiCard,
  ModuleSectionCard,
  PersistenceNotice,
  SimpleBarChart,
  StatusBadge,
} from '../ModulePrimitives';

export function EmployeeShiftsModule() {
  const [shifts, setShifts] = useState<ShiftRecord[]>([...SAMPLE_SHIFT_RECORDS]);
  const [search, setSearch] = useState('');
  const [attendanceFilter, setAttendanceFilter] = useState<'All' | 'Present' | 'Late' | 'Absent'>('All');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchOperationalRecords<{
      id: string;
      shift_date: string;
      employee_name: string;
      role_title: string;
      shift_window: ShiftRecord['shiftWindow'];
      attendance: ShiftRecord['attendance'];
      fuel_sales_l: number;
      cash_collected_pkr: number;
    }>('shift_records', 'shift_date').then(({ rows, fromSupabase }) => {
      if (!active || !fromSupabase || !rows) return;
      setShifts(
        rows.map((r) => ({
          id: r.id,
          date: r.shift_date,
          employeeName: r.employee_name,
          role: r.role_title,
          shiftWindow: r.shift_window,
          attendance: r.attendance,
          fuelSalesL: Number(r.fuel_sales_l),
          cashCollectedPkr: Number(r.cash_collected_pkr),
        })),
      );
    });
    return () => {
      active = false;
    };
  }, []);

  const [form, setForm] = useState({
    date: DEMO_TODAY_ISO,
    employeeName: '',
    role: 'Pump Attendant',
    shiftWindow: 'Morning (06–14)' as ShiftRecord['shiftWindow'],
    attendance: 'Present' as ShiftRecord['attendance'],
    fuelSalesL: '',
    cashCollectedPkr: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shifts.filter((s) => {
      if (attendanceFilter !== 'All' && s.attendance !== attendanceFilter) return false;
      if (q && !`${s.employeeName} ${s.role} ${s.shiftWindow}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [shifts, search, attendanceFilter]);

  const totalSalesL = shifts.reduce((s, r) => s + r.fuelSalesL, 0);
  const totalCash = shifts.reduce((s, r) => s + r.cashCollectedPkr, 0);
  const lateOrAbsent = shifts.filter((r) => r.attendance !== 'Present').length;

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.employeeName.trim()) {
      setFormError('Enter the employee name.');
      return;
    }
    const salesL = Number(form.fuelSalesL || 0);
    const cash = Number(form.cashCollectedPkr || 0);
    if (Number.isNaN(salesL) || salesL < 0 || Number.isNaN(cash) || cash < 0) {
      setFormError('Fuel sales and cash collected must be non-negative numbers.');
      return;
    }
    setFormError(null);
    const entry: ShiftRecord = {
      id: `SH-${305 + shifts.length}`,
      date: form.date,
      employeeName: form.employeeName.trim(),
      role: form.role.trim() || 'Pump Attendant',
      shiftWindow: form.shiftWindow,
      attendance: form.attendance,
      fuelSalesL: salesL,
      cashCollectedPkr: cash,
    };
    setShifts((prev) => [entry, ...prev]);
    const res = await saveOperationalRecord('shift_records', {
      shift_date: entry.date,
      employee_name: entry.employeeName,
      role_title: entry.role,
      shift_window: entry.shiftWindow,
      attendance: entry.attendance,
      fuel_sales_l: entry.fuelSalesL,
      cash_collected_pkr: entry.cashCollectedPkr,
    });
    setSaveMessage(res.message);
    setForm((prev) => ({ ...prev, employeeName: '', fuelSalesL: '', cashCollectedPkr: '' }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-bold tracking-[-0.025em] text-[#0B1F3A]">
          04 · Employee &amp; Shift Management
        </h1>
        <p className="mt-1 text-[14px] text-slate-600">
          Maintain employee attendance, shift windows, shift-wise fuel liters dispensed, and cash collected.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Shift Fuel Volume" value={`${totalSalesL.toLocaleString()} L`} hint="Logged sample shifts" />
        <KpiCard label="Cash Collected" value={formatCurrencyPkr(totalCash)} hint="Across listed shifts" tone="emerald" />
        <KpiCard label="Late / Absent Alerts" value={String(lateOrAbsent)} hint="Attendance follow-ups" tone={lateOrAbsent > 0 ? 'amber' : 'emerald'} />
      </div>

      <ModuleSectionCard title="Fuel Volume by Employee Shift (L)" subtitle="Compare dispensing output across logged staff shifts">
        <SimpleBarChart
          unit="L"
          primaryLabel="Fuel Sales"
          data={shifts.slice(0, 8).map((s) => ({
            label: s.employeeName.split(' ')[0],
            value: s.fuelSalesL,
            hint: s.shiftWindow,
            highlight: s.attendance === 'Absent' ? 'red' : s.attendance === 'Late' ? 'amber' : 'navy',
          }))}
        />
      </ModuleSectionCard>

      <ModuleSectionCard title="Log Shift Record" subtitle="Add attendance, shift timing, fuel sold, and cash handover">
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="sh-name" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Employee Name</label>
            <input id="sh-name" type="text" value={form.employeeName} onChange={(e) => setForm({ ...form, employeeName: e.target.value })} placeholder="Bilal Hassan" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="sh-role" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Role</label>
            <input id="sh-role" type="text" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="sh-window" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Shift Window</label>
            <select id="sh-window" value={form.shiftWindow} onChange={(e) => setForm({ ...form, shiftWindow: e.target.value as ShiftRecord['shiftWindow'] })} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px]">
              <option>Morning (06–14)</option>
              <option>Evening (14–22)</option>
              <option>Night (22–06)</option>
            </select>
          </div>
          <div>
            <label htmlFor="sh-att" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Attendance</label>
            <select id="sh-att" value={form.attendance} onChange={(e) => setForm({ ...form, attendance: e.target.value as ShiftRecord['attendance'] })} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px]">
              <option>Present</option>
              <option>Late</option>
              <option>Absent</option>
            </select>
          </div>
          <div>
            <label htmlFor="sh-sales" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Fuel Sold (L)</label>
            <input id="sh-sales" type="number" min="0" value={form.fuelSalesL} onChange={(e) => setForm({ ...form, fuelSalesL: e.target.value })} placeholder="750" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="sh-cash" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Cash Collected (PKR)</label>
            <input id="sh-cash" type="number" min="0" value={form.cashCollectedPkr} onChange={(e) => setForm({ ...form, cashCollectedPkr: e.target.value })} placeholder="68000" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div className="flex items-end sm:col-span-2">
            <div>
              {formError && <p className="mb-2 text-[12.5px] font-medium text-red-700">{formError}</p>}
              <button type="submit" className="cursor-pointer rounded-md bg-[#047857] px-5 py-2 text-[13.5px] font-semibold text-white hover:bg-[#065f46]">
                Add Shift Record
              </button>
            </div>
          </div>
        </form>
        <PersistenceNotice lastMessage={saveMessage} />
      </ModuleSectionCard>

      <ModuleSectionCard
        title="Attendance &amp; Shift History"
        rightSlot={
          <div className="flex flex-wrap gap-2">
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search employee..." aria-label="Search employee shifts" className="rounded-md border border-slate-300 px-3 py-1.5 text-[12.5px]" />
            <select aria-label="Filter attendance" value={attendanceFilter} onChange={(e) => setAttendanceFilter(e.target.value as typeof attendanceFilter)} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[12.5px]">
              <option value="All">All Attendance</option>
              <option value="Present">Present</option>
              <option value="Late">Late</option>
              <option value="Absent">Absent</option>
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 text-[11.5px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2.5 pr-3">Date</th>
                <th className="py-2.5 pr-3">Employee</th>
                <th className="py-2.5 pr-3">Shift</th>
                <th className="py-2.5 pr-3">Attendance</th>
                <th className="py-2.5 pr-3 text-right">Fuel Sold</th>
                <th className="py-2.5 text-right">Cash Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3 text-slate-600">{s.date}</td>
                  <td className="py-2.5 pr-3 font-medium text-[#0B1F3A]">
                    {s.employeeName} <span className="block text-[11.5px] font-normal text-slate-500">{s.role}</span>
                  </td>
                  <td className="py-2.5 pr-3">{s.shiftWindow}</td>
                  <td className="py-2.5 pr-3">
                    <StatusBadge label={s.attendance} tone={s.attendance === 'Present' ? 'ok' : s.attendance === 'Late' ? 'warn' : 'alert'} />
                  </td>
                  <td className="py-2.5 pr-3 text-right">{s.fuelSalesL.toLocaleString()} L</td>
                  <td className="py-2.5 text-right font-semibold">{formatCurrencyPkr(s.cashCollectedPkr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ModuleSectionCard>
    </div>
  );
}
