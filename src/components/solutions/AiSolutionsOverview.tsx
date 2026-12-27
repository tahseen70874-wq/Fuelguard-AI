import { useEffect, useState } from 'react';
import { ArrowRight, AlertTriangle } from 'lucide-react';
import {
  AI_MODULES,
  AI_MODULE_CATEGORIES,
  computeExtinguisherStatus,
  computeFuelLossEntry,
  computeMaintenanceStatus,
  evaluateFuelQualityReport,
  type AiModuleId,
  type FireExtinguisherRecord,
  type FuelQualityReport,
  type MaintenanceRecord,
} from '../../utils/aiSolutionsLogic';
import {
  DEMO_TODAY_ISO,
  SAMPLE_EXTINGUISHERS,
  SAMPLE_FUEL_LOSS_LOGS,
  SAMPLE_MAINTENANCE_RECORDS,
  SAMPLE_QUALITY_REPORTS,
} from '../../utils/aiSolutionsData';
import { fetchOperationalRecords } from '../../lib/recordsStore';
import { MODULE_ICONS } from './AiSolutionsLayout';
import { KpiCard, StatusBadge } from './ModulePrimitives';

interface AiSolutionsOverviewProps {
  dashboardRole: 'owner' | 'manager';
  onOpenModule: (id: AiModuleId) => void;
}

