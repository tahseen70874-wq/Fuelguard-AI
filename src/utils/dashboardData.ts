export type FuelGrade = 'Petrol' | 'Diesel';
export type FuelFilter = 'All' | FuelGrade;

export interface DashboardKpi {
  id: 'stock' | 'sales' | 'transactions' | 'profit';
  label: string;
  value: string;
  note: string;
}

export interface WeeklySalesPoint {
  day: string;
  amount: number;
  liters: number;
}

export interface TankInventoryItem {
  id: 'petrol' | 'diesel';
  grade: FuelGrade;
  tankLabel: string;
  currentLiters: number;
  capacityLiters: number;
  statusLabel: 'Normal' | 'Monitor';
}

export interface TransactionRow {
  id: string;
  time: string;
  nozzle: string;
  fuel: FuelGrade;
  liters: number;
  amountPkr: number;
  payment: 'Cash' | 'Card' | 'Fleet';
}

export const DASHBOARD_COPY = {
  heading: 'Your Petrol Pump, Under Smart AI Control',
  subtitle:
    'A unified operational view of fuel reserves, daily sales, loss alerts, and recent forecourt transactions.',
  disclaimer: 'All figures, charts, alerts, and transactions shown below are sample demo data.',
  ctaLabel: 'Explore Dashboard',
} as const;

export const DASHBOARD_KPIS: readonly DashboardKpi[] = [
  {
    id: 'stock',
    label: 'Total Fuel Stock',
    value: '12,500 Liters',
    note: 'Petrol & Diesel combined',
  },
  {
    id: 'sales',
    label: "Today's Sales",
    value: 'Rs. 250,000',
    note: 'Sample daily gross total',
  },
  {
    id: 'transactions',
    label: 'Total Transactions',
    value: '185',
    note: 'Across 4 active dispensers',
  },
  {
    id: 'profit',
    label: 'Estimated Profit',
    value: 'Rs. 35,000',
    note: 'Estimated daily net margin',
  },
];

export const WEEKLY_SALES_DATA: readonly WeeklySalesPoint[] = [
  { day: 'Mon', amount: 198000, liters: 720 },
  { day: 'Tue', amount: 214000, liters: 778 },
  { day: 'Wed', amount: 206000, liters: 749 },
  { day: 'Thu', amount: 232000, liters: 844 },
  { day: 'Fri', amount: 268000, liters: 975 },
  { day: 'Sat', amount: 281000, liters: 1022 },
  { day: 'Sun', amount: 250000, liters: 909 },
];

export const FUEL_INVENTORY: readonly TankInventoryItem[] = [
  {
    id: 'petrol',
    grade: 'Petrol',
    tankLabel: 'Tank 01 · Underground',
    currentLiters: 7200,
    capacityLiters: 10000,
    statusLabel: 'Normal',
  },
  {
    id: 'diesel',
    grade: 'Diesel',
    tankLabel: 'Tank 02 · Underground',
    currentLiters: 5300,
    capacityLiters: 8000,
    statusLabel: 'Monitor',
  },
];

export const RECENT_TRANSACTIONS: readonly TransactionRow[] = [
  {
    id: 'TX-4812',
    time: '14:42',
    nozzle: 'Pump 02',
    fuel: 'Petrol',
    liters: 38.5,
    amountPkr: 10588,
    payment: 'Card',
  },
  {
    id: 'TX-4811',
    time: '14:35',
    nozzle: 'Pump 04',
    fuel: 'Diesel',
    liters: 62.0,
    amountPkr: 17360,
    payment: 'Fleet',
  },
  {
    id: 'TX-4810',
    time: '14:21',
    nozzle: 'Pump 01',
    fuel: 'Petrol',
    liters: 18.0,
    amountPkr: 4950,
    payment: 'Cash',
  },
  {
    id: 'TX-4809',
    time: '14:08',
    nozzle: 'Pump 03',
    fuel: 'Diesel',
    liters: 45.0,
    amountPkr: 12600,
    payment: 'Cash',
  },
  {
    id: 'TX-4808',
    time: '13:54',
    nozzle: 'Pump 02',
    fuel: 'Petrol',
    liters: 25.5,
    amountPkr: 7013,
    payment: 'Card',
  },
];

export function formatPkr(amount: number): string {
  return `Rs. ${amount.toLocaleString('en-US')}`;
}

export function getTankFillPercent(item: TankInventoryItem): number {
  if (item.capacityLiters <= 0) {
    return 0;
  }
  return Math.min(100, Math.max(0, Math.round((item.currentLiters / item.capacityLiters) * 100)));
}

export function getTotalStockLiters(tanks: readonly TankInventoryItem[]): number {
  return tanks.reduce((sum, tank) => sum + tank.currentLiters, 0);
}

export function filterTransactions(
  rows: readonly TransactionRow[],
  filter: FuelFilter,
): TransactionRow[] {
  if (filter === 'All') {
    return [...rows];
  }
  return rows.filter((row) => row.fuel === filter);
}

export function getWeeklyMaxAmount(points: readonly WeeklySalesPoint[]): number {
  if (points.length === 0) {
    return 0;
  }
  return Math.max(...points.map((point) => point.amount));
}
