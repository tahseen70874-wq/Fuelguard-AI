import { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AboutSection } from './components/AboutSection';
import { AiSolutionsSection } from './components/AiSolutionsSection';
import { AuthPage } from './components/AuthPage';
import { ContactSection } from './components/ContactSection';
import { DashboardPreviewSection } from './components/DashboardPreviewSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { SmartFeaturesSection } from './components/SmartFeaturesSection';
import { AiSolutionsApp } from './components/solutions/AiSolutionsApp';
import {
  getModuleMetaById,
  type AiModuleId,
} from './utils/aiSolutionsLogic';
import {
  AppRoute,
  parseRouteFromHash,
  parseSolutionsSlugFromHash,
  routeToHash,
} from './utils/authLogic';
import {
  AuthMode,
  FeatureHighlightId,
  NavLinkId,
  getNavNotice,
} from './utils/heroLogic';

function readModuleFromHash(hash: string): AiModuleId | 'overview' {
  const slug = parseSolutionsSlugFromHash(hash);
  const meta = getModuleMetaById(slug);
  return meta ? meta.id : 'overview';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseRouteFromHash(window.location.hash),
  );
  const [solutionsModule, setSolutionsModule] = useState<AiModuleId | 'overview'>(() =>
    readModuleFromHash(window.location.hash),
  );
  const [activeNav, setActiveNav] = useState<NavLinkId>('home');
  const [selectedFeature, setSelectedFeature] = useState<FeatureHighlightId | null>(null);
  const [highlightPulseKey] = useState(0);
  const [navNotice, setNavNotice] = useState<string | null>(null);

  useEffect(() => {
    const handleHashChange = () => {
      const next = parseRouteFromHash(window.location.hash);
      setRoute(next);
      if (next === 'ai-solutions') {
        setSolutionsModule(readModuleFromHash(window.location.hash));
        window.scrollTo({ top: 0, behavior: 'auto' });
      } else if (next === 'login' || next === 'signup') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = useCallback((next: AppRoute, subPath?: string) => {
    setRoute(next);
    setNavNotice(null);
    if (next === 'ai-solutions') {
      const meta = subPath ? getModuleMetaById(subPath) : null;
      setSolutionsModule(meta ? meta.id : 'overview');
    }
    const nextHash = routeToHash(next, subPath);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenAuth = useCallback(
    (mode: AuthMode) => {
      navigateTo(mode);
    },
    [navigateTo],
  );

  const handleOpenSolutions = useCallback(
    (target: AiModuleId | 'overview' = 'overview') => {
      setActiveNav('ai-solutions');
      navigateTo('ai-solutions', target);
    },
    [navigateTo],
  );

  const handleBackHome = useCallback(() => {
    setActiveNav('home');
    navigateTo('home');
  }, [navigateTo]);

  const handleExploreFeatures = useCallback(() => {
    setActiveNav('features');
    setNavNotice(null);
    document.getElementById('our-smart-features')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, []);

  const handleSelectNav = useCallback(
    (id: NavLinkId) => {
      if (id === 'ai-solutions') {
        handleOpenSolutions('overview');
        return;
      }
      setActiveNav(id);
      if (id === 'home') {
        setNavNotice(null);
        setSelectedFeature(null);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (id === 'features') {
        handleExploreFeatures();
        return;
      }
      if (id === 'about') {
        setNavNotice(null);
        document.getElementById('about-fuelguard')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
        return;
      }
      if (id === 'contact') {
        setNavNotice(null);
        document.getElementById('contact-us')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
        return;
      }
      setNavNotice(getNavNotice(id));
    },
    [handleExploreFeatures, handleOpenSolutions],
  );

  if (route === 'login' || route === 'signup') {
    return (
      <AuthPage
        mode={route}
        onModeChange={(nextMode) => navigateTo(nextMode)}
        onBackHome={handleBackHome}
      />
    );
  }

  if (route === 'ai-solutions') {
    return (
      <AiSolutionsApp
        activeModule={solutionsModule}
        onSelectModule={handleOpenSolutions}
        onBackHome={handleBackHome}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#0B1F3A]">
      <Navbar
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        onOpenModule={handleOpenSolutions}
        onOpenAuth={handleOpenAuth}
      />

      {navNotice && (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-emerald-200 bg-emerald-50"
        >
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-5 py-2.5 sm:px-8 lg:px-10">
            <p className="text-[13.5px] font-medium text-[#0B1F3A]">{navNotice}</p>
            <button
              type="button"
              onClick={() => {
                setNavNotice(null);
                setActiveNav('home');
              }}
              aria-label="Dismiss notice"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-600 transition-colors duration-150 hover:bg-emerald-100 hover:text-[#0B1F3A] focus-visible:outline-2 focus-visible:outline-[#047857]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <HeroSection
        selectedFeature={selectedFeature}
        highlightPulseKey={highlightPulseKey}
        onSelectFeature={setSelectedFeature}
        onGetStarted={() => handleOpenAuth('signup')}
        onExploreFeatures={handleExploreFeatures}
      />

      <SmartFeaturesSection />

      <AiSolutionsSection
        onOpenOverview={() => handleOpenSolutions('overview')}
        onOpenModule={(id) => handleOpenSolutions(id)}
      />

      <AboutSection />

      <DashboardPreviewSection
        onExploreDashboard={() => handleOpenSolutions('overview')}
      />

      <ContactSection />

      <Footer onSelectNav={handleSelectNav} />
    </div>
  );
}


