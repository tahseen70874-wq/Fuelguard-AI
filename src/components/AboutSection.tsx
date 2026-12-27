import { useState } from 'react';
import {
  Cpu,
  Fuel,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import {
  ABOUT_COPY,
  ABOUT_HIGHLIGHTS,
  AboutHighlightId,
} from '../utils/heroLogic';

const ABOUT_IMAGE_SRC = '/src/assets/images/about_clean_real_office_1797835512756.jpg';

const ABOUT_ICONS: Record<AboutHighlightId, typeof Cpu> = {
  technology: Cpu,
  control: SlidersHorizontal,
  growth: TrendingUp,
};

export function AboutSection() {
  const [imageError, setImageError] = useState(false);

  return (
    <section
      id="about-fuelguard"
      aria-labelledby="about-heading"
      className="scroll-mt-[72px] border-t border-slate-200 bg-[#F8FAFC] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
          {/* Left column: Clean architectural view from station office */}
          <div className="lg:col-span-6">
            <figure className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_12px_32px_-20px_rgba(11,31,58,0.2)]">
              {!imageError ? (
                <div className="aspect-[4/3] w-full">
                  <img
                    src={ABOUT_IMAGE_SRC}
                    alt="Tidy petrol station manager office desk with an open laptop, navy ring binder, printed papers, and a white ceramic mug overlooking a real navy-and-white forecourt canopy and parked car through the window."
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="h-full w-full object-cover object-center"
                  />
                </div>
              ) : (
                <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 bg-white px-6 text-center">
                  <Fuel className="h-9 w-9 text-[#047857]" strokeWidth={1.75} aria-hidden="true" />
                  <p className="font-display text-lg font-semibold text-[#0B1F3A]">
                    Modern Station Operations
                  </p>
                  <p className="max-w-sm text-sm text-slate-600">
                    Unified fuel inventory, sales, and shift oversight for petrol pump owners.
                  </p>
                </div>
              )}
            </figure>
          </div>

          {/* Right column: Mission & story */}
          <div className="lg:col-span-6">
            <p className="font-display text-[13px] font-semibold tracking-[0.02em] text-[#047857]">
              {ABOUT_COPY.eyebrow}
            </p>

            <h2
              id="about-heading"
              className="mt-2.5 font-display text-[clamp(1.85rem,3vw,2.5rem)] font-bold leading-[1.14] tracking-[-0.028em] text-[#0B1F3A] [text-wrap:balance]"
            >
              {ABOUT_COPY.heading}
            </h2>

            <p className="mt-5 max-w-[54ch] text-[16px] leading-[1.7] text-slate-600 sm:text-[17px]">
              {ABOUT_COPY.body}
            </p>
          </div>
        </div>

        {/* Bottom editorial strip: Three highlight pillars separated by clean hairlines */}
        <div className="mt-14 border-t border-slate-200 pt-10 lg:mt-16">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-slate-200">
            {ABOUT_HIGHLIGHTS.map((item, idx) => {
              const Icon = ABOUT_ICONS[item.id];
              return (
                <article
                  key={item.id}
                  className={`group flex flex-col ${
                    idx === 0
                      ? 'sm:pr-8'
                      : idx === 1
                        ? 'sm:px-8'
                        : 'sm:pl-8'
                  }`}
                >
                  <Icon
                    className="h-5 w-5 text-[#0B1F3A] transition-colors duration-200 group-hover:text-[#047857]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <h3 className="mt-4 font-display text-[17px] font-semibold leading-snug tracking-[-0.01em] text-[#0B1F3A]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