export function AiSolutionsOverview({
  dashboardRole,
  onOpenModule,
}: AiSolutionsOverviewProps) {
  const [suspiciousCount, setSuspiciousCount] = useState(
    () =>
      SAMPLE_FUEL_LOSS_LOGS.filter(
        (log) => computeFuelLossEntry(log).status === 'Suspicious',
      ).length,
  );
  const [overdueMaintenance, setOverdueMaintenance] = useState(
    () =>
      SAMPLE_MAINTENANCE_RECORDS.filter(
        (rec) => computeMaintenanceStatus(rec, DEMO_TODAY_ISO).status === 'Overdue',
      ).length,
  );
  const [expiredExtinguishers, setExpiredExtinguishers] = useState(
    () =>
      SAMPLE_EXTINGUISHERS.filter(
        (ext) => computeExtinguisherStatus(ext, DEMO_TODAY_ISO).status === 'Expired',
      ).length,
  );
  const [qualityAlerts, setQualityAlerts] = useState(
    () =>
      SAMPLE_QUALITY_REPORTS.filter(
        (rep) => evaluateFuelQualityReport(rep).status !== 'Pass',
      ).length,
  );
  const [liveFlags, setLiveFlags] = useState({
    fuelLoss: false,
    maintenance: false,
    quality: false,
    safety: false,
  });

  useEffect(() => {
    let active = true;
    Promise.all([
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
      }>('fuel_loss_logs', 'log_date'),
      fetchOperationalRecords<{
        id: string;
        equipment_name: string;
        equipment_type: MaintenanceRecord['equipmentType'];
        last_service_date: string;
        next_due_date: string;
        technician: string;
        service_notes: string | null;
      }>('maintenance_records', 'next_due_date'),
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
      }>('fuel_quality_reports', 'test_date'),
      fetchOperationalRecords<{
        id: string;
        unit_code: string;
        location: string;
        extinguisher_type: FireExtinguisherRecord['type'];
        last_checked_date: string;
        expiry_date: string;
      }>('fire_extinguishers', 'expiry_date'),
    ]).then(([flRes, mtRes, fqRes, exRes]) => {
      if (!active) return;
      const nextFlags = { fuelLoss: false, maintenance: false, quality: false, safety: false };

      if (flRes.fromSupabase && flRes.rows) {
        setSuspiciousCount(
          flRes.rows.filter(
            (r) =>
              computeFuelLossEntry({
                id: r.id,
                date: r.log_date,
                tankName: r.tank_name,
                fuelGrade: r.fuel_grade,
                openingStockL: Number(r.opening_stock_l),
                deliveriesL: Number(r.deliveries_l),
                salesL: Number(r.sales_l),
                actualClosingL: Number(r.actual_closing_l),
                notes: r.notes ?? '',
              }).status === 'Suspicious',
          ).length,
        );
        nextFlags.fuelLoss = true;
      }

      if (mtRes.fromSupabase && mtRes.rows) {
        setOverdueMaintenance(
          mtRes.rows.filter(
            (r) =>
              computeMaintenanceStatus(
                {
                  id: r.id,
                  equipmentName: r.equipment_name,
                  equipmentType: r.equipment_type,
                  lastServiceDate: r.last_service_date,
                  nextDueDate: r.next_due_date,
                  technician: r.technician,
                  notes: r.service_notes ?? '',
                },
                DEMO_TODAY_ISO,
              ).status === 'Overdue',
          ).length,
        );
        nextFlags.maintenance = true;
      }

      if (fqRes.fromSupabase && fqRes.rows) {
        setQualityAlerts(
          fqRes.rows.filter(
            (r) =>
              evaluateFuelQualityReport({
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
              }).status !== 'Pass',
          ).length,
        );
        nextFlags.quality = true;
      }

      if (exRes.fromSupabase && exRes.rows) {
        setExpiredExtinguishers(
          exRes.rows.filter(
            (r) =>
              computeExtinguisherStatus(
                {
                  id: r.id,
                  unitCode: r.unit_code,
                  location: r.location,
                  type: r.extinguisher_type,
                  lastCheckedDate: r.last_checked_date,
                  expiryDate: r.expiry_date,
                },
                DEMO_TODAY_ISO,
              ).status === 'Expired',
          ).length,
        );
        nextFlags.safety = true;
      }

      setLiveFlags(nextFlags);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-[26px] font-bold tracking-[-0.025em] text-[#0B1F3A] sm:text-[30px]">
          AI Solutions — {dashboardRole === 'owner' ? 'Owner' : 'Manager'} Operations Suite
        </h1>
        <p className="mt-2 max-w-[68ch] text-[14.5px] leading-relaxed text-slate-600">
          Ten dedicated modules for petrol pump monitoring, reconciliation, forecasting, maintenance, lab quality tracking, reporting, and safety compliance. Open any module to inspect records, log new entries, or run genuine Gemini AI analysis.
        </p>
      </div>

      {/* Quick cross-module alert summary (sample demo data until Supabase is connected) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Suspicious Variance Logs"
          value={String(suspiciousCount)}
          hint={liveFlags.fuelLoss ? 'Live Supabase logs' : 'Sample Tank 02 Diesel alert'}
          tone={suspiciousCount > 0 ? 'red' : 'emerald'}
          icon={<AlertTriangle className="h-4 w-4 text-red-600" aria-hidden="true" />}
        />
        <KpiCard
          label="Overdue Equipment Services"
          value={String(overdueMaintenance)}
          hint={liveFlags.maintenance ? 'Live Supabase records' : 'Dispenser Pump 02 calibration'}
          tone={overdueMaintenance > 0 ? 'red' : 'emerald'}
        />
        <KpiCard
          label="Lab Reports Flagged"
          value={String(qualityAlerts)}
          hint={liveFlags.quality ? 'Live Supabase lab reports' : 'Physical lab report review'}
          tone={qualityAlerts > 0 ? 'amber' : 'emerald'}
        />
        <KpiCard
          label="Expired Extinguishers"
          value={String(expiredExtinguishers)}
          hint={liveFlags.safety ? 'Live Supabase safety records' : 'Generator Room unit FE-GEN-01'}
          tone={expiredExtinguishers > 0 ? 'red' : 'emerald'}
        />
      </div>

      {/* Categorized 10-Module Directory */}
      {AI_MODULE_CATEGORIES.map((category) => {
        const modules = AI_MODULES.filter((m) => m.category === category);
        return (
          <section key={category}>
            <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2">
              <h2 className="font-display text-[17px] font-bold text-[#0B1F3A]">{category}</h2>
              <span className="text-[12px] font-medium text-slate-500">
                {modules.length} {modules.length === 1 ? 'module' : 'modules'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {modules.map((mod) => {
                const Icon = MODULE_ICONS[mod.id];
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => onOpenModule(mod.id)}
                    className="group flex h-full cursor-pointer flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 text-left transition-colors duration-150 hover:border-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <Icon
                          className="h-5 w-5 text-[#0B1F3A] transition-colors group-hover:text-[#047857]"
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                        <div className="flex items-center gap-2">
                          {mod.usesGemini && (
                            <StatusBadge label="Gemini AI" tone="ok" />
                          )}
                          <span className="text-[12px] font-semibold text-slate-400 tabular-nums">
                            {mod.number}
                          </span>
                        </div>
                      </div>
                      <h3 className="mt-4 font-display text-[16px] font-bold text-[#0B1F3A]">
                        {mod.title}
                      </h3>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-600">
                        {mod.summary}
                      </p>
                    </div>

                    <span className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#047857]">
                      <span>Open Module</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
