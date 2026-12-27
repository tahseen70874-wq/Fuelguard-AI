import { useState } from 'react';
import {
  Activity,
  BarChart3,
  Fuel,
  Layers,
  X,
} from 'lucide-react';
import {
  FEATURE_HIGHLIGHTS,
  FeatureHighlightId,
  HERO_COPY,
  getFeatureById,
} from '../utils/heroLogic';

const HERO_IMAGE_SRC = '/src/assets/images/fuelguard_station_daylight_1797833834156.jpg';

const HIGHLIGHT_ICONS: Record<FeatureHighlightId, typeof Activity> = {
  monitoring: Activity,
  reports: BarChart3,
  stock: Layers,
};

interface HeroSectionProps {
  selectedFeature: FeatureHighlightId | null;
  highlightPulseKey: number;
  onSelectFeature: (id: FeatureHighlightId | null) => void;
  onGetStarted: () => void;
  onExploreFeatures: () => void;
}

export function HeroSection({
  selectedFeature,
  highlightPulseKey,
  onSelectFeature,
  onGetStarted,
  onExploreFeatures,
}: HeroSectionProps) {
  const [imageError, setImageError] = useState(false);
  const activeDetail = getFeatureById(selectedFeature);

  return (
    <main
      id="home"
      className="flex min-h-[calc(100vh-73px)] flex-col bg-white"
    >
      {/* Primary corporate hero split */}
      <section
        aria-labelledby="hero-heading"
        className="flex flex-1 items-center"
      >
        <div className="mx-auto grid w-full max-w-[1280px] items-center gap-10 px-5 py-10 sm:px-8 sm:py-12 lg:grid-cols-12 lg:gap-14 lg:px-10 lg:py-12">
          {/* Left column: Value proposition & CTAs */}
          <div className="lg:col-span-5">
            <h1
              id="hero-heading"
              className="font-display text-[clamp(2.35rem,3.95vw,3.65rem)] font-bold leading-[1.07] tracking-[-0.03em] text-[#0B1F3A] [text-wrap:balance]"
            >
              {HERO_COPY.heading}
            </h1>

            <p className="mt-5 max-w-[44ch] text-[16px] leading-[1.65] text-slate-600 sm:text-[17px]">
              {HERO_COPY.subtitle}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-md bg-[#047857] px-6 py-2.5 text-[15px] font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#065f46] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
              >
                {HERO_COPY.primaryCta}
              </button>

              <button
                type="button"
                onClick={onExploreFeatures}
                className="inline-flex min-h-[46px] cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white px-6 py-2.5 text-[15px] font-semibold text-[#0B1F3A] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
              >
                {HERO_COPY.secondaryCta}
              </button>
            </div>
          </div>

          {/* Right column: Clean daytime architectural petrol station photo */}
          <div className="lg:col-span-7">
            <figure className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100 shadow-[0_14px_34px_-22px_rgba(11,31,58,0.2)]">
              {!imageError ? (
                <div className="aspect-[4/3] w-full">
                  <img
                    src={HERO_IMAGE_SRC}
                    alt="Modern petrol station in clear daylight with a crisp white canopy, deep navy fascia, matte emerald accent stripe, four modern fuel dispensers, and a silver sedan refueling."
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="h-full w-full object-cover object-center"
                  />
                </div>
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 bg-slate-50 px-6 text-center">
                  <Fuel className="h-9 w-9 text-[#047857]" strokeWidth={1.75} aria-hidden="true" />
                  <p className="font-display text-lg font-semibold text-[#0B1F3A]">
                    FuelGuard AI Smart Station
                  </p>
                  <p className="max-w-sm text-sm text-slate-600">
                    Modern petrol pump monitoring across dispensers, canopies, and underground storage tanks.
                  </p>
                </div>
              )}
            </figure>
          </div>
        </div>
      </section>

      {/* Bottom full-width editorial highlight strip unified with Features & About */}
      <section
        id="features"
        aria-label="Key platform highlights"
        className="border-t border-slate-200 bg-[#F8FAFC]"
      >
        <div className="mx-auto max-w-[1280px] px-5 py-5 sm:px-8 sm:py-6 lg:px-10">
          <div
            key={highlightPulseKey}
            className="grid grid-cols-1 divide-y divide-slate-200 sm:-mx-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0"
          >
            {FEATURE_HIGHLIGHTS.map((item) => {
              const Icon = HIGHLIGHT_ICONS[item.id];
              const isSelected = selectedFeature === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    onSelectFeature(isSelected ? null : item.id)
                  }
                  aria-expanded={isSelected}
                  className={`group relative flex min-h-[52px] cursor-pointer items-start gap-3.5 py-3.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#047857] sm:px-5 sm:py-2 ${
                    isSelected
                      ? 'bg-white'
                      : 'hover:bg-slate-100/70'
                  }`}
                >
                  <Icon
                    className={`mt-0.5 h-[19px] w-[19px] shrink-0 transition-colors duration-150 ${
                      isSelected
                        ? 'text-[#047857]'
                        : 'text-[#0B1F3A] group-hover:text-[#047857]'
                    }`}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />

                  <span className="min-w-0">
                    <span className="block font-display text-[15px] font-semibold leading-snug text-[#0B1F3A]">
                      {item.title}
                    </span>
                    <span className="mt-1 block text-[13.5px] leading-snug text-slate-600">
                      {item.shortDesc}
                    </span>
                  </span>

                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#047857] transition-opacity duration-150 ${
                      isSelected ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {activeDetail && (
            <div
              role="region"
              aria-label={`${activeDetail.title} details`}
              className="mt-4 flex items-start justify-between gap-4 rounded-md border border-slate-200 bg-white px-5 py-4"
            >
              <div className="min-w-0">
                <h2 className="font-display text-[15px] font-semibold text-[#0B1F3A]">
                  {activeDetail.title}
                </h2>
                <p className="mt-1 max-w-[76ch] text-[14px] leading-relaxed text-slate-600">
                  {activeDetail.detailDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectFeature(null)}
                aria-label="Close feature details"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-[#0B1F3A] focus-visible:outline-2 focus-visible:outline-[#047857]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
