import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { estimateWaitMinutes, type QueueHourSlot } from '../../../utils/aiSolutionsLogic';
import { SAMPLE_QUEUE_HOURS } from '../../../utils/aiSolutionsData';
import { fetchOperationalRecords, saveOperationalRecord } from '../../../lib/recordsStore';
import {
  GeminiAnalysisPanel,
  KpiCard,
  ModuleSectionCard,
  PersistenceNotice,
  SimpleBarChart,
} from '../ModulePrimitives';

const BASELINE_LANES = 4;

export function QueuePredictionModule({ geminiConfigured }: { geminiConfigured: boolean }) {
  const [slots, setSlots] = useState<QueueHourSlot[]>([...SAMPLE_QUEUE_HOURS]);
  const [isDemoData, setIsDemoData] = useState(true);
  const [activeLanes, setActiveLanes] = useState(4);
  const [hourLabel, setHourLabel] = useState('17:00');
  const [vehicles, setVehicles] = useState('');
  const [waitMins, setWaitMins] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchOperationalRecords<{
      hour_label: string;
      vehicles_per_hour: number;
      avg_wait_minutes: number;
      active_lanes: number;
      observed_at: string;
    }>('queue_observations', 'observed_at').then(({ rows, fromSupabase }) => {
      if (!active || !fromSupabase || !rows) return;
      const latestByHour = new Map<string, QueueHourSlot>();
      for (const r of rows) {
        if (latestByHour.has(r.hour_label)) continue;
        const laneFactor = Number(r.active_lanes) > 0 ? Number(r.active_lanes) / BASELINE_LANES : 1;
        latestByHour.set(r.hour_label, {
          hourLabel: r.hour_label,
          avgVehicles: Number(r.vehicles_per_hour),
          baseWaitMinutes: Number((Number(r.avg_wait_minutes) * laneFactor).toFixed(1)),
        });
      }
      if (latestByHour.size > 0) {
        setSlots(Array.from(latestByHour.values()).sort((a, b) => a.hourLabel.localeCompare(b.hourLabel)));
        setIsDemoData(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const projected = useMemo(
    () =>
      slots.map((s) => ({
        ...s,
        estWait: estimateWaitMinutes(s.baseWaitMinutes, BASELINE_LANES, activeLanes),
      })),
    [slots, activeLanes],
  );

  const peak = projected.reduce(
    (best, cur) => (cur.estWait > best.estWait ? cur : best),
    projected[0],
  );
  const avgWait = (
    projected.reduce((sum, s) => sum + s.estWait, 0) / Math.max(projected.length, 1)
  ).toFixed(1);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const v = Number(vehicles);
    const w = Number(waitMins);
    if (!vehicles || !waitMins || Number.isNaN(v) || v < 0 || Number.isNaN(w) || w <= 0) {
      setSaveMessage('Enter valid vehicle count and observed wait time.');
      return;
    }
    const next: QueueHourSlot = { hourLabel, avgVehicles: v, baseWaitMinutes: w };
    setSlots((prev) => [...prev.filter((p) => p.hourLabel !== hourLabel), next].sort((a, b) => a.hourLabel.localeCompare(b.hourLabel)));
    const res = await saveOperationalRecord('queue_observations', {
      hour_label: hourLabel,
      vehicles_per_hour: v,
      avg_wait_minutes: w,
      active_lanes: activeLanes,
    });
    setSaveMessage(res.message);
    setVehicles('');
    setWaitMins('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-bold tracking-[-0.025em] text-[#0B1F3A]">
          06 · AI Queue Prediction
        </h1>
        <p className="mt-1 text-[14px] text-slate-600">
          Estimate customer wait times across busy hours based on historical traffic and open dispenser lanes.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Peak Hour" value={peak.hourLabel} hint={`${peak.avgVehicles} vehicles/hr (${isDemoData ? 'sample' : 'Supabase'})`} tone="amber" />
        <KpiCard label="Peak Est. Wait" value={`${peak.estWait} min`} hint={`With ${activeLanes} active lanes`} tone={peak.estWait > 8 ? 'red' : 'emerald'} />
        <KpiCard label="Daily Avg Wait" value={`${avgWait} min`} hint="Estimated waiting period" />
      </div>

      <ModuleSectionCard
        title="Estimated Wait Time by Hour (Minutes)"
        subtitle="Adjust active dispenser lanes to simulate staffing impact"
        rightSlot={
          <label className="flex items-center gap-2 text-[12.5px] font-medium text-slate-700">
            Active lanes:
            <select
              value={activeLanes}
              onChange={(e) => setActiveLanes(Number(e.target.value))}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[12.5px]"
            >
              {[2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>{n} lanes</option>
              ))}
            </select>
          </label>
        }
      >
        <SimpleBarChart
          unit="min"
          primaryLabel="Est. Wait Time"
          data={projected.map((s) => ({
            label: s.hourLabel,
            value: s.estWait,
            hint: `${s.avgVehicles} veh/hr`,
            highlight: s.estWait >= 9 ? 'red' : s.estWait >= 6 ? 'amber' : 'emerald',
          }))}
        />
      </ModuleSectionCard>

      <ModuleSectionCard title="Log Queue Observation" subtitle="Record real forecourt traffic counts to refine future wait estimates">
        <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="qp-hour" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Hour</label>
            <input id="qp-hour" type="text" value={hourLabel} onChange={(e) => setHourLabel(e.target.value)} className="w-28 rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="qp-veh" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Vehicles / Hour</label>
            <input id="qp-veh" type="number" min="0" value={vehicles} onChange={(e) => setVehicles(e.target.value)} placeholder="42" className="w-36 rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <div>
            <label htmlFor="qp-wait" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Avg Wait (min)</label>
            <input id="qp-wait" type="number" step="0.1" min="0.5" value={waitMins} onChange={(e) => setWaitMins(e.target.value)} placeholder="6.5" className="w-36 rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <button type="submit" className="cursor-pointer rounded-md bg-[#047857] px-5 py-2 text-[13.5px] font-semibold text-white hover:bg-[#065f46]">
            Log Observation
          </button>
        </form>
        <PersistenceNotice lastMessage={saveMessage} />
      </ModuleSectionCard>

      <GeminiAnalysisPanel
        moduleId="ai-queue-prediction"
        description="Use Gemini AI to analyze busy hours and recommend attendant scheduling by shift."
        dataset={{ activeLanes, slots: projected }}
        isDemoData={isDemoData}
        geminiConfigured={geminiConfigured}
        defaultQuestion="Which hours create the worst waiting times, and how many lanes or attendants should we schedule?"
      />
    </div>
  );
}
