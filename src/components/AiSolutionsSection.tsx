import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Clock,
  FileBarChart2,
  Flame,
  FlaskConical,
  PackageCheck,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import { AI_MODULES, type AiModuleId } from '../utils/aiSolutionsLogic';

const MODULE_ICONS: Record<AiModuleId, typeof AlertTriangle> = {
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

interface AiSolutionsSectionProps {
  onOpenOverview: () => void;
  onOpenModule: (id: AiModuleId) => void;
}

export function AiSolutionsSection({
  onOpenOverview,
  onOpenModule,
}: AiSolutionsSectionProps) {
  return (
    <section
      id="ai-solutions"
      aria-labelledby="ai-solutions-heading"
      className="scroll-mt-[72px] border-t border-slate-200 bg-[#F8FAFC] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[650px]">
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#047857]">
              AI Solutions · 10 Modules
            </p>
            <h2
              id="ai-solutions-heading"
              className="mt-2 font-display text-[clamp(1.85rem,3vw,2.5rem)] font-bold leading-[1.14] tracking-[-0.028em] text-[#0B1F3A] [text-wrap:balance]"
            >
              Complete Petrol Pump Operations Suite
            </h2>
            <p className="mt-3 text-[16px] leading-[1.6] text-slate-600 sm:text-[17px]">
              Access all 10 dedicated management modules for Owner and Manager workflows — click any module below to open its interactive workspace.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenOverview}
            className="inline-flex min-h-[46px] w-fit cursor-pointer items-center justify-center gap-2 rounded-md bg-[#0B1F3A] px-6 py-2.5 text-[14.5px] font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#132d54] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
          >
            <span>Open AI Solutions Suite</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Clean architectural 2 x 5 grid on desktop — zero orphan cards */}
        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {AI_MODULES.map((mod) => {
            const Icon = MODULE_ICONS[mod.id];
            return (
              <a
                key={mod.id}
                href={`#/ai-solutions/${mod.id}`}
                onClick={(event) => {
                  event.preventDefault();
                  onOpenModule(mod.id);
                }}
                className="group flex h-full flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 text-left transition-colors duration-150 hover:border-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Icon
                      className="h-5 w-5 shrink-0 text-[#0B1F3A] transition-colors duration-150 group-hover:text-[#047857]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span className="text-[12px] font-semibold text-slate-400 tabular-nums">
                      {mod.number}
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-[15.5px] font-bold leading-snug tracking-[-0.012em] text-[#0B1F3A]">
                    {mod.title}
                  </h3>

                  <p className="mt-2 text-[13.5px] leading-[1.55] text-slate-600">
                    {mod.summary}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                  <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#047857]">
                    <span>Open</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                  {mod.usesGemini && (
                    <span className="text-[11.5px] font-medium text-slate-500">
                      Gemini AI
                    </span>
                  )}
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
