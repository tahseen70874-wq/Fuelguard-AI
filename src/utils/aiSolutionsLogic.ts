export type AiModuleId =
  | 'fuel-loss-detection'
  | 'smart-fuel-inventory'
  | 'ai-sales-forecasting'
  | 'employee-shifts'
  | 'cash-management'
  | 'ai-queue-prediction'
  | 'predictive-maintenance'
  | 'fuel-quality'
  | 'ai-business-reports'
  | 'fire-safety';

export type ModuleCategory =
  | 'Fuel Control'
  | 'Operations'
  | 'Reliability & Compliance'
  | 'Reporting';

export interface AiModuleMeta {
  id: AiModuleId;
  number: string;
  title: string;
  shortTitle: string;
  category: ModuleCategory;
  summary: string;
  usesGemini: boolean;
}

export const AI_MODULES: readonly AiModuleMeta[] = [
  {
    id: 'fuel-loss-detection',
    number: '01',
    title: 'AI Fuel Loss Detection',
    shortTitle: 'Fuel Loss Detection',
    category: 'Fuel Control',
    summary: 'Compare opening, deliveries, sales, and closing stock to flag suspicious fuel variances.',
    usesGemini: true,
  },
  {
    id: 'smart-fuel-inventory',
    number: '02',
    title: 'Smart Fuel Inventory',
    shortTitle: 'Smart Inventory',
    category: 'Fuel Control',
    summary: 'Monitor Petrol and Diesel tanks with low-stock warnings and reorder suggestions.',
    usesGemini: true,
  },
  {
    id: 'ai-sales-forecasting',
    number: '03',
    title: 'AI Sales Forecasting',
    shortTitle: 'Sales Forecasting',
    category: 'Fuel Control',
    summary: 'Analyze historical fuel volumes and project upcoming Petrol and Diesel demand.',
    usesGemini: true,
  },
  {
    id: 'employee-shifts',
    number: '04',
    title: 'Employee & Shift Management',
    shortTitle: 'Employee & Shifts',
    category: 'Operations',
    summary: 'Track employee attendance, shift timings, fuel volumes sold, and cash totals.',
    usesGemini: false,
  },
  {
    id: 'cash-management',
    number: '05',
    title: 'Cash Management',
    shortTitle: 'Cash Management',
    category: 'Operations',
    summary: 'Compare recorded sales against cash received and surface shift discrepancies.',
    usesGemini: true,
  },
  {
    id: 'ai-queue-prediction',
    number: '06',
    title: 'AI Queue Prediction',
    shortTitle: 'Queue Prediction',
    category: 'Operations',
    summary: 'Analyze historical busy hours to estimate customer waiting periods by lane count.',
    usesGemini: true,
  },
  {
    id: 'predictive-maintenance',
    number: '07',
    title: 'Predictive Maintenance',
    shortTitle: 'Maintenance',
    category: 'Reliability & Compliance',
    summary: 'Track dispenser and equipment service histories, upcoming dates, and overdue alerts.',
    usesGemini: true,
  },
  {
    id: 'fuel-quality',
    number: '08',
    title: 'Fuel Quality Management',
    shortTitle: 'Fuel Quality',
    category: 'Reliability & Compliance',
    summary: 'Store physical lab and inspection reports and flag readings outside specification.',
    usesGemini: true,
  },
  {
    id: 'ai-business-reports',
    number: '09',
    title: 'AI Business Reports',
    shortTitle: 'Business Reports',
    category: 'Reporting',
    summary: 'Generate daily, weekly, and monthly summaries of sales, expenses, profit, and shifts.',
    usesGemini: true,
  },
  {
    id: 'fire-safety',
    number: '10',
    title: 'Fire & Safety Management',
    shortTitle: 'Fire & Safety',
    category: 'Reliability & Compliance',
    summary: 'Maintain inspection checklists, extinguisher expiry alerts, and emergency contacts.',
    usesGemini: false,
  },
];

export const AI_MODULE_CATEGORIES: readonly ModuleCategory[] = [
  'Fuel Control',
  'Operations',
  'Reliability & Compliance',
  'Reporting',
];

export function getModuleMetaById(id: string): AiModuleMeta | null {
  return AI_MODULES.find((item) => item.id === id) ?? null;
}

