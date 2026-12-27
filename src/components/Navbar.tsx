import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { FuelGuardLogo } from './FuelGuardLogo';
import { AI_MODULES, type AiModuleId } from '../utils/aiSolutionsLogic';
import { AuthMode, NAV_LINKS, NavLinkId } from '../utils/heroLogic';

interface NavbarProps {
  activeNav: NavLinkId;
  onSelectNav: (id: NavLinkId) => void;
  onOpenModule: (target: AiModuleId | 'overview') => void;
  onOpenAuth: (mode: AuthMode) => void;
}

export function Navbar({
  activeNav,
  onSelectNav,
  onOpenModule,
  onOpenAuth,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [solutionsMenuOpen, setSolutionsMenuOpen] = useState(false);
  const [mobileSolutionsOpen, setMobileSolutionsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen && !solutionsMenuOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        setSolutionsMenuOpen(false);
      }
    };
    const onMouseDown = (event: MouseEvent) => {
      if (
        solutionsMenuOpen &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setSolutionsMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [mobileMenuOpen, solutionsMenuOpen]);

  const handleNavClick = (id: NavLinkId) => {
    setSolutionsMenuOpen(false);
    setMobileMenuOpen(false);
    onSelectNav(id);
  };

  const handleModuleClick = (target: AiModuleId | 'overview') => {
    setSolutionsMenuOpen(false);
    setMobileMenuOpen(false);
    onOpenModule(target);
  };

  const handleAuthClick = (mode: AuthMode) => {
    setSolutionsMenuOpen(false);
    setMobileMenuOpen(false);
    onOpenAuth(mode);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between gap-8 px-5 sm:px-8 lg:px-10">
        <a
          href="#home"
          onClick={(event) => {
            event.preventDefault();
            handleNavClick('home');
          }}
          aria-label="FuelGuard AI Home"
          className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#047857]"
        >
          <FuelGuardLogo />
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 lg:flex"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeNav === link.id;
            if (link.id === 'ai-solutions') {
              return (
                <div key={link.id} ref={dropdownRef} className="relative">
                  <button
                    type="button"
                    aria-expanded={solutionsMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => setSolutionsMenuOpen((open) => !open)}
                    className={`relative inline-flex cursor-pointer items-center gap-1 py-2 text-[14.5px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#047857] ${
                      isActive || solutionsMenuOpen
                        ? 'text-[#0B1F3A]'
                        : 'text-slate-600 hover:text-[#0B1F3A]'
                    }`}
                  >
                    <span>{link.label}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 transition-transform duration-150 ${
                        solutionsMenuOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#047857] transition-opacity duration-150 ${
                        isActive || solutionsMenuOpen ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  </button>

                  {solutionsMenuOpen && (
                    <div
                      role="menu"
                      aria-label="AI Solutions modules"
                      className="absolute left-1/2 top-full z-50 mt-2 w-[540px] -translate-x-1/2 rounded-lg border border-slate-200 bg-white p-3 shadow-xl"
                    >
                      <div className="mb-2 flex items-center justify-between border-b border-slate-100 px-2.5 pb-2">
                        <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                          10 Operational Modules
                        </span>
                        <a
                          role="menuitem"
                          href="#/ai-solutions"
                          onClick={(event) => {
                            event.preventDefault();
                            handleModuleClick('overview');
                          }}
                          className="text-[12.5px] font-semibold text-[#047857] hover:underline"
                        >
                          Open Suite Overview
                        </a>
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        {AI_MODULES.map((mod) => (
                          <a
                            key={mod.id}
                            role="menuitem"
                            href={`#/ai-solutions/${mod.id}`}
                            onClick={(event) => {
                              event.preventDefault();
                              handleModuleClick(mod.id);
                            }}
                            className="flex items-start gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors duration-150 hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-[#047857]"
                          >
                            <span className="mt-0.5 text-[11.5px] font-semibold text-slate-400 tabular-nums">
                              {mod.number}
                            </span>
                            <span className="text-[13px] font-medium leading-snug text-[#0B1F3A]">
                              {mod.title}
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            return (
              <a
                key={link.id}
                href={link.href}
                onClick={(event) => {
                  event.preventDefault();
                  handleNavClick(link.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 text-[14.5px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#047857] ${
                  isActive
                    ? 'text-[#0B1F3A]'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#047857] transition-opacity duration-150 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 shrink-0 lg:flex">
          <button
            type="button"
            onClick={() => handleAuthClick('login')}
            className="min-h-[38px] cursor-pointer rounded-md px-4 py-2 text-[14px] font-medium text-[#0B1F3A] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => handleAuthClick('signup')}
            className="min-h-[38px] cursor-pointer rounded-md bg-[#0B1F3A] px-4 py-2 text-[14px] font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#132d54] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
          >
            Sign Up
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation-drawer"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-[#0B1F3A] transition-colors duration-150 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] lg:hidden"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          className="max-h-[calc(100vh-72px)] overflow-y-auto border-t border-slate-200 bg-white px-5 pb-6 pt-2 shadow-lg lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col">
            {NAV_LINKS.map((link) => {
              const isActive = activeNav === link.id;
              if (link.id === 'ai-solutions') {
                return (
                  <div key={link.id} className="border-b border-slate-100">
                    <button
                      type="button"
                      aria-expanded={mobileSolutionsOpen}
                      onClick={() => setMobileSolutionsOpen((open) => !open)}
                      className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between text-[15px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#047857] ${
                        isActive || mobileSolutionsOpen
                          ? 'text-[#047857]'
                          : 'text-slate-700 hover:text-[#0B1F3A]'
                      }`}
                    >
                      <span>{link.label}</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-150 ${
                          mobileSolutionsOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {mobileSolutionsOpen && (
                      <div className="mb-3 space-y-0.5 pl-3">
                        <a
                          href="#/ai-solutions"
                          onClick={(event) => {
                            event.preventDefault();
                            handleModuleClick('overview');
                          }}
                          className="flex min-h-[38px] items-center text-[13.5px] font-semibold text-[#047857]"
                        >
                          Open Suite Overview
                        </a>
                        {AI_MODULES.map((mod) => (
                          <a
                            key={mod.id}
                            href={`#/ai-solutions/${mod.id}`}
                            onClick={(event) => {
                              event.preventDefault();
                              handleModuleClick(mod.id);
                            }}
                            className="flex min-h-[38px] items-center gap-2 text-[13.5px] text-slate-600 hover:text-[#0B1F3A]"
                          >
                            <span className="text-[11.5px] font-semibold text-slate-400 tabular-nums">
                              {mod.number}
                            </span>
                            <span>{mod.title}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              }
              return (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={(event) => {
                    event.preventDefault();
                    handleNavClick(link.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center border-b border-slate-100 text-[15px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#047857] ${
                    isActive
                      ? 'text-[#047857]'
                      : 'text-slate-700 hover:text-[#0B1F3A]'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleAuthClick('login')}
              className="min-h-[44px] cursor-pointer rounded-md border border-slate-300 bg-white px-4 py-2.5 text-[14.5px] font-medium text-[#0B1F3A] transition-colors duration-150 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => handleAuthClick('signup')}
              className="min-h-[44px] cursor-pointer rounded-md bg-[#0B1F3A] px-4 py-2.5 text-[14.5px] font-semibold text-white transition-colors duration-150 hover:bg-[#132d54] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
            >
              Sign Up
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
