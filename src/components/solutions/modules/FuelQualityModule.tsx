import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Info } from 'lucide-react';
import {
  evaluateFuelQualityReport,
  type FuelQualityReport,
} from '../../../utils/aiSolutionsLogic';
import { DEMO_TODAY_ISO, SAMPLE_QUALITY_REPORTS } from '../../../utils/aiSolutionsData';
import { fetchOperationalRecords, saveOperationalRecord } from '../../../lib/recordsStore';
import {
  GeminiAnalysisPanel,
  KpiCard,
  ModuleSectionCard,
  PersistenceNotice,
  StatusBadge,
} from '../ModulePrimitives';

export function FuelQualityModule({ geminiConfigured }: { geminiConfigured: boolean }) {
  const [reports, setReports] = useState<FuelQualityReport[]>([...SAMPLE_QUALITY_REPORTS]);
  const [isDemoData, setIsDemoData] = useState(true);
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState<'All' | 'Petrol' | 'Diesel'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pass' | 'Review' | 'Fail'>('All');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchOperationalRecords<{
      id: string;
      test_date: string;
      tank_name: string;
      fuel_grade: 'Petrol' | 'Diesel';
      lab_name: string;
      density_kg_m3: number;
      water_ppm: number;
      rating_value: number;
      flash_point_c: number;
      clarity: FuelQualityReport['clarity'];
      inspector_notes: string | null;
    }>('fuel_quality_reports', 'test_date').then(({ rows, fromSupabase }) => {
      if (!active || !fromSupabase || !rows) return;
      setReports(
        rows.map((r) => ({
          id: r.id,
          testDate: r.test_date,
          tankName: r.tank_name,
          fuelGrade: r.fuel_grade,
          labName: r.lab_name,
          densityKgM3: Number(r.density_kg_m3),
          waterPpm: Number(r.water_ppm),
          ratingValue: Number(r.rating_value),
          flashPointC: Number(r.flash_point_c),
          clarity: r.clarity,
          notes: r.inspector_notes ?? '',
        })),
      );
      setIsDemoData(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const [form, setForm] = useState({
    testDate: DEMO_TODAY_ISO,
    tankName: 'Tank 01 · Petrol',
    fuelGrade: 'Petrol' as 'Petrol' | 'Diesel',
    labName: '',
    densityKgM3: '',
    waterPpm: '0',
    ratingValue: '',
    flashPointC: '60',
    clarity: 'Clear' as FuelQualityReport['clarity'],
    notes: '',
  });

  const computed = useMemo(() => reports.map(evaluateFuelQualityReport), [reports]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return computed.filter((r) => {
      if (gradeFilter !== 'All' && r.fuelGrade !== gradeFilter) return false;
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (q && !`${r.tankName} ${r.labName} ${r.flags.join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [computed, search, gradeFilter, statusFilter]);
  const flaggedCount = computed.filter((r) => r.status !== 'Pass').length;

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const density = Number(form.densityKgM3);
    const water = Number(form.waterPpm || 0);
    const rating = Number(form.ratingValue);
    const flash = Number(form.flashPointC || 0);
    if (!form.labName.trim() || !form.densityKgM3 || !form.ratingValue || Number.isNaN(density) || Number.isNaN(rating)) {
      setFormError('Enter laboratory name, density, and octane/cetane test values from the lab sheet.');
      return;
    }
    setFormError(null);
    const entry: FuelQualityReport = {
      id: `FQ-${503 + reports.length}`,
      testDate: form.testDate,
      tankName: form.tankName.trim(),
      fuelGrade: form.fuelGrade,
      labName: form.labName.trim(),
      densityKgM3: density,
      waterPpm: water,
      ratingValue: rating,
      flashPointC: flash,
      clarity: form.clarity,
      notes: form.notes.trim(),
    };
    setReports((prev) => [entry, ...prev]);
    const res = await saveOperationalRecord('fuel_quality_reports', {
      test_date: entry.testDate,
      tank_name: entry.tankName,
      fuel_grade: entry.fuelGrade,
      lab_name: entry.labName,
      density_kg_m3: entry.densityKgM3,
      water_ppm: entry.waterPpm,
      rating_value: entry.ratingValue,
      flash_point_c: entry.flashPointC,
      clarity: entry.clarity,
      inspector_notes: entry.notes,
    });
    setSaveMessage(res.message);
    setForm((prev) => ({ ...prev, labName: '', densityKgM3: '', ratingValue: '', waterPpm: '0', notes: '' }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-bold tracking-[-0.025em] text-[#0B1F3A]">
          08 · Fuel Quality Management
        </h1>
        <p className="mt-1 text-[14px] text-slate-600">
          Store physical inspection and certified laboratory test reports and flag unusual readings against standard tolerances.
        </p>
      </div>

      {/* Explicit physical testing boundary notice */}
      <div className="flex items-start gap-3 rounded-md border border-slate-200 bg-white px-4 py-3 text-[13px] text-slate-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0B1F3A]" aria-hidden="true" />
        <p>
          <strong className="font-semibold text-[#0B1F3A]">Important Limitation:</strong> AI cannot physically test fuel or detect contamination on its own. All measurements below must come from calibrated hydrometers, water-finding paste, or certified laboratory reports; this module only tracks and flags submitted numbers.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Stored Lab Reports" value={String(computed.length)} hint={isDemoData ? 'Sample inspection history' : 'Loaded from Supabase'} />
        <KpiCard label="Reports Flagged" value={String(flaggedCount)} hint="Review or Fail threshold" tone={flaggedCount > 0 ? 'amber' : 'emerald'} />
        <KpiCard label="Passing Batches" value={String(computed.length - flaggedCount)} hint="Within spec tolerances" tone="emerald" />
      </div>

      <ModuleSectionCard title="Submit Lab / Inspection Report" subtitle="Enter official measurements from your fuel testing lab sheet">
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="fq-tank" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Tank</label>
            <input id="fq-tank" type="text" value={form.tankName} onChange={(e) => setForm({ ...form, tankName: e.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="fq-grade" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Grade</label>
            <select id="fq-grade" value={form.fuelGrade} onChange={(e) => setForm({ ...form, fuelGrade: e.target.value as 'Petrol' | 'Diesel' })} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px]">
              <option value="Petrol">Petrol</option>
              <option value="Diesel">Diesel</option>
            </select>
          </div>
          <div>
            <label htmlFor="fq-lab" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Lab / Inspector Name</label>
            <input id="fq-lab" type="text" value={form.labName} onChange={(e) => setForm({ ...form, labName: e.target.value })} placeholder="Regional Testing Lab" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="fq-density" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Density (kg/m³)</label>
            <input id="fq-density" type="number" step="0.1" value={form.densityKgM3} onChange={(e) => setForm({ ...form, densityKgM3: e.target.value })} placeholder="745" className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="fq-rating" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">
              {form.fuelGrade === 'Petrol' ? 'Octane (RON)' : 'Cetane Index'}
            </label>
            <input id="fq-rating" type="number" step="0.1" value={form.ratingValue} onChange={(e) => setForm({ ...form, ratingValue: e.target.value })} placeholder={form.fuelGrade === 'Petrol' ? '92' : '49'} className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="fq-water" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Water Content (ppm)</label>
            <input id="fq-water" type="number" min="0" value={form.waterPpm} onChange={(e) => setForm({ ...form, waterPpm: e.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="fq-flash" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Flash Point (°C)</label>
            <input id="fq-flash" type="number" value={form.flashPointC} onChange={(e) => setForm({ ...form, flashPointC: e.target.value })} className="w-full rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="fq-clarity" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Visual Clarity</label>
            <select id="fq-clarity" value={form.clarity} onChange={(e) => setForm({ ...form, clarity: e.target.value as FuelQualityReport['clarity'] })} className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px]">
              <option>Clear</option>
              <option>Hazy</option>
              <option>Sediment</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            {formError && <p className="mb-2 text-[12.5px] font-medium text-red-700">{formError}</p>}
            <button type="submit" className="cursor-pointer rounded-md bg-[#047857] px-5 py-2 text-[13.5px] font-semibold text-white hover:bg-[#065f46]">
              Save &amp; Check Lab Report
            </button>
            <PersistenceNotice lastMessage={saveMessage} />
          </div>
        </form>
      </ModuleSectionCard>

      <ModuleSectionCard
        title="Inspection &amp; Lab History"
        rightSlot={
          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tank or lab..."
              aria-label="Search fuel quality reports"
              className="rounded-md border border-slate-300 px-3 py-1.5 text-[12.5px]"
            />
            <select aria-label="Filter fuel grade" value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value as typeof gradeFilter)} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[12.5px]">
              <option value="All">All Grades</option>
              <option value="Petrol">Petrol</option>
              <option value="Diesel">Diesel</option>
            </select>
            <select aria-label="Filter report status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-[12.5px]">
              <option value="All">All Statuses</option>
              <option value="Pass">Pass</option>
              <option value="Review">Review</option>
              <option value="Fail">Fail</option>
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-200 text-[11.5px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2.5 pr-3">Date / Tank</th>
                <th className="py-2.5 pr-3">Lab</th>
                <th className="py-2.5 pr-3 text-right">Density</th>
                <th className="py-2.5 pr-3 text-right">RON / Cetane</th>
                <th className="py-2.5 pr-3 text-right">Water</th>
                <th className="py-2.5 pr-3">Flags</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3">
                    <span className="font-medium text-[#0B1F3A]">{r.tankName}</span>
                    <span className="block text-[11.5px] text-slate-500">{r.testDate}</span>
                  </td>
                  <td className="py-2.5 pr-3">{r.labName}</td>
                  <td className="py-2.5 pr-3 text-right">{r.densityKgM3} kg/m³</td>
                  <td className="py-2.5 pr-3 text-right">{r.ratingValue}</td>
                  <td className="py-2.5 pr-3 text-right">{r.waterPpm} ppm</td>
                  <td className="py-2.5 pr-3 text-[12px] text-slate-600">
                    {r.flags.length ? r.flags.join('; ') : 'Within standard specs'}
                  </td>
                  <td className="py-2.5">
                    <StatusBadge label={r.status} tone={r.status === 'Pass' ? 'ok' : r.status === 'Review' ? 'warn' : 'alert'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ModuleSectionCard>

      <GeminiAnalysisPanel
        moduleId="fuel-quality"
        title="Gemini Review of Lab Reports"
        description="Gemini reviews ONLY the submitted laboratory readings below — it does not perform physical fuel testing."
        dataset={{ reports: computed }}
        isDemoData={isDemoData}
        geminiConfigured={geminiConfigured}
        defaultQuestion="Review these submitted lab report readings and explain which tanks require physical re-testing or remediation."
      />
    </div>
  );
}