// 1. Fuel Loss Detection
export interface FuelLossLog {
  id: string;
  date: string;
  tankName: string;
  fuelGrade: 'Petrol' | 'Diesel';
  openingStockL: number;
  deliveriesL: number;
  salesL: number;
  actualClosingL: number;
  notes: string;
}

export interface FuelLossComputed extends FuelLossLog {
  expectedClosingL: number;
  varianceL: number;
  variancePercent: number;
  status: 'Normal' | 'Monitor' | 'Suspicious';
}

export function computeFuelLossEntry(entry: FuelLossLog): FuelLossComputed {
  const expectedClosingL = Number(
    (entry.openingStockL + entry.deliveriesL - entry.salesL).toFixed(2),
  );
  const varianceL = Number((entry.actualClosingL - expectedClosingL).toFixed(2));
  const baseVolume = Math.max(entry.salesL, 1);
  const variancePercent = Number(((varianceL / baseVolume) * 100).toFixed(2));
  const absVar = Math.abs(varianceL);
  const absPct = Math.abs(variancePercent);

  let status: FuelLossComputed['status'] = 'Normal';
  if (absVar > 25 || absPct > 1.0) {
    status = 'Suspicious';
  } else if (absVar > 12 || absPct > 0.5) {
    status = 'Monitor';
  }

  return { ...entry, expectedClosingL, varianceL, variancePercent, status };
}

// 2. Smart Fuel Inventory
export interface InventoryTank {
  id: string;
  tankName: string;
  fuelGrade: 'Petrol' | 'Diesel';
  currentLiters: number;
  capacityLiters: number;
  reorderLevelLiters: number;
  dailyAvgSalesLiters: number;
  lastDeliveryDate: string;
}

export interface InventoryComputed extends InventoryTank {
  fillPercent: number;
  daysRemaining: number;
  suggestedReorderLiters: number;
  status: 'Healthy' | 'Low Stock' | 'Critical';
}

export function computeInventoryStatus(
  tank: InventoryTank,
  targetCoverDays = 7,
): InventoryComputed {
  const safeCap = Math.max(tank.capacityLiters, 1);
  const fillPercent = Math.min(100, Math.max(0, Math.round((tank.currentLiters / safeCap) * 100)));
  const dailyBurn = Math.max(tank.dailyAvgSalesLiters, 1);
  const daysRemaining = Number((tank.currentLiters / dailyBurn).toFixed(1));
  const targetStock = Math.min(tank.capacityLiters * 0.9, dailyBurn * targetCoverDays);
  const suggestedReorderLiters =
    tank.currentLiters < targetStock
      ? Math.round((targetStock - tank.currentLiters) / 100) * 100
      : 0;

  let status: InventoryComputed['status'] = 'Healthy';
  if (tank.currentLiters <= tank.reorderLevelLiters * 0.7 || daysRemaining < 2.5) {
    status = 'Critical';
  } else if (tank.currentLiters <= tank.reorderLevelLiters || daysRemaining < 4.5) {
    status = 'Low Stock';
  }

  return { ...tank, fillPercent, daysRemaining, suggestedReorderLiters, status };
}

// 3. Sales Forecasting
export interface DailyFuelSalePoint {
  date: string;
  label: string;
  petrolLiters: number;
  dieselLiters: number;
  revenuePkr: number;
}

export interface ForecastPoint {
  label: string;
  projectedPetrolL: number;
  projectedDieselL: number;
}

/**
 * Simple deterministic moving-average + trend baseline from historical data.
 * Clearly labeled in the UI as a statistical baseline, distinct from Gemini AI analysis.
 */
