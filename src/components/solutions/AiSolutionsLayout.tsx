import { useEffect, useState, type ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Banknote,
  BarChart3,
  Clock,
  FileBarChart2,
  Flame,
  FlaskConical,
  LayoutGrid,
  Menu,
  PackageCheck,
  TrendingUp,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { FuelGuardLogo } from '../FuelGuardLogo';
import {
  AI_MODULES,
  AI_MODULE_CATEGORIES,
  getModuleMetaById,
  type AiModuleId,
} from '../../utils/aiSolutionsLogic';
import { isSupabaseConfigured } from '../../lib/supabaseClient';
import {
  checkSupabaseConnection,
  type SupabaseConnectionState,
} from '../../lib/recordsStore';

export const MODULE_ICONS: Record<AiModuleId, typeof Activity> = {
  'fuel-loss-detection': AlertTriangle,
  'smart-fuel-inventory': PackageCheck,
  'ai-sales-forecasting': TrendingUp,
  'employee-shifts': Users,
  'cash-management': Banknote,
  'ai-queue-prediction': Clock,
  'predictive-maintenance': Wrench,
  'fuel-quality': FlaskConical,
  'ai-business-reports': FileBarChart2,
  'fire-safety': Flame,
};

interface AiSolutionsLayoutProps {
  activeModule: AiModuleId | 'overview';
  dashboardRole: 'owner' | 'manager';
  geminiConfigured: boolean;
  onDashboardRoleChange: (role: 'owner' | 'manager') => void;
  onSelectModule: (target: AiModuleId | 'overview') => void;
  onBackHome: () => void;
  children: ReactNode;
}

export function AiSolutionsLayout({
  activeModule,
  dashboardRole,
  geminiConfigured,
  onDashboardRoleChange,
  onSelectModule,
  onBackHome,
  children,
}: AiSolutionsLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dbStatus, setDbStatus] = useState<{
    state: SupabaseConnectionState | 'checking';
    label: string;
  }>(() =>
    isSupabaseConfigured
      ? { state: 'checking', label: 'Checking Supabase...' }
      : { state: 'unconfigured', label: 'Demo Session Only' },
  );
  const currentMeta = activeModule === 'overview' ? null : getModuleMetaById(activeModule);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    checkSupabaseConnection().then((res) => {
      if (!active) return;
      setDbStatus({ state: res.state, label: res.detail });
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sidebarOpen]);

  const selectAndClose = (target: AiModuleId | 'overview') => {
    onSelectModule(target);
    setSidebarOpen(false);
  };

  const renderSidebarNav = () => (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200 px-4 py-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
          Dashboard View (Preview)
        </p>
        <div
          role="group"
          aria-label="Switch dashboard role preview"
          className="mt-2 grid grid-cols-2 rounded-md border border-slate-200 bg-[#F8FAFC] p-0.5"
        >
          <button
            type="button"
            onClick={() => onDashboardRoleChange('owner')}
            aria-pressed={dashboardRole === 'owner'}
            className={`cursor-pointer rounded-[4px] py-1.5 text-[12.5px] font-semibold transition-colors ${
              dashboardRole === 'owner'
                ? 'bg-[#0B1F3A] text-white'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            Owner
          </button>
          <button
            type="button"
            onClick={() => onDashboardRoleChange('manager')}
            aria-pressed={dashboardRole === 'manager'}
            className={`cursor-pointer rounded-[4px] py-1.5 text-[12.5px] font-semibold transition-colors ${
              dashboardRole === 'manager'
                ? 'bg-[#0B1F3A] text-white'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            Manager
          </button>
        </div>
      </div>

      <nav aria-label="AI Solutions modules" className="flex-1 overflow-y-auto px-3 py-4">
        <button
          type="button"
          onClick={() => selectAndClose('overview')}
          className={`flex w-full cursor-pointer items-center gap-2.5 rounded-md border-l-2 px-3 py-2 text-left text-[13.5px] font-semibold transition-colors ${
            activeModule === 'overview'
              ? 'border-l-[#047857] bg-emerald-50/70 text-[#0B1F3A]'
              : 'border-l-transparent text-slate-700 hover:bg-slate-100 hover:text-[#0B1F3A]'
          }`}
        >
          <LayoutGrid className="h-4 w-4 shrink-0 text-[#0B1F3A]" aria-hidden="true" />
          <span>AI Solutions Overview</span>
        </button>

        {AI_MODULE_CATEGORIES.map((category) => {
          const items = AI_MODULES.filter((m) => m.category === category);
          return (
            <div key={category} className="mt-5">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                {category}
              </p>
              <ul className="mt-1.5 space-y-0.5">
                {items.map((mod) => {
                  const Icon = MODULE_ICONS[mod.id];
                  const isActive = activeModule === mod.id;
                  return (
                    <li key={mod.id}>
                      <button
                        type="button"
                        onClick={() => selectAndClose(mod.id)}
                        className={`flex w-full cursor-pointer items-center gap-2.5 rounded-md border-l-2 px-3 py-2 text-left text-[13px] transition-colors ${
                          isActive
                            ? 'border-l-[#047857] bg-emerald-50/70 font-semibold text-[#0B1F3A]'
                            : 'border-l-transparent font-medium text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A]'
                        }`}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-[#047857]' : 'text-slate-500'
                          }`}
                          strokeWidth={1.85}
                          aria-hidden="true"
                        />
                        <span className="truncate">{mod.shortTitle}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0B1F3A]">
      {/* Sticky corporate workspace header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="flex h-[68px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open modules menu"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-slate-200 text-[#0B1F3A] hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-[#047857]"
            >
              <FuelGuardLogo />
            </button>
            <span className="hidden h-5 w-px bg-slate-200 sm:block" aria-hidden="true" />
            <div className="hidden min-w-0 items-center gap-2 text-[13.5px] sm:flex">
              <button
                type="button"
                onClick={() => onSelectModule('overview')}
                className="cursor-pointer font-medium text-slate-500 hover:text-[#0B1F3A]"
              >
                AI Solutions
              </button>
              {currentMeta && (
                <>
                  <span className="text-slate-400" aria-hidden="true">/</span>
                  <span className="truncate font-semibold text-[#0B1F3A]">
                    {currentMeta.title}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-medium text-[#0B1F3A] transition-colors hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <span className="hidden sm:inline">Back to Website</span>
              <span className="sm:hidden">Home</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-69px)]">
        {/* Desktop left rail */}
        <aside className="hidden w-[264px] shrink-0 border-r border-slate-200 bg-white lg:block">
          <div className="sticky top-[69px] h-[calc(100vh-69px)]">
            {renderSidebarNav()}
          </div>
        </aside>

        {/* Mobile slide-over drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-[#0B1F3A]/45"
              aria-hidden="true"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="relative z-10 flex w-[280px] max-w-[85vw] flex-col bg-white shadow-xl">
              <div className="flex h-[68px] items-center justify-between border-b border-slate-200 px-4">
                <span className="font-display text-[15px] font-bold text-[#0B1F3A]">
                  AI Solutions Menu
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close modules menu"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-slate-600 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              {renderSidebarNav()}
            </div>
          </div>
        )}

        {/* Main module workspace */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <div className="mx-auto max-w-[1120px]">
            {/* Honest Data & Service Status Strip */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-4 py-2.5 text-[12.5px]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#0B1F3A]">
                  <BarChart3 className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                  {dashboardRole === 'owner' ? 'Owner Dashboard' : 'Manager Dashboard'} · Sample Demo Data
                </span>
                <span>
                  Database:{' '}
                  <strong
                    className={
                      dbStatus.state === 'connected'
                        ? 'text-[#047857]'
                        : dbStatus.state === 'checking'
                          ? 'text-slate-600'
                          : 'text-amber-800'
                    }
                  >
                    {dbStatus.label}
                  </strong>
                </span>
                <span>
                  Gemini AI:{' '}
                  <strong className={geminiConfigured ? 'text-[#047857]' : 'text-amber-800'}>
                    {geminiConfigured ? 'Configured' : 'Key Not Set'}
                  </strong>
                </span>
              </div>
              <span className="text-[11.5px] text-slate-500">
                All displayed initial figures are illustrative demo records.
              </span>
            </div>

            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
