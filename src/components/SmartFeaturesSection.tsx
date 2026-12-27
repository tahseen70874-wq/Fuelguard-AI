import {
  FileBarChart2,
  Layers,
  MessageSquareText,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  SMART_FEATURES,
  SMART_FEATURES_COPY,
  SmartFeatureId,
} from '../utils/heroLogic';

const FEATURE_ICONS: Record<SmartFeatureId, typeof ShieldAlert> = {
  'loss-detection': ShieldAlert,
  'stock-management': Layers,
  'sales-forecasting': TrendingUp,
  'shift-management': Users,
  'business-reports': FileBarChart2,
  'customer-assistant': MessageSquareText,
};

export function SmartFeaturesSection() {
  return (
    <section
      id="our-smart-features"
      aria-labelledby="smart-features-heading"
      className="scroll-mt-[72px] border-t border-slate-200 bg-white py-20 sm:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="max-w-[580px]">
          <h2
            id="smart-features-heading"
            className="font-display text-[clamp(1.85rem,3vw,2.5rem)] font-bold leading-[1.14] tracking-[-0.028em] text-[#0B1F3A] [text-wrap:balance]"
          >
            {SMART_FEATURES_COPY.heading}
          </h2>
          <p className="mt-3 text-[16px] leading-[1.6] text-slate-600 sm:text-[17px]">
            {SMART_FEATURES_COPY.subtitle}
          </p>
        </div>

        {/* Architectural 1px hairline grid for a clean, executive enterprise feel */}
        <div className="mt-12 overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
          <div className="grid grid-cols-1 gap-px sm:grid-cols-2 lg:grid-cols-3">
            {SMART_FEATURES.map((feature) => {
              const Icon = FEATURE_ICONS[feature.id];
              return (
                <article
                  key={feature.id}
                  className="group relative flex flex-col bg-white p-7 transition-colors duration-200 hover:bg-[#F8FAFC] sm:p-8"
                >
                  <div className="flex items-center justify-between gap-4">
                    <Icon
                      className="h-5 w-5 text-[#0B1F3A] transition-colors duration-200 group-hover:text-[#047857]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span
                      aria-hidden="true"
                      className="font-sans text-[12px] font-medium tracking-[0.04em] text-slate-400 tabular-nums"
                    >
                      {feature.index}
                    </span>
                  </div>

                  <h3 className="mt-6 font-display text-[18px] font-semibold leading-snug tracking-[-0.015em] text-[#0B1F3A]">
                    {feature.title}
                  </h3>

                  <p className="mt-2 text-[15px] leading-[1.6] text-slate-600">
                    {feature.description}
                  </p>

                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-[#047857] transition-transform duration-200 ease-out group-hover:scale-x-100"
                  />
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
