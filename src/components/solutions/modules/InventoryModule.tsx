import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  computeInventoryStatus,
  type InventoryTank,
} from '../../../utils/aiSolutionsLogic';
import { SAMPLE_INVENTORY_TANKS } from '../../../utils/aiSolutionsData';
import { fetchOperationalRecords, saveOperationalRecord } from '../../../lib/recordsStore';
import {
  GeminiAnalysisPanel,
  KpiCard,
  ModuleSectionCard,
  PersistenceNotice,
  SimpleBarChart,
  StatusBadge,
} from '../ModulePrimitives';

export function InventoryModule({ geminiConfigured }: { geminiConfigured: boolean }) {
  const [tanks, setTanks] = useState<InventoryTank[]>([...SAMPLE_INVENTORY_TANKS]);
  const [isDemoData, setIsDemoData] = useState(true);
  const [targetCoverDays, setTargetCoverDays] = useState(7);
  const [selectedTankId, setSelectedTankId] = useState(SAMPLE_INVENTORY_TANKS[0].id);
  const [deliveryLiters, setDeliveryLiters] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchOperationalRecords<{
      tank_id: string;
      tank_name: string | null;
      fuel_grade: 'Petrol' | 'Diesel';
      current_liters: number;
      capacity_liters: number;
      reorder_level_liters: number;
      daily_avg_sales_liters: number;
      last_delivery_date: string | null;
    }>('inventory_readings', 'updated_at').then(({ rows, fromSupabase }) => {
      if (!active || !fromSupabase || !rows) return;
      const latestByTank = new Map<string, InventoryTank>();
      for (const r of rows) {
        if (!latestByTank.has(r.tank_id)) {
          latestByTank.set(r.tank_id, {
            id: r.tank_id,
            tankName: r.tank_name || `${r.tank_id} · ${r.fuel_grade}`,
            fuelGrade: r.fuel_grade,
            currentLiters: Number(r.current_liters),
            capacityLiters: Number(r.capacity_liters),
            reorderLevelLiters: Number(r.reorder_level_liters),
            dailyAvgSalesLiters: Number(r.daily_avg_sales_liters),
            lastDeliveryDate: r.last_delivery_date ?? new Date().toISOString().slice(0, 10),
          });
        }
      }
      const next = Array.from(latestByTank.values());
      if (next.length > 0) {
        setTanks(next);
        setSelectedTankId(next[0].id);
        setIsDemoData(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const computed = useMemo(
    () => tanks.map((t) => computeInventoryStatus(t, targetCoverDays)),
    [tanks, targetCoverDays],
  );
  const totalStock = computed.reduce((s, t) => s + t.currentLiters, 0);
  const totalReorder = computed.reduce((s, t) => s + t.suggestedReorderLiters, 0);
  const lowCount = computed.filter((t) => t.status !== 'Healthy').length;

  const handleDeliveryUpdate = async (e: FormEvent) => {
    e.preventDefault();
    const added = Number(deliveryLiters);
    if (!deliveryLiters || Number.isNaN(added) || added <= 0) {
      setSaveMessage('Enter a positive delivery volume in liters.');
      return;
    }

    let updatedTank: InventoryTank | null = null;
    setTanks((prev) =>
      prev.map((tank) => {
        if (tank.id !== selectedTankId) return tank;
        const nextLevel = Math.min(tank.capacityLiters, tank.currentLiters + added);
        updatedTank = {
          ...tank,
          currentLiters: nextLevel,
          lastDeliveryDate: new Date().toISOString().slice(0, 10),
        };
        return updatedTank;
      }),
    );

    if (updatedTank) {
      const target = updatedTank as InventoryTank;
      const res = await saveOperationalRecord('inventory_readings', {
        tank_id: target.id,
        fuel_grade: target.fuelGrade,
        current_liters: target.currentLiters,
        capacity_liters: target.capacityLiters,
        reorder_level_liters: target.reorderLevelLiters,
        daily_avg_sales_liters: target.dailyAvgSalesLiters,
      });
      setSaveMessage(res.message);
    }
    setDeliveryLiters('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[26px] font-bold tracking-[-0.025em] text-[#0B1F3A]">
          02 · Smart Fuel Inventory
        </h1>
        <p className="mt-1 text-[14px] text-slate-600">
          Track Petrol and Diesel underground tank balances, days of cover, low-stock warnings, and suggested reorder quantities.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Total Fuel Stock" value={`${totalStock.toLocaleString()} L`} hint="Petrol & Diesel combined" tone="emerald" />
        <KpiCard label="Tanks Needing Attention" value={String(lowCount)} hint="Low stock or critical warning" tone={lowCount > 0 ? 'amber' : 'emerald'} />
        <KpiCard label="Suggested Reorder" value={`${totalReorder.toLocaleString()} L`} hint={`For ${targetCoverDays}-day target cover`} />
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {computed.map((tank) => (
          <article key={tank.id} className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[17px] font-bold text-[#0B1F3A]">{tank.tankName}</h2>
                <p className="mt-0.5 text-[12.5px] text-slate-500">
                  Last delivery: {tank.lastDeliveryDate} · Avg burn: {tank.dailyAvgSalesLiters.toLocaleString()} L/day
                </p>
              </div>
              <StatusBadge
                label={tank.status}
                tone={tank.status === 'Critical' ? 'alert' : tank.status === 'Low Stock' ? 'warn' : 'ok'}
              />
            </div>

            <div className="mt-5">
              <div className="mb-1.5 flex items-baseline justify-between text-[13.5px] tabular-nums">
                <span className="font-bold text-[#0B1F3A]">{tank.currentLiters.toLocaleString()} L</span>
                <span className="text-slate-500">{tank.fillPercent}% of {tank.capacityLiters.toLocaleString()} L</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${
                    tank.status === 'Critical'
                      ? 'bg-red-600'
                      : tank.status === 'Low Stock'
                        ? 'bg-amber-500'
                        : 'bg-[#047857]'
                  }`}
                  style={{ width: `${tank.fillPercent}%` }}
                />
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-[12.5px] tabular-nums">
              <div>
                <dt className="text-slate-500">Reorder Point</dt>
                <dd className="font-semibold text-[#0B1F3A]">{tank.reorderLevelLiters.toLocaleString()} L</dd>
              </div>
              <div>
                <dt className="text-slate-500">Est. Cover</dt>
                <dd className="font-semibold text-[#0B1F3A]">{tank.daysRemaining} days</dd>
              </div>
              <div>
                <dt className="text-slate-500">Suggested Order</dt>
                <dd className="font-semibold text-[#047857]">
                  {tank.suggestedReorderLiters > 0 ? `+${tank.suggestedReorderLiters.toLocaleString()} L` : 'None'}
                </dd>
              </div>
            </dl>
          </article>
        ))}
      </div>

      <ModuleSectionCard
        title="Stock vs Suggested Reorder"
        subtitle="Adjust target days of cover to recalculate order quantities"
        rightSlot={
          <label className="flex items-center gap-2 text-[12.5px] font-medium text-slate-700">
            Target cover:
            <select
              value={targetCoverDays}
              onChange={(e) => setTargetCoverDays(Number(e.target.value))}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[12.5px]"
            >
              <option value={5}>5 days</option>
              <option value={7}>7 days</option>
              <option value={10}>10 days</option>
            </select>
          </label>
        }
      >
        <SimpleBarChart
          unit="L"
          primaryLabel="Current Stock"
          secondaryLabel="Suggested Order"
          data={computed.map((t) => ({
            label: t.fuelGrade,
            value: t.currentLiters,
            secondaryValue: t.suggestedReorderLiters,
          }))}
        />
      </ModuleSectionCard>

      <ModuleSectionCard title="Record Fuel Delivery" subtitle="Update tank inventory after decanting a verified tanker delivery">
        <form onSubmit={handleDeliveryUpdate} className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="inv-tank" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Select Tank</label>
            <select id="inv-tank" value={selectedTankId} onChange={(e) => setSelectedTankId(e.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-[13.5px]">
              {tanks.map((t) => (
                <option key={t.id} value={t.id}>{t.tankName}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="inv-add" className="mb-1 block text-[12.5px] font-medium text-[#0B1F3A]">Delivered Volume (L)</label>
            <input id="inv-add" type="number" min="1" value={deliveryLiters} onChange={(e) => setDeliveryLiters(e.target.value)} placeholder="2000" className="rounded-md border border-slate-300 px-3 py-2 text-[13.5px]" />
          </div>
          <button type="submit" className="cursor-pointer rounded-md bg-[#047857] px-5 py-2 text-[13.5px] font-semibold text-white hover:bg-[#065f46]">
            Add Delivery
          </button>
        </form>
        <PersistenceNotice lastMessage={saveMessage} />
      </ModuleSectionCard>

      <GeminiAnalysisPanel
        moduleId="smart-fuel-inventory"
        description="Ask Gemini AI to review tank burn rates, low-stock warnings, and suggest a tanker dispatch priority plan."
        dataset={{ targetCoverDays, tanks: computed }}
        isDemoData={isDemoData}
        geminiConfigured={geminiConfigured}
        defaultQuestion="Which fuel grade should we reorder first, in what quantity, and how soon before hitting critical reserve?"
      />
    </div>
  );
}
