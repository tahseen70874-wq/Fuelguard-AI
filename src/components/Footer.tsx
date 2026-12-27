import { useState } from 'react';
import {
  FOOTER_QUICK_LINKS,
  FOOTER_SERVICES,
  NavLinkId,
} from '../utils/heroLogic';

interface FooterProps {
  onSelectNav: (id: NavLinkId) => void;
}

const SOCIAL_ITEMS = [
  {
    id: 'linkedin',
    label: 'LinkedIn',
    icon: (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect x="2" y="9" width="4" height="12" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    ),
  },
  {
    id: 'twitter',
    label: 'X (Twitter)',
    icon: (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 4l11.733 16h4.267l-11.733-16z" />
        <path d="M4 20l6.768-6.768m2.46-2.46L20 4" />
      </svg>
    ),
  },
  {
    id: 'facebook',
    label: 'Facebook',
    icon: (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
      </svg>
    ),
  },
  {
    id: 'instagram',
    label: 'Instagram',
    icon: (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    ),
  },
] as const;

export function Footer({ onSelectNav }: FooterProps) {
  const [socialNotice, setSocialNotice] = useState<string | null>(null);

  const handleServiceScroll = (targetId: string) => {
    document.getElementById(targetId)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <footer className="bg-[#0B1F3A] text-slate-300">
      <div className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand column */}
          <div className="lg:col-span-5">
            <a
              href="#home"
              onClick={(event) => {
                event.preventDefault();
                onSelectNav('home');
              }}
              aria-label="FuelGuard AI Home"
              className="inline-flex items-center gap-2.5 whitespace-nowrap rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400"
            >
              <svg
                width="30"
                height="30"
                viewBox="0 0 32 32"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect
                  x="0.75"
                  y="0.75"
                  width="30.5"
                  height="30.5"
                  rx="5.5"
                  fill="#132D54"
                  stroke="#FFFFFF"
                  strokeOpacity="0.18"
                  strokeWidth="1.5"
                />
                <path
                  d="M16 6.25L23.5 9.45V15.35C23.5 20.1 20.32 24.18 16 25.55C11.68 24.18 8.5 20.1 8.5 15.35V9.45L16 6.25Z"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M16 11.4C16 11.4 12.8 15 12.8 17.3C12.8 19.07 14.23 20.5 16 20.5C17.77 20.5 19.2 19.07 19.2 17.3C19.2 15 16 11.4 16 11.4Z"
                  fill="#10B981"
                />
              </svg>
              <span className="font-display text-[18px] font-bold tracking-[-0.02em] text-white">
                FuelGuard <span className="font-semibold text-emerald-400">AI</span>
              </span>
            </a>

            <p className="mt-4 max-w-[38ch] text-[14.5px] leading-relaxed text-slate-300">
              Smart petrol pump management for fuel inventory, sales monitoring, loss detection, and business reporting.
            </p>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-[14px] font-semibold text-white">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-[14px]">
              {FOOTER_QUICK_LINKS.map((link) => (
                <li key={link.id}>
                  <a
                    href={link.href}
                    onClick={(event) => {
                      event.preventDefault();
                      onSelectNav(link.id);
                    }}
                    className="text-slate-300 transition-colors duration-150 hover:text-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Our Services */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-[14px] font-semibold text-white">
              Our Services
            </h3>
            <ul className="mt-4 space-y-2.5 text-[14px]">
              {FOOTER_SERVICES.map((service) => (
                <li key={service.label}>
                  <button
                    type="button"
                    onClick={() => handleServiceScroll(service.targetId)}
                    className="cursor-pointer text-left text-slate-300 transition-colors duration-150 hover:text-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                  >
                    {service.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Social Media */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-[14px] font-semibold text-white">
              Follow Us
            </h3>
            <div className="mt-4 flex items-center gap-2.5">
              {SOCIAL_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`FuelGuard AI on ${item.label}`}
                  onClick={() =>
                    setSocialNotice(
                      `${item.label} profile link is a placeholder in this preview.`,
                    )
                  }
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-white/15 text-slate-200 transition-colors duration-150 hover:border-emerald-400 hover:text-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                >
                  {item.icon}
                </button>
              ))}
            </div>
            {socialNotice && (
              <p role="status" className="mt-3 text-[12.5px] leading-snug text-emerald-300">
                {socialNotice}
              </p>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/12 pt-7 text-[13.5px] text-slate-400 sm:flex-row sm:items-center">
          <p>© 2026 FuelGuard AI. All Rights Reserved.</p>
          <p>Sample data & placeholder details used in this preview.</p>
        </div>
      </div>
    </footer>
  );
}