export function buildStatisticalForecast(
  history: readonly DailyFuelSalePoint[],
  daysAhead = 7,
): ForecastPoint[] {
  if (history.length === 0) return [];
  const windowSize = Math.min(7, history.length);
  const recent = history.slice(-windowSize);
  const earlier = history.slice(Math.max(0, history.length - windowSize * 2), -windowSize);

  const avg = (arr: readonly number[]) =>
    arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

  const petrolRecent = avg(recent.map((d) => d.petrolLiters));
  const dieselRecent = avg(recent.map((d) => d.dieselLiters));

  const petrolTrend =
    earlier.length > 0
      ? Math.max(-0.08, Math.min(0.08, (petrolRecent - avg(earlier.map((d) => d.petrolLiters))) / Math.max(avg(earlier.map((d) => d.petrolLiters)), 1)))
      : 0;
  const dieselTrend =
    earlier.length > 0
      ? Math.max(-0.08, Math.min(0.08, (dieselRecent - avg(earlier.map((d) => d.dieselLiters))) / Math.max(avg(earlier.map((d) => d.dieselLiters)), 1)))
      : 0;

  const weekdayMultipliers = [0.95, 0.98, 1.0, 1.02, 1.08, 1.12, 0.96];
  return Array.from({ length: daysAhead }, (_, index) => {
    const step = index + 1;
    const mult = weekdayMultipliers[index % 7];
    return {
      label: `Day +${step}`,
      projectedPetrolL: Math.round(petrolRecent * (1 + petrolTrend * (step / daysAhead)) * mult),
      projectedDieselL: Math.round(dieselRecent * (1 + dieselTrend * (step / daysAhead)) * mult),
    };
  });
}

// 4. Employee & Shift Management
export interface ShiftRecord {
  id: string;
  date: string;
  employeeName: string;
  role: string;
  shiftWindow: 'Morning (06–14)' | 'Evening (14–22)' | 'Night (22–06)';
  attendance: 'Present' | 'Late' | 'Absent';
  fuelSalesL: number;
  cashCollectedPkr: number;
}

// 5. Cash Management
export interface CashReconciliationRecord {
  id: string;
  date: string;
  shiftLabel: string;
  cashierName: string;
  recordedSalesPkr: number;
  cardFleetPkr: number;
  cashReceivedPkr: number;
  notes: string;
}

export interface CashComputed extends CashReconciliationRecord {
  expectedCashPkr: number;
  discrepancyPkr: number;
  status: 'Matched' | 'Shortage' | 'Overage';
}

export function computeCashDiscrepancy(record: CashReconciliationRecord): CashComputed {
  const expectedCashPkr = Math.round(record.recordedSalesPkr - record.cardFleetPkr);
  const discrepancyPkr = Math.round(record.cashReceivedPkr - expectedCashPkr);
  let status: CashComputed['status'] = 'Matched';
  if (discrepancyPkr < -50) {
    status = 'Shortage';
  } else if (discrepancyPkr > 50) {
    status = 'Overage';
  }
  return { ...record, expectedCashPkr, discrepancyPkr, status };
}

// 6. Queue Prediction
export interface QueueHourSlot {
  hourLabel: string;
  avgVehicles: number;
  baseWaitMinutes: number;
}

export function estimateWaitMinutes(
  baseWaitMinutes: number,
  baselineLanes: number,
  activeLanes: number,
): number {
  const lanes = Math.max(1, activeLanes);
  const adjusted = (baseWaitMinutes * baselineLanes) / lanes;
  return Number(Math.max(1, adjusted).toFixed(1));
}

// 7. Predictive Maintenance
export interface MaintenanceRecord {
  id: string;
  equipmentName: string;
  equipmentType: 'Dispenser' | 'Underground Tank' | 'Air Compressor' | 'Generator / ATS';
  lastServiceDate: string;
  nextDueDate: string;
  technician: string;
  notes: string;
}

export interface MaintenanceComputed extends MaintenanceRecord {
  daysUntilDue: number;
  status: 'OK' | 'Due Soon' | 'Overdue';
}

export function computeMaintenanceStatus(
  record: MaintenanceRecord,
  todayIso: string,
): MaintenanceComputed {
  const dueMs = Date.parse(record.nextDueDate + 'T00:00:00Z');
  const todayMs = Date.parse(todayIso + 'T00:00:00Z');
  const daysUntilDue = Number.isNaN(dueMs) || Number.isNaN(todayMs)
    ? 0
    : Math.round((dueMs - todayMs) / (1000 * 60 * 60 * 24));

  let status: MaintenanceComputed['status'] = 'OK';
  if (daysUntilDue < 0) {
    status = 'Overdue';
  } else if (daysUntilDue <= 14) {
    status = 'Due Soon';
  }
  return { ...record, daysUntilDue, status };
}

// 8. Fuel Quality Management (Lab report tracking — NOT physical AI testing)
export interface FuelQualityReport {
  id: string;
  testDate: string;
  tankName: string;
  fuelGrade: 'Petrol' | 'Diesel';
  labName: string;
  densityKgM3: number;
  waterPpm: number;
  ratingValue: number; // RON for Petrol, Cetane for Diesel
  flashPointC: number;
  clarity: 'Clear' | 'Hazy' | 'Sediment';
  notes: string;
}

