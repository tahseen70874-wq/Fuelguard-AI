import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  CheckCircle2,
  Droplets,
  Fuel,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import {
  DASHBOARD_COPY,
  DASHBOARD_KPIS,
  DashboardKpi,
  FUEL_INVENTORY,
  FuelFilter,
  RECENT_TRANSACTIONS,
  WEEKLY_SALES_DATA,
  filterTransactions,
  formatPkr,
  getTankFillPercent,
  getWeeklyMaxAmount,
} from '../utils/dashboardData';

const KPI_ICONS: Record<DashboardKpi['id'], typeof Fuel> = {
  stock: Fuel,
  sales: Banknote,
  transactions: Receipt,
  profit: TrendingUp,
};

const FILTER_OPTIONS: readonly FuelFilter[] = ['All', 'Petrol', 'Diesel'];

interface DashboardPreviewSectionProps {
  onExploreDashboard: () => void;
}

export function DashboardPreviewSection({
  onExploreDashboard,
}: DashboardPreviewSectionProps) {
  const [selectedDay, setSelectedDay] = useState<string>('Sun');
  const [fuelFilter, setFuelFilter] = useState<FuelFilter>('All');
  const [alertReviewed, setAlertReviewed] = useState(false);

  const weeklyMax = getWeeklyMaxAmount(WEEKLY_SALES_DATA);
  const chartScaleMax = Math.ceil(weeklyMax / 50000) * 50000 || 300000;
  const activePoint =
    WEEKLY_SALES_DATA.find((point) => point.day === selectedDay) ??
    WEEKLY_SALES_DATA[WEEKLY_SALES_DATA.length - 1];
  const visibleTransactions = filterTransactions(RECENT_TRANSACTIONS, fuelFilter);

  const yTicks = [0, 100000, 200000, 300000];

  return (
    <section
      id="dashboard-preview"
      aria-labelledby="dashboard-preview-heading"
      className="scroll-mt-[72px] border-t border-slate-200 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        {/* Section header */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[640px]">
            <h2
              id="dashboard-preview-heading"
              className="font-display text-[clamp(1.85rem,3vw,2.5rem)] font-bold leading-[1.14] tracking-[-0.028em] text-[#0B1F3A] [text-wrap:balance]"
            >
              {DASHBOARD_COPY.heading}
            </h2>
            <p className="mt-3 text-[16px] leading-[1.6] text-slate-600 sm:text-[17px]">
              {DASHBOARD_COPY.subtitle}
            </p>
            <p className="mt-2.5 text-[13.5px] font-medium text-slate-500">
              {DASHBOARD_COPY.disclaimer}
            </p>
          </div>

          <button
            type="button"
            onClick={onExploreDashboard}
            className="inline-flex min-h-[46px] w-fit cursor-pointer items-center justify-center gap-2 rounded-md bg-[#047857] px-6 py-2.5 text-[15px] font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#065f46] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
          >
            <span>{DASHBOARD_COPY.ctaLabel}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Realistic enterprise dashboard frame */}
        <div className="mt-10 overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC] shadow-[0_18px_46px_-26px_rgba(11,31,58,0.22)]">
          {/* Dark navy dashboard top chrome bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0B1F3A] px-5 py-3.5 sm:px-6">
            <div className="flex items-center gap-3 text-[13.5px] font-medium text-white">
              <span className="font-display font-semibold tracking-[-0.01em]">
                FuelGuard AI Console
              </span>
              <span className="text-slate-400" aria-hidden="true">
                /
              </span>
              <span className="text-slate-200">Station Overview</span>
            </div>
            <p className="text-[12.5px] font-medium text-slate-300">
              Sample Demo Data · Illustrative Figures
            </p>
          </div>

          <div className="p-5 sm:p-6">
            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {DASHBOARD_KPIS.map((kpi) => {
                const Icon = KPI_ICONS[kpi.id];
                const isProfit = kpi.id === 'profit';
                return (
                  <article
                    key={kpi.id}
                    className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[13px] font-medium text-slate-600">
                        {kpi.label}
                      </span>
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 ${
                          isProfit ? 'text-[#047857]' : 'text-[#0B1F3A]'
                        }`}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </div>
                    <p
                      className={`mt-3 font-display text-[24px] font-bold leading-tight tracking-[-0.02em] tabular-nums ${
                        isProfit ? 'text-[#047857]' : 'text-[#0B1F3A]'
                      }`}
                    >
                      {kpi.value}
                    </p>
                    <p className="mt-1.5 text-[12.5px] text-slate-500">
                      {kpi.note}
                    </p>
                  </article>
                );
              })}
            </div>

            {/* Middle Row: Weekly Sales Chart + Inventory & Loss Alert */}
            <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Weekly Fuel Sales Chart */}
              <div className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-[16px] font-semibold text-[#0B1F3A]">
                      Weekly Fuel Sales
                    </h3>
                    <p className="mt-0.5 text-[13px] text-slate-500">
                      Click or hover a day to inspect sample volume and revenue
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="font-display text-[18px] font-bold text-[#0B1F3A] tabular-nums">
                      {formatPkr(activePoint.amount)}
                    </p>
                    <p className="text-[12.5px] text-slate-500 tabular-nums">
                      {activePoint.day} · {activePoint.liters.toLocaleString('en-US')} Liters
                    </p>
                  </div>
                </div>

                {/* Accessible SVG bar chart with horizontal gridlines */}
                <div className="mt-6">
                  <div className="relative flex h-[220px] items-end gap-2 sm:gap-4">
                    {/* Y-axis reference labels */}
                    <div
                      aria-hidden="true"
                      className="hidden h-full flex-col justify-between pb-7 pr-2 text-right text-[11.5px] text-slate-400 tabular-nums sm:flex"
                    >
                      {[...yTicks].reverse().map((tick) => (
                        <span key={tick}>{tick === 0 ? '0' : `${tick / 1000}k`}</span>
                      ))}
                    </div>

                    {/* Bars area */}
                    <div className="relative flex h-full flex-1 flex-col">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 bottom-7 flex flex-col justify-between"
                      >
                        {yTicks.map((tick) => (
                          <span
                            key={tick}
                            className="block w-full border-t border-slate-100"
                          />
                        ))}
                      </div>

                      <div className="relative z-10 flex flex-1 items-end justify-between gap-2 pb-1 sm:gap-3">
                        {WEEKLY_SALES_DATA.map((point) => {
                          const heightPct = Math.max(
                            8,
                            Math.round((point.amount / chartScaleMax) * 100),
                          );
                          const isActive = point.day === activePoint.day;
                          return (
                            <button
                              key={point.day}
                              type="button"
                              onClick={() => setSelectedDay(point.day)}
                              onMouseEnter={() => setSelectedDay(point.day)}
                              aria-label={`${point.day}: ${formatPkr(point.amount)}, ${point.liters} liters`}
                              aria-pressed={isActive}
                              className="group flex h-full flex-1 cursor-pointer flex-col items-center justify-end focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
                            >
                              <span
                                className={`block w-full max-w-[44px] rounded-t-sm transition-colors duration-150 ${
                                  isActive
                                    ? 'bg-[#047857]'
                                    : 'bg-[#0B1F3A]/85 group-hover:bg-[#0B1F3A]'
                                }`}
                                style={{ height: `${heightPct}%` }}
                              />
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex justify-between gap-2 pt-2 sm:gap-3">
                        {WEEKLY_SALES_DATA.map((point) => {
                          const isActive = point.day === activePoint.day;
                          return (
                            <span
                              key={point.day}
                              className={`flex-1 text-center text-[12px] tabular-nums ${
                                isActive
                                  ? 'font-semibold text-[#0B1F3A]'
                                  : 'font-medium text-slate-500'
                              }`}
                            >
                              {point.day}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Fuel Inventory + AI Loss Alert */}
              <div className="flex flex-col gap-5 lg:col-span-5">
                {/* Fuel Inventory Overview */}
                <div className="flex flex-1 flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-[16px] font-semibold text-[#0B1F3A]">
                      Fuel Inventory Overview
                    </h3>
                    <Droplets
                      className="h-[18px] w-[18px] text-[#0B1F3A]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </div>

                  <div className="mt-5 space-y-5">
                    {FUEL_INVENTORY.map((tank) => {
                      const pct = getTankFillPercent(tank);
                      const isMonitor = tank.statusLabel === 'Monitor';
                      return (
                        <div key={tank.id}>
                          <div className="flex items-baseline justify-between gap-3">
                            <div>
                              <span className="font-display text-[14.5px] font-semibold text-[#0B1F3A]">
                                {tank.grade}
                              </span>
                              <span className="ml-2 text-[12.5px] text-slate-500">
                                {tank.tankLabel}
                              </span>
                            </div>
                            <span
                              className={`text-[12.5px] font-medium ${
                                isMonitor ? 'text-amber-700' : 'text-[#047857]'
                              }`}
                            >
                              {tank.statusLabel}
                            </span>
                          </div>

                          <div
                            role="progressbar"
                            aria-label={`${tank.grade} tank level`}
                            aria-valuenow={pct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                          >
                            <div
                              className={`h-full rounded-full transition-colors duration-200 ${
                                isMonitor ? 'bg-[#0B1F3A]' : 'bg-[#047857]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>

                          <div className="mt-1.5 flex items-center justify-between text-[12.5px] text-slate-600 tabular-nums">
                            <span>
                              {tank.currentLiters.toLocaleString('en-US')} L remaining
                            </span>
                            <span className="text-slate-500">
                              {pct}% of {tank.capacityLiters.toLocaleString('en-US')} L
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* AI Fuel Loss Alert Card */}
                <div
                  className={`rounded-lg border p-5 ${
                    alertReviewed
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-amber-200 bg-amber-50/60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {alertReviewed ? (
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-[#047857]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertTriangle
                        className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-[15px] font-semibold text-[#0B1F3A]">
                          AI Fuel Loss Alert
                        </h3>
                        <span
                          className={`text-[12px] font-semibold ${
                            alertReviewed ? 'text-[#047857]' : 'text-amber-800'
                          }`}
                        >
                          {alertReviewed ? 'Reviewed (Demo)' : 'Check Suggested'}
                        </span>
                      </div>

                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-700 tabular-nums">
                        {alertReviewed
                          ? 'Sample discrepancy on Tank 02 (Diesel, −18.4 L) marked as reviewed in this preview.'
                          : 'Sample check: Tank 02 (Diesel) shows a −18.4 L variance between dip reading and pump meter totals.'}
                      </p>

                      <button
                        type="button"
                        onClick={() => setAlertReviewed((prev) => !prev)}
                        className="mt-3 cursor-pointer text-[13px] font-semibold text-[#0B1F3A] underline decoration-slate-400 underline-offset-4 transition-colors duration-150 hover:text-[#047857] hover:decoration-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
                      >
                        {alertReviewed ? 'Reopen sample alert' : 'Mark as reviewed'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Row: Recent Transactions Table */}
            <div className="mt-5 rounded-lg border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6">
                <div>
                  <h3 className="font-display text-[16px] font-semibold text-[#0B1F3A]">
                    Recent Transactions
                  </h3>
                  <p className="mt-0.5 text-[12.5px] text-slate-500">
                    Sample forecourt dispensing receipts
                  </p>
                </div>

                <div
                  role="group"
                  aria-label="Filter transactions by fuel grade"
                  className="inline-flex items-center gap-1 rounded-md bg-slate-100 p-1"
                >
                  {FILTER_OPTIONS.map((option) => {
                    const active = fuelFilter === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setFuelFilter(option)}
                        aria-pressed={active}
                        className={`min-h-[32px] cursor-pointer rounded px-3 py-1 text-[12.5px] font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#047857] ${
                          active
                            ? 'bg-white text-[#0B1F3A] shadow-sm'
                            : 'text-slate-600 hover:text-[#0B1F3A]'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-[13.5px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F8FAFC] text-[12px] font-semibold text-slate-500">
                      <th scope="col" className="px-5 py-3 sm:px-6">
                        Receipt ID
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Time
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Dispenser
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Fuel
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        Volume
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Payment
                      </th>
                      <th scope="col" className="px-5 py-3 text-right sm:px-6">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleTransactions.map((row) => (
                      <tr
                        key={row.id}
                        className="transition-colors duration-100 hover:bg-[#F8FAFC]"
                      >
                        <td className="px-5 py-3 font-medium text-[#0B1F3A] tabular-nums sm:px-6">
                          {row.id}
                        </td>
                        <td className="px-4 py-3 text-slate-600 tabular-nums">
                          {row.time}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {row.nozzle}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {row.fuel}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-700 tabular-nums">
                          {row.liters.toFixed(1)} L
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {row.payment}
                        </td>
                        <td className="px-5 py-3 text-right font-semibold text-[#0B1F3A] tabular-nums sm:px-6">
                          {formatPkr(row.amountPkr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
