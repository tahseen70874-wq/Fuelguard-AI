import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { FuelGuardLogo } from './FuelGuardLogo';
import {
  AuthPageMode,
  LoginFormValues,
  SELECTABLE_ROLES,
  SelectableRoleId,
  SignupFormValues,
  SignupRegistrationPayload,
  buildSignupRegistrationPayload,
  evaluatePasswordStrength,
  getRoleOptionById,
  isPrivilegedRole,
  validateLoginForm,
  validateResetEmail,
  validateSignupForm,
} from '../utils/authLogic';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabaseClient';

const AUTH_IMAGE_SRC = '/src/assets/images/fuelguard_station_daylight_1797833834156.jpg';
const REMEMBERED_EMAIL_KEY = 'fuelguard_remembered_email';

interface AuthPageProps {
  mode: 'login' | 'signup';
  onModeChange: (mode: 'login' | 'signup') => void;
  onBackHome: () => void;
}

interface AuthOutcome {
  kind: 'demo-login' | 'demo-signup' | 'demo-reset' | 'live-login' | 'live-signup' | 'live-reset';
  email: string;
  payload?: SignupRegistrationPayload;
  message: string;
}

export function AuthPage({ mode, onModeChange, onBackHome }: AuthPageProps) {
  const [viewMode, setViewMode] = useState<AuthPageMode>(mode);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<AuthOutcome | null>(null);
  const [imageError, setImageError] = useState(false);

  // Password visibility toggles
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Login state
  const [loginValues, setLoginValues] = useState<LoginFormValues>(() => {
    let savedEmail = '';
    try {
      savedEmail = window.localStorage.getItem(REMEMBERED_EMAIL_KEY) ?? '';
    } catch {
      savedEmail = '';
    }
    return {
      email: savedEmail,
      password: '',
      rememberMe: savedEmail.length > 0,
    };
  });
  const [loginErrors, setLoginErrors] = useState<Partial<Record<keyof LoginFormValues, string>>>({});

  // Sign up state
  const [signupValues, setSignupValues] = useState<SignupFormValues>({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: '',
  });
  const [signupErrors, setSignupErrors] = useState<Partial<Record<keyof SignupFormValues, string>>>({});

  // Forgot password state
  const [resetEmail, setResetEmail] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);

  useEffect(() => {
    setViewMode(mode);
    setServerError(null);
    setOutcome(null);
    setLoginErrors({});
    setSignupErrors({});
    setResetError(null);
  }, [mode]);

  const switchMode = (next: AuthPageMode) => {
    setViewMode(next);
    setServerError(null);
    setOutcome(null);
    setLoginErrors({});
    setSignupErrors({});
    setResetError(null);
    setShowLoginPassword(false);
    setShowSignupPassword(false);
    setShowConfirmPassword(false);
    if (next === 'login' || next === 'signup') {
      onModeChange(next);
    }
  };

  const persistRememberedEmail = (email: string, remember: boolean) => {
    try {
      if (remember) {
        window.localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim().toLowerCase());
      } else {
        window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }
    } catch {
      // Storage access may be blocked in restricted browser contexts.
    }
  };

  const handleLoginSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);
    const validation = validateLoginForm(loginValues);
    setLoginErrors(validation.errors);
    if (!validation.valid) {
      return;
    }

    const email = loginValues.email.trim().toLowerCase();
    const password = loginValues.password;
    persistRememberedEmail(email, loginValues.rememberMe);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoginValues((prev) => ({ ...prev, password: '' }));
      setOutcome({
        kind: 'demo-login',
        email,
        message:
          'Demo mode is active because Supabase is not connected. No real sign-in occurred, and your password was not stored or transmitted.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoginValues((prev) => ({ ...prev, password: '' }));
      if (error) {
        setServerError(error.message || 'Unable to sign in with those credentials.');
        return;
      }
      setOutcome({
        kind: 'live-login',
        email,
        message: 'You are signed in with Supabase Authentication.',
      });
    } catch {
      setLoginValues((prev) => ({ ...prev, password: '' }));
      setServerError('A network error occurred while signing in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignupSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);
    const validation = validateSignupForm(signupValues);
    setSignupErrors(validation.errors);
    if (!validation.valid) {
      return;
    }

    const payload = buildSignupRegistrationPayload({
      fullName: signupValues.fullName,
      email: signupValues.email,
      phone: signupValues.phone,
      role: signupValues.role,
    });
    if (!payload) {
      setSignupErrors({ role: 'Select your account role.' });
      return;
    }

    const password = signupValues.password;
    const supabase = getSupabaseClient();

    if (!supabase) {
      setSignupValues((prev) => ({ ...prev, password: '', confirmPassword: '' }));
      setOutcome({
        kind: 'demo-signup',
        email: payload.email,
        payload,
        message:
          'Demo mode is active because Supabase is not connected. No real account was created, and your password was not saved anywhere.',
      });
      return;
    }

    setSubmitting(true);
    try {
      // Security: never send privileged role as an active claim from client input.
      // Store as `requested_role` with `effective_role: 'customer'` until Super Admin approves.
      const { error } = await supabase.auth.signUp({
        email: payload.email,
        password,
        options: {
          data: {
            full_name: payload.fullName,
            phone: payload.phone,
            requested_role: payload.requestedRole,
            effective_role: payload.effectiveRole,
            approval_status: payload.approvalStatus,
          },
        },
      });
      setSignupValues((prev) => ({ ...prev, password: '', confirmPassword: '' }));
      if (error) {
        setServerError(error.message || 'Unable to create your account.');
        return;
      }
      setOutcome({
        kind: 'live-signup',
        email: payload.email,
        payload,
        message:
          payload.approvalStatus === 'pending_approval'
            ? 'Your account request has been submitted. Please verify your email and wait for Super Admin approval before elevated role access is enabled.'
            : 'Your account has been created. Please check your email to confirm your address.',
      });
    } catch {
      setSignupValues((prev) => ({ ...prev, password: '', confirmPassword: '' }));
      setServerError('A network error occurred while creating your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);
    const check = validateResetEmail(resetEmail);
    if (!check.valid) {
      setResetError(check.error ?? 'Enter a valid email address.');
      return;
    }
    setResetError(null);
    const email = resetEmail.trim().toLowerCase();

    const supabase = getSupabaseClient();
    if (!supabase) {
      setOutcome({
        kind: 'demo-reset',
        email,
        message:
          'Demo mode is active because Supabase is not connected. No password reset email was sent.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) {
        setServerError(error.message || 'Unable to send password reset instructions.');
        return;
      }
      setOutcome({
        kind: 'live-reset',
        email,
        message:
          'If an account exists for that address, password reset instructions have been sent.',
      });
    } catch {
      setServerError('A network error occurred while requesting a password reset.');
    } finally {
      setSubmitting(false);
    }
  };

  const passwordStrength = evaluatePasswordStrength(signupValues.password);
  const selectedRoleOption = getRoleOptionById(signupValues.role);
  const selectedRoleNeedsApproval =
    signupValues.role !== '' && isPrivilegedRole(signupValues.role as SelectableRoleId);

  const strengthColor =
    passwordStrength.score >= 4
      ? 'bg-[#047857]'
      : passwordStrength.score === 3
        ? 'bg-emerald-500'
        : passwordStrength.score === 2
          ? 'bg-amber-500'
          : 'bg-red-500';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0B1F3A]">
      {/* Minimal top header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="FuelGuard AI Home"
            className="cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#047857]"
          >
            <FuelGuardLogo />
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-1.5 text-[14px] font-medium text-[#0B1F3A] transition-colors duration-150 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
          >
            <ArrowLeft className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
        </div>
      </header>

      <main className="grid min-h-[calc(100vh-73px)] lg:grid-cols-12">
        {/* Left desktop architectural brand panel */}
        <aside className="relative hidden bg-[#0B1F3A] text-white lg:col-span-5 lg:block">
          <div className="sticky top-0 flex h-[calc(100vh-73px)] min-h-[600px] flex-col justify-between overflow-hidden p-10 xl:p-12">
          {!imageError && (
            <img
              src={AUTH_IMAGE_SRC}
              alt=""
              aria-hidden="true"
              onError={() => setImageError(true)}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-22"
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B1F3A]/92 via-[#0B1F3A]/88 to-[#0B1F3A]/96"
          />

          <div className="relative z-10">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
              FuelGuard AI Portal
            </p>
            <h1 className="mt-4 font-display text-[32px] font-bold leading-[1.14] tracking-[-0.025em] text-white xl:text-[36px]">
              One workspace for every station, tank, and shift.
            </h1>
            <p className="mt-4 max-w-[38ch] text-[15px] leading-[1.65] text-slate-300">
              Manage daily stock reconciliation, sales records, and team access from a single secure platform.
            </p>
          </div>

          <div className="relative z-10 mt-10 border-t border-white/15 pt-8">
            <ul className="space-y-5">
              <li className="flex items-start gap-3.5">
                <UserCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" strokeWidth={1.75} aria-hidden="true" />
                <div>
                  <p className="text-[14.5px] font-semibold text-white">Role-Based Access Control</p>
                  <p className="mt-0.5 text-[13.5px] leading-relaxed text-slate-300">
                    Owner, Manager, and Employee accounts require Super Admin approval.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" strokeWidth={1.75} aria-hidden="true" />
                <div>
                  <p className="text-[14.5px] font-semibold text-white">Protected Credentials</p>
                  <p className="mt-0.5 text-[13.5px] leading-relaxed text-slate-300">
                    Passwords are never stored in plain text or saved inside browser storage.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3.5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" strokeWidth={1.75} aria-hidden="true" />
                <div>
                  <p className="text-[14.5px] font-semibold text-white">Supabase Auth Ready</p>
                  <p className="mt-0.5 text-[13.5px] leading-relaxed text-slate-300">
                    Connects directly to Supabase Authentication when configured, with clear demo mode otherwise.
                  </p>
                </div>
              </li>
            </ul>

            <p className="mt-10 text-[12.5px] text-slate-400">
              © 2026 FuelGuard AI. All Rights Reserved.
            </p>
          </div>
          </div>
        </aside>

        {/* Right authentication form surface */}
        <section className="flex items-center justify-center px-5 py-10 sm:px-8 lg:col-span-7 lg:px-12 lg:py-12">
          <div className="w-full max-w-[520px]">
            {/* Honest Auth Connection Status Banner */}
            {!isSupabaseConfigured ? (
              <div
                role="status"
                className="mb-6 flex items-start gap-3 rounded-md border border-amber-300 bg-amber-50/90 px-4 py-3 text-[#0B1F3A]"
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" strokeWidth={2} aria-hidden="true" />
                <div className="min-w-0 text-[13px] leading-relaxed">
                  <p className="font-semibold text-amber-900">
                    Demo Mode — Supabase Not Connected
                  </p>
                  <p className="mt-0.5 text-amber-900/90">
                    Live authentication is inactive until Supabase environment settings are configured. Forms validate locally and never save or store passwords.
                  </p>
                </div>
              </div>
            ) : (
              <div
                role="status"
                className="mb-6 flex items-center gap-2.5 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] text-[#0B1F3A]"
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#047857]" strokeWidth={2} aria-hidden="true" />
                <span>Connected to Supabase Authentication.</span>
              </div>
            )}

            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-[0_14px_34px_-24px_rgba(11,31,58,0.18)] sm:p-8">
              {/* Mode Switch Tabs for Login / Sign Up */}
              {viewMode !== 'forgot-password' && (
                <div
                  role="tablist"
                  aria-label="Authentication view"
                  className="mb-6 grid grid-cols-2 rounded-md border border-slate-200 bg-[#F8FAFC] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'login'}
                    onClick={() => switchMode('login')}
                    className={`min-h-[38px] cursor-pointer rounded-[5px] text-[14px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#047857] ${
                      viewMode === 'login'
                        ? 'bg-white text-[#0B1F3A] shadow-xs'
                        : 'text-slate-600 hover:text-[#0B1F3A]'
                    }`}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'signup'}
                    onClick={() => switchMode('signup')}
                    className={`min-h-[38px] cursor-pointer rounded-[5px] text-[14px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#047857] ${
                      viewMode === 'signup'
                        ? 'bg-white text-[#0B1F3A] shadow-xs'
                        : 'text-slate-600 hover:text-[#0B1F3A]'
                    }`}
                  >
                    Sign Up
                  </button>
                </div>
              )}

              {/* Server Error Banner */}
              {serverError && (
                <div
                  role="alert"
                  className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-[13.5px] font-medium text-red-800"
                >
                  {serverError}
                </div>
              )}

              {/* Outcome Screen */}
              {outcome ? (
                <div className="py-2">
                  <div className="flex items-start gap-3">
                    {outcome.kind.startsWith('demo-') ? (
                      <Info className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" strokeWidth={1.9} aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#047857]" strokeWidth={1.9} aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <h2 className="font-display text-[21px] font-bold tracking-[-0.02em] text-[#0B1F3A]">
                        {outcome.kind === 'demo-login' && 'Demo Mode — Login Validated'}
                        {outcome.kind === 'demo-signup' && 'Demo Mode — Request Previewed'}
                        {outcome.kind === 'demo-reset' && 'Demo Mode — Reset Previewed'}
                        {outcome.kind === 'live-login' && 'Signed In'}
                        {outcome.kind === 'live-signup' && 'Account Request Submitted'}
                        {outcome.kind === 'live-reset' && 'Check Your Email'}
                      </h2>
                      <p className="mt-2 text-[14px] leading-relaxed text-slate-600">
                        {outcome.message}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-5 divide-y divide-slate-200 rounded-md border border-slate-200 bg-[#F8FAFC] px-4 py-1 text-[13.5px]">
                    <div className="flex items-center justify-between gap-4 py-2.5">
                      <dt className="text-slate-500">Email</dt>
                      <dd className="truncate font-medium text-[#0B1F3A]">{outcome.email}</dd>
                    </div>
                    {outcome.payload && (
                      <>
                        <div className="flex items-center justify-between gap-4 py-2.5">
                          <dt className="text-slate-500">Full Name</dt>
                          <dd className="truncate font-medium text-[#0B1F3A]">{outcome.payload.fullName}</dd>
                        </div>
                        <div className="flex items-center justify-between gap-4 py-2.5">
                          <dt className="text-slate-500">Requested Role</dt>
                          <dd className="font-medium text-[#0B1F3A]">
                            {getRoleOptionById(outcome.payload.requestedRole)?.label}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-4 py-2.5">
                          <dt className="text-slate-500">Access Status</dt>
                          <dd
                            className={`font-semibold ${
                              outcome.payload.approvalStatus === 'pending_approval'
                                ? 'text-amber-800'
                                : 'text-[#047857]'
                            }`}
                          >
                            {outcome.payload.approvalStatus === 'pending_approval'
                              ? 'Pending Super Admin Approval'
                              : 'Standard Customer Access'}
                          </dd>
                        </div>
                      </>
                    )}
                  </dl>

                  <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                    <button
                      type="button"
                      onClick={onBackHome}
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center rounded-md bg-[#0B1F3A] px-5 py-2.5 text-[14px] font-semibold text-white transition-colors duration-150 hover:bg-[#132d54] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
                    >
                      Return to Homepage
                    </button>
                    <button
                      type="button"
                      onClick={() => setOutcome(null)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white px-5 py-2.5 text-[14px] font-semibold text-[#0B1F3A] transition-colors duration-150 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
                    >
                      Back to Form
                    </button>
                  </div>
                </div>
              ) : viewMode === 'login' ? (
                /* ---------------- LOGIN FORM ---------------- */
                <form onSubmit={handleLoginSubmit} noValidate>
                  <h2 className="font-display text-[24px] font-bold tracking-[-0.025em] text-[#0B1F3A]">
                    Sign in to FuelGuard AI
                  </h2>
                  <p className="mt-1.5 text-[14px] text-slate-600">
                    Enter your credentials to access your station portal.
                  </p>

                  <div className="mt-6 space-y-4">
                    <div>
                      <label
                        htmlFor="login-email"
                        className="mb-1.5 block text-[13.5px] font-medium text-[#0B1F3A]"
                      >
                        Email Address
                      </label>
                      <input
                        id="login-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        value={loginValues.email}
                        onChange={(e) => {
                          setLoginValues((prev) => ({ ...prev, email: e.target.value }));
                          if (loginErrors.email) setLoginErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        aria-invalid={Boolean(loginErrors.email)}
                        aria-describedby={loginErrors.email ? 'login-email-error' : undefined}
                        placeholder="you@station.com"
                        className={`block w-full rounded-md border bg-white px-3.5 py-2.5 text-[14.5px] text-[#0B1F3A] placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 ${
                          loginErrors.email
                            ? 'border-red-600 focus:outline-red-600'
                            : 'border-slate-300 focus:border-[#047857] focus:outline-[#047857]/25'
                        }`}
                      />
                      {loginErrors.email && (
                        <p id="login-email-error" className="mt-1.5 text-[12.5px] font-medium text-red-700">
                          {loginErrors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="login-password"
                        className="mb-1.5 block text-[13.5px] font-medium text-[#0B1F3A]"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="login-password"
                          name="password"
                          type={showLoginPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={loginValues.password}
                          onChange={(e) => {
                            setLoginValues((prev) => ({ ...prev, password: e.target.value }));
                            if (loginErrors.password) setLoginErrors((prev) => ({ ...prev, password: undefined }));
                          }}
                          aria-invalid={Boolean(loginErrors.password)}
                          aria-describedby={loginErrors.password ? 'login-password-error' : undefined}
                          placeholder="Enter your password"
                          className={`block w-full rounded-md border bg-white py-2.5 pl-3.5 pr-11 text-[14.5px] text-[#0B1F3A] placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 ${
                            loginErrors.password
                              ? 'border-red-600 focus:outline-red-600'
                              : 'border-slate-300 focus:border-[#047857] focus:outline-[#047857]/25'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPassword((prev) => !prev)}
                          aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                          aria-pressed={showLoginPassword}
                          className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center rounded-r-md text-slate-500 transition-colors hover:text-[#0B1F3A] focus-visible:outline-2 focus-visible:outline-[#047857]"
                        >
                          {showLoginPassword ? (
                            <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
                          ) : (
                            <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      {loginErrors.password && (
                        <p id="login-password-error" className="mt-1.5 text-[12.5px] font-medium text-red-700">
                          {loginErrors.password}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-[13.5px] text-slate-700 select-none">
                        <input
                          type="checkbox"
                          checked={loginValues.rememberMe}
                          onChange={(e) =>
                            setLoginValues((prev) => ({ ...prev, rememberMe: e.target.checked }))
                          }
                          className="h-4 w-4 rounded border-slate-300 text-[#047857] accent-[#047857] focus-visible:outline-2 focus-visible:outline-[#047857]"
                        />
                        <span>Remember Me</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          setResetEmail(loginValues.email);
                          switchMode('forgot-password');
                        }}
                        className="cursor-pointer text-[13.5px] font-semibold text-[#047857] transition-colors hover:text-[#065f46] hover:underline focus-visible:outline-2 focus-visible:outline-[#047857]"
                      >
                        Forgot Password?
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-6 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-md bg-[#047857] px-5 py-2.5 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#065f46] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
                  >
                    {submitting ? 'Signing In...' : 'Login'}
                  </button>

                  <p className="mt-5 text-center text-[13.5px] text-slate-600">
                    Don&apos;t have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className="cursor-pointer font-semibold text-[#0B1F3A] underline-offset-2 hover:text-[#047857] hover:underline focus-visible:outline-2 focus-visible:outline-[#047857]"
                    >
                      Create New Account
                    </button>
                  </p>
                </form>
              ) : viewMode === 'forgot-password' ? (
                /* ---------------- FORGOT PASSWORD FORM ---------------- */
                <form onSubmit={handleResetSubmit} noValidate>
                  <h2 className="font-display text-[24px] font-bold tracking-[-0.025em] text-[#0B1F3A]">
                    Reset your password
                  </h2>
                  <p className="mt-1.5 text-[14px] text-slate-600">
                    Enter your email address and we&apos;ll send password recovery instructions.
                  </p>

                  <div className="mt-6">
                    <label
                      htmlFor="reset-email"
                      className="mb-1.5 block text-[13.5px] font-medium text-[#0B1F3A]"
                    >
                      Email Address
                    </label>
                    <input
                      id="reset-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={resetEmail}
                      onChange={(e) => {
                        setResetEmail(e.target.value);
                        if (resetError) setResetError(null);
                      }}
                      aria-invalid={Boolean(resetError)}
                      aria-describedby={resetError ? 'reset-email-error' : undefined}
                      placeholder="you@station.com"
                      className={`block w-full rounded-md border bg-white px-3.5 py-2.5 text-[14.5px] text-[#0B1F3A] placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 ${
                        resetError
                          ? 'border-red-600 focus:outline-red-600'
                          : 'border-slate-300 focus:border-[#047857] focus:outline-[#047857]/25'
                      }`}
                    />
                    {resetError && (
                      <p id="reset-email-error" className="mt-1.5 text-[12.5px] font-medium text-red-700">
                        {resetError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-6 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-md bg-[#047857] px-5 py-2.5 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#065f46] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
                  >
                    {submitting ? 'Sending...' : 'Send Reset Link'}
                  </button>

                  <p className="mt-5 text-center text-[13.5px] text-slate-600">
                    Remembered your password?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="cursor-pointer font-semibold text-[#0B1F3A] underline-offset-2 hover:text-[#047857] hover:underline focus-visible:outline-2 focus-visible:outline-[#047857]"
                    >
                      Back to Login
                    </button>
                  </p>
                </form>
              ) : (
                /* ---------------- SIGN UP FORM ---------------- */
                <form onSubmit={handleSignupSubmit} noValidate>
                  <h2 className="font-display text-[24px] font-bold tracking-[-0.025em] text-[#0B1F3A]">
                    Create your account
                  </h2>
                  <p className="mt-1.5 text-[14px] text-slate-600">
                    Register below. Privileged roles need Super Admin approval.
                  </p>

                  <div className="mt-6 space-y-4">
                    <div>
                      <label
                        htmlFor="signup-name"
                        className="mb-1.5 block text-[13.5px] font-medium text-[#0B1F3A]"
                      >
                        Full Name
                      </label>
                      <input
                        id="signup-name"
                        name="fullName"
                        type="text"
                        autoComplete="name"
                        value={signupValues.fullName}
                        onChange={(e) => {
                          setSignupValues((prev) => ({ ...prev, fullName: e.target.value }));
                          if (signupErrors.fullName) setSignupErrors((prev) => ({ ...prev, fullName: undefined }));
                        }}
                        aria-invalid={Boolean(signupErrors.fullName)}
                        aria-describedby={signupErrors.fullName ? 'signup-name-error' : undefined}
                        placeholder="Ahmed Raza"
                        className={`block w-full rounded-md border bg-white px-3.5 py-2.5 text-[14.5px] text-[#0B1F3A] placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 ${
                          signupErrors.fullName
                            ? 'border-red-600 focus:outline-red-600'
                            : 'border-slate-300 focus:border-[#047857] focus:outline-[#047857]/25'
                        }`}
                      />
                      {signupErrors.fullName && (
                        <p id="signup-name-error" className="mt-1.5 text-[12.5px] font-medium text-red-700">
                          {signupErrors.fullName}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="signup-email"
                          className="mb-1.5 block text-[13.5px] font-medium text-[#0B1F3A]"
                        >
                          Email Address
                        </label>
                        <input
                          id="signup-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          value={signupValues.email}
                          onChange={(e) => {
                            setSignupValues((prev) => ({ ...prev, email: e.target.value }));
                            if (signupErrors.email) setSignupErrors((prev) => ({ ...prev, email: undefined }));
                          }}
                          aria-invalid={Boolean(signupErrors.email)}
                          aria-describedby={signupErrors.email ? 'signup-email-error' : undefined}
                          placeholder="you@station.com"
                          className={`block w-full rounded-md border bg-white px-3.5 py-2.5 text-[14.5px] text-[#0B1F3A] placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 ${
                            signupErrors.email
                              ? 'border-red-600 focus:outline-red-600'
                              : 'border-slate-300 focus:border-[#047857] focus:outline-[#047857]/25'
                          }`}
                        />
                        {signupErrors.email && (
                          <p id="signup-email-error" className="mt-1.5 text-[12.5px] font-medium text-red-700">
                            {signupErrors.email}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="signup-phone"
                          className="mb-1.5 block text-[13.5px] font-medium text-[#0B1F3A]"
                        >
                          Phone Number
                        </label>
                        <input
                          id="signup-phone"
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          value={signupValues.phone}
                          onChange={(e) => {
                            setSignupValues((prev) => ({ ...prev, phone: e.target.value }));
                            if (signupErrors.phone) setSignupErrors((prev) => ({ ...prev, phone: undefined }));
                          }}
                          aria-invalid={Boolean(signupErrors.phone)}
                          aria-describedby={signupErrors.phone ? 'signup-phone-error' : undefined}
                          placeholder="+92 300 000 0000"
                          className={`block w-full rounded-md border bg-white px-3.5 py-2.5 text-[14.5px] text-[#0B1F3A] placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 ${
                            signupErrors.phone
                              ? 'border-red-600 focus:outline-red-600'
                              : 'border-slate-300 focus:border-[#047857] focus:outline-[#047857]/25'
                          }`}
                        />
                        {signupErrors.phone && (
                          <p id="signup-phone-error" className="mt-1.5 text-[12.5px] font-medium text-red-700">
                            {signupErrors.phone}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Account Role Selection */}
                    <fieldset>
                      <legend className="mb-2 block text-[13.5px] font-medium text-[#0B1F3A]">
                        Select Account Role
                      </legend>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {SELECTABLE_ROLES.map((option) => {
                          const selected = signupValues.role === option.id;
                          return (
                            <label
                              key={option.id}
                              className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-3 transition-colors duration-150 ${
                                selected
                                  ? 'border-[#047857] bg-emerald-50/50'
                                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                              }`}
                            >
                              <input
                                type="radio"
                                name="accountRole"
                                value={option.id}
                                checked={selected}
                                onChange={() => {
                                  setSignupValues((prev) => ({ ...prev, role: option.id }));
                                  if (signupErrors.role) setSignupErrors((prev) => ({ ...prev, role: undefined }));
                                }}
                                className="mt-0.5 h-4 w-4 shrink-0 accent-[#047857]"
                              />
                              <span className="min-w-0">
                                <span className="block text-[13.5px] font-semibold leading-snug text-[#0B1F3A]">
                                  {option.label}
                                </span>
                                <span className="mt-0.5 block text-[12px] leading-snug text-slate-600">
                                  {option.requiresSuperAdminApproval
                                    ? 'Requires Super Admin approval'
                                    : 'Standard customer access'}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                      {signupErrors.role && (
                        <p className="mt-1.5 text-[12.5px] font-medium text-red-700">
                          {signupErrors.role}
                        </p>
                      )}

                      {selectedRoleNeedsApproval && selectedRoleOption && (
                        <div className="mt-3 flex items-start gap-2.5 rounded-md border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-slate-700">
                          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0B1F3A]" strokeWidth={1.9} aria-hidden="true" />
                          <span>
                            <strong className="font-semibold text-[#0B1F3A]">
                              Super Admin approval required:
                            </strong>{' '}
                            Only a Super Admin can assign or approve the{' '}
                            <span className="font-medium text-[#0B1F3A]">{selectedRoleOption.label}</span>{' '}
                            role. Your request will start as pending approval.
                          </span>
                        </div>
                      )}
                    </fieldset>

                    {/* Password & Confirm Password */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="signup-password"
                          className="mb-1.5 block text-[13.5px] font-medium text-[#0B1F3A]"
                        >
                          Password
                        </label>
                        <div className="relative">
                          <input
                            id="signup-password"
                            name="password"
                            type={showSignupPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={signupValues.password}
                            onChange={(e) => {
                              setSignupValues((prev) => ({ ...prev, password: e.target.value }));
                              if (signupErrors.password) setSignupErrors((prev) => ({ ...prev, password: undefined }));
                            }}
                            aria-invalid={Boolean(signupErrors.password)}
                            aria-describedby={signupErrors.password ? 'signup-password-error' : 'signup-password-hint'}
                            placeholder="At least 8 characters"
                            className={`block w-full rounded-md border bg-white py-2.5 pl-3.5 pr-11 text-[14.5px] text-[#0B1F3A] placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 ${
                              signupErrors.password
                                ? 'border-red-600 focus:outline-red-600'
                                : 'border-slate-300 focus:border-[#047857] focus:outline-[#047857]/25'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowSignupPassword((prev) => !prev)}
                            aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                            aria-pressed={showSignupPassword}
                            className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center rounded-r-md text-slate-500 transition-colors hover:text-[#0B1F3A] focus-visible:outline-2 focus-visible:outline-[#047857]"
                          >
                            {showSignupPassword ? (
                              <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
                            ) : (
                              <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                        {signupValues.password.length > 0 && (
                          <div className="mt-2">
                            <div className="grid grid-cols-4 gap-1" aria-hidden="true">
                              {[1, 2, 3, 4].map((step) => (
                                <span
                                  key={step}
                                  className={`h-1 rounded-full transition-colors ${
                                    passwordStrength.score >= step ? strengthColor : 'bg-slate-200'
                                  }`}
                                />
                              ))}
                            </div>
                            <p className="mt-1 text-[11.5px] text-slate-600">
                              Strength: <span className="font-semibold text-[#0B1F3A]">{passwordStrength.label}</span>
                            </p>
                          </div>
                        )}
                        {signupErrors.password ? (
                          <p id="signup-password-error" className="mt-1.5 text-[12.5px] font-medium text-red-700">
                            {signupErrors.password}
                          </p>
                        ) : (
                          <p id="signup-password-hint" className="mt-1 text-[11.5px] text-slate-500">
                            Use 8+ chars with letters &amp; numbers.
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="signup-confirm-password"
                          className="mb-1.5 block text-[13.5px] font-medium text-[#0B1F3A]"
                        >
                          Confirm Password
                        </label>
                        <div className="relative">
                          <input
                            id="signup-confirm-password"
                            name="confirmPassword"
                            type={showConfirmPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={signupValues.confirmPassword}
                            onChange={(e) => {
                              setSignupValues((prev) => ({ ...prev, confirmPassword: e.target.value }));
                              if (signupErrors.confirmPassword) {
                                setSignupErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                              }
                            }}
                            aria-invalid={Boolean(signupErrors.confirmPassword)}
                            aria-describedby={signupErrors.confirmPassword ? 'signup-confirm-error' : undefined}
                            placeholder="Re-enter password"
                            className={`block w-full rounded-md border bg-white py-2.5 pl-3.5 pr-11 text-[14.5px] text-[#0B1F3A] placeholder:text-slate-400 focus:outline-2 focus:outline-offset-0 ${
                              signupErrors.confirmPassword
                                ? 'border-red-600 focus:outline-red-600'
                                : 'border-slate-300 focus:border-[#047857] focus:outline-[#047857]/25'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                            aria-pressed={showConfirmPassword}
                            className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center rounded-r-md text-slate-500 transition-colors hover:text-[#0B1F3A] focus-visible:outline-2 focus-visible:outline-[#047857]"
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
                            ) : (
                              <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                        {signupErrors.confirmPassword && (
                          <p id="signup-confirm-error" className="mt-1.5 text-[12.5px] font-medium text-red-700">
                            {signupErrors.confirmPassword}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-6 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-md bg-[#047857] px-5 py-2.5 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#065f46] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
                  >
                    {submitting ? 'Creating Account...' : 'Create Account'}
                  </button>

                  <p className="mt-5 text-center text-[13.5px] text-slate-600">
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="cursor-pointer font-semibold text-[#0B1F3A] underline-offset-2 hover:text-[#047857] hover:underline focus-visible:outline-2 focus-visible:outline-[#047857]"
                    >
                      Login
                    </button>
                  </p>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
