import { FormEvent, useEffect, useRef, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { FuelGuardLogo } from './FuelGuardLogo';
import {
  AuthFormValues,
  AuthMode,
  validateAuthForm,
} from '../utils/heroLogic';

interface AuthModalProps {
  open: boolean;
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
}

const INITIAL_VALUES: AuthFormValues = {
  stationName: '',
  email: '',
  password: '',
};

export function AuthModal({
  open,
  mode,
  onModeChange,
  onClose,
}: AuthModalProps) {
  const [values, setValues] = useState<AuthFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<Partial<Record<keyof AuthFormValues, string>>>({});
  const [submitted, setSubmitted] = useState(false);
  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    setErrors({});
    setSubmitted(false);
    const frame = window.requestAnimationFrame(() => {
      firstInputRef.current?.focus();
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, mode, onClose]);

  if (!open) {
    return null;
  }

  const handleClose = () => {
    setValues(INITIAL_VALUES);
    setErrors({});
    setSubmitted(false);
    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateAuthForm(mode, values);
    setErrors(validation.errors);
    if (!validation.valid) {
      return;
    }
    setSubmitted(true);
  };

  const isSignup = mode === 'signup';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3A]/40 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="relative w-full max-w-[440px] rounded-lg border border-slate-200 bg-white p-6 shadow-[0_20px_50px_-16px_rgba(11,31,58,0.28)] sm:p-7"
      >
        <div className="flex items-center justify-between gap-4">
          <FuelGuardLogo />
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close dialog"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-[#0B1F3A] focus-visible:outline-2 focus-visible:outline-[#047857]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => onModeChange('signup')}
            aria-pressed={isSignup}
            className={`min-h-[38px] cursor-pointer rounded-md px-3 py-1.5 text-[14px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#047857] ${
              isSignup
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => onModeChange('login')}
            aria-pressed={!isSignup}
            className={`min-h-[38px] cursor-pointer rounded-md px-3 py-1.5 text-[14px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#047857] ${
              !isSignup
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            Login
          </button>
        </div>

        {submitted ? (
          <div className="mt-6 py-4 text-center">
            <CheckCircle2
              className="mx-auto h-11 w-11 text-[#047857]"
              aria-hidden="true"
            />
            <h2
              id="auth-modal-title"
              className="mt-3 font-display text-xl font-semibold text-[#0B1F3A]"
            >
              {isSignup ? 'Request Received' : 'Login Preview Ready'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {isSignup
                ? `Thanks for testing FuelGuard AI with ${values.stationName.trim()}. Account creation and dashboard pages will be connected in the next phase.`
                : `Validated ${values.email.trim()} locally. Full sign-in pages are not built in this home hero preview yet.`}
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-6 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-lg bg-[#047857] px-5 py-2.5 text-[14.5px] font-semibold text-white transition-colors duration-150 hover:bg-[#065f46] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
            >
              Back to Home
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <h2
                id="auth-modal-title"
                className="font-display text-xl font-semibold text-[#0B1F3A]"
              >
                {isSignup
                  ? 'Start managing your petrol pump'
                  : 'Sign in to FuelGuard AI'}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {isSignup
                  ? 'Preview onboarding for your fuel station.'
                  : 'Enter your credentials to preview sign-in.'}
              </p>
            </div>

            {isSignup && (
              <div>
                <label
                  htmlFor="station-name"
                  className="mb-1.5 block text-[13.5px] font-medium text-[#0B1F3A]"
                >
                  Station name
                </label>
                <input
                  ref={firstInputRef}
                  id="station-name"
                  name="stationName"
                  type="text"
                  autoComplete="organization"
                  value={values.stationName}
                  onChange={(event) => {
                    setValues((prev) => ({ ...prev, stationName: event.target.value }));
                    if (errors.stationName) {
                      setErrors((prev) => ({ ...prev, stationName: undefined }));
                    }
                  }}
                  placeholder="e.g. City Highway Fuel Station"
                  aria-invalid={Boolean(errors.stationName)}
                  aria-describedby={errors.stationName ? 'station-name-error' : undefined}
                  className="min-h-[42px] w-full rounded-md border border-slate-300 bg-white px-3.5 text-[14.5px] text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
                />
                {errors.stationName && (
                  <p id="station-name-error" className="mt-1.5 text-[13px] font-medium text-red-700">
                    {errors.stationName}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-[13.5px] font-medium text-[#0B1F3A]"
              >
                Email address
              </label>
              <input
                ref={!isSignup ? firstInputRef : undefined}
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                value={values.email}
                onChange={(event) => {
                  setValues((prev) => ({ ...prev, email: event.target.value }));
                  if (errors.email) {
                    setErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                placeholder="owner@station.com"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'auth-email-error' : undefined}
                className="min-h-[42px] w-full rounded-md border border-slate-300 bg-white px-3.5 text-[14.5px] text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
              />
              {errors.email && (
                <p id="auth-email-error" className="mt-1.5 text-[13px] font-medium text-red-700">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-[13.5px] font-medium text-[#0B1F3A]"
              >
                Password
              </label>
              <input
                id="auth-password"
                name="password"
                type="password"
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                value={values.password}
                onChange={(event) => {
                  setValues((prev) => ({ ...prev, password: event.target.value }));
                  if (errors.password) {
                    setErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                placeholder="At least 6 characters"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'auth-password-error' : undefined}
                className="min-h-[42px] w-full rounded-md border border-slate-300 bg-white px-3.5 text-[14.5px] text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#047857] focus:outline-none focus:ring-2 focus:ring-[#047857]/15"
              />
              {errors.password && (
                <p id="auth-password-error" className="mt-1.5 text-[13px] font-medium text-red-700">
                  {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="mt-2 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-md bg-[#047857] px-5 py-2.5 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#065f46] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857]"
            >
              {isSignup ? 'Create Free Account' : 'Login'}
            </button>

            <p className="text-center text-[12.5px] text-slate-500">
              Preview only — backend accounts are not connected yet.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