export interface FuelQualityComputed extends FuelQualityReport {
  flags: string[];
  status: 'Pass' | 'Review' | 'Fail';
}

export function evaluateFuelQualityReport(report: FuelQualityReport): FuelQualityComputed {
  const flags: string[] = [];

  if (report.fuelGrade === 'Petrol') {
    if (report.densityKgM3 < 720 || report.densityKgM3 > 775) {
      flags.push('Petrol density outside 720–775 kg/m³');
    }
    if (report.ratingValue < 92) {
      flags.push('Octane (RON) below 92 minimum');
    }
    if (report.waterPpm > 100) {
      flags.push('Water content exceeds 100 ppm');
    }
  } else {
    if (report.densityKgM3 < 820 || report.densityKgM3 > 860) {
      flags.push('Diesel density outside 820–860 kg/m³');
    }
    if (report.ratingValue < 48) {
      flags.push('Cetane index below 48 minimum');
    }
    if (report.flashPointC < 55) {
      flags.push('Flash point below 55 °C safety spec');
    }
    if (report.waterPpm > 200) {
      flags.push('Water content exceeds 200 ppm');
    }
  }

  if (report.clarity === 'Sediment') {
    flags.push('Visible sediment reported by lab');
  } else if (report.clarity === 'Hazy') {
    flags.push('Hazy appearance flagged by lab');
  }

  const hasCritical =
    report.clarity === 'Sediment' ||
    (report.fuelGrade === 'Diesel' && report.flashPointC < 55) ||
    flags.length >= 2;

  const status: FuelQualityComputed['status'] =
    flags.length === 0 ? 'Pass' : hasCritical ? 'Fail' : 'Review';

  return { ...report, flags, status };
}

// 9. Business Reports
export type ReportPeriod = 'daily' | 'weekly' | 'monthly';

export interface BusinessReportSnapshot {
  period: ReportPeriod;
  label: string;
  salesPkr: number;
  expensesPkr: number;
  profitPkr: number;
  fuelSoldLiters: number;
  stockBalanceLiters: number;
  shiftCount: number;
  breakdown: { label: string; salesPkr: number; expensesPkr: number; profitPkr: number }[];
}

// 10. Fire & Safety
export interface SafetyChecklistItem {
  id: string;
  category: 'Fire Readiness' | 'Spill Control' | 'Electrical' | 'Forecourt Signage';
  item: string;
  checked: boolean;
  lastCheckedBy: string;
}

export interface FireExtinguisherRecord {
  id: string;
  unitCode: string;
  location: string;
  type: 'CO₂' | 'Dry Powder (ABC)' | 'Foam';
  lastCheckedDate: string;
  expiryDate: string;
}

export interface FireExtinguisherComputed extends FireExtinguisherRecord {
  daysToExpiry: number;
  status: 'Valid' | 'Expiring Soon' | 'Expired';
}

export function computeExtinguisherStatus(
  unit: FireExtinguisherRecord,
  todayIso: string,
): FireExtinguisherComputed {
  const expMs = Date.parse(unit.expiryDate + 'T00:00:00Z');
  const todayMs = Date.parse(todayIso + 'T00:00:00Z');
  const daysToExpiry =
    Number.isNaN(expMs) || Number.isNaN(todayMs)
      ? 0
      : Math.round((expMs - todayMs) / (1000 * 60 * 60 * 24));

  let status: FireExtinguisherComputed['status'] = 'Valid';
  if (daysToExpiry < 0) {
    status = 'Expired';
  } else if (daysToExpiry <= 30) {
    status = 'Expiring Soon';
  }
  return { ...unit, daysToExpiry, status };
}

export function escapeCsvCell(value: string | number): string {
  const text = String(value);
  // Neutralize CSV formula injection characters when opened in spreadsheet tools
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildCsvDocument(
  headers: readonly string[],
  rows: readonly (readonly (string | number)[])[],
): string {
  return [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\n');
}

export function formatCurrencyPkr(value: number): string {
  const sign = value < 0 ? '−' : '';
  return `${sign}Rs. ${Math.abs(Math.round(value)).toLocaleString('en-US')}`;
}
