export type AuthPageMode = 'login' | 'signup' | 'forgot-password';

export type AppRoute = 'home' | 'login' | 'signup' | 'ai-solutions';

export type SelectableRoleId = 'owner' | 'manager' | 'employee' | 'customer';

export type AccountApprovalStatus = 'active' | 'pending_approval';

export interface RoleOption {
  id: SelectableRoleId;
  label: string;
  description: string;
  requiresSuperAdminApproval: boolean;
}

export const SELECTABLE_ROLES: readonly RoleOption[] = [
  {
    id: 'owner',
    label: 'Petrol Pump Owner',
    description: 'Station ownership, financials, and multi-pump oversight.',
    requiresSuperAdminApproval: true,
  },
  {
    id: 'manager',
    label: 'Manager',
    description: 'Daily shift logs, stock reconciliation, and staff scheduling.',
    requiresSuperAdminApproval: true,
  },
  {
    id: 'employee',
    label: 'Employee',
    description: 'Nozzle readings, pump attendance, and shift handovers.',
    requiresSuperAdminApproval: true,
  },
  {
    id: 'customer',
    label: 'Customer',
    description: 'Fleet receipts, loyalty records, and support requests.',
    requiresSuperAdminApproval: false,
  },
];

export interface LoginFormValues {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface SignupFormValues {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  role: SelectableRoleId | '';
}

export interface ValidationResult<T> {
  valid: boolean;
  errors: Partial<Record<keyof T, string>>;
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too short' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  checks: {
    minLength: boolean;
    hasLetterAndNumber: boolean;
    hasUppercase: boolean;
    hasSpecial: boolean;
  };
}

export interface SignupRegistrationPayload {
  fullName: string;
  email: string;
  phone: string;
  requestedRole: SelectableRoleId;
  effectiveRole: 'customer';
  approvalStatus: AccountApprovalStatus;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_DIGITS_MIN = 10;
const PHONE_DIGITS_MAX = 15;
const ALLOWED_PHONE_CHARS = /^[+\d\s\-()]+$/;

export function isPrivilegedRole(role: SelectableRoleId): boolean {
  const option = SELECTABLE_ROLES.find((item) => item.id === role);
  return option ? option.requiresSuperAdminApproval : true;
}

export function getRoleOptionById(role: string): RoleOption | null {
  return SELECTABLE_ROLES.find((item) => item.id === role) ?? null;
}

export function getInitialApprovalStatus(
  requestedRole: SelectableRoleId,
): AccountApprovalStatus {
  return isPrivilegedRole(requestedRole) ? 'pending_approval' : 'active';
}

/**
 * Builds the non-secret registration metadata payload.
 * Privileged roles are NEVER granted directly by client input; they are
 * recorded as `requestedRole` with `effectiveRole: 'customer'` and
 * `approvalStatus: 'pending_approval'` until a Super Admin approves server-side.
 */
export function buildSignupRegistrationPayload(
  values: Omit<SignupFormValues, 'password' | 'confirmPassword'>,
): SignupRegistrationPayload | null {
  const roleOption = getRoleOptionById(values.role);
  if (!roleOption) {
    return null;
  }
  return {
    fullName: values.fullName.trim(),
    email: values.email.trim().toLowerCase(),
    phone: values.phone.trim(),
    requestedRole: roleOption.id,
    effectiveRole: 'customer',
    approvalStatus: getInitialApprovalStatus(roleOption.id),
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrength {
  const minLength = password.length >= 8;
  const hasLetterAndNumber = /[A-Za-z]/.test(password) && /\d/.test(password);
  const hasUppercase = /[A-Z]/.test(password) && /[a-z]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  if (!minLength) {
    return {
      score: password.length === 0 ? 0 : 1,
      label: password.length === 0 ? 'Too short' : 'Weak',
      checks: { minLength, hasLetterAndNumber, hasUppercase, hasSpecial },
    };
  }

  const rawScore =
    1 +
    (hasLetterAndNumber ? 1 : 0) +
    (hasUppercase ? 1 : 0) +
    (hasSpecial ? 1 : 0);
  const score = Math.min(4, rawScore) as 1 | 2 | 3 | 4;

  const labels: Record<1 | 2 | 3 | 4, PasswordStrength['label']> = {
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  };

  return {
    score,
    label: labels[score],
    checks: { minLength, hasLetterAndNumber, hasUppercase, hasSpecial },
  };
}

export function validateLoginForm(
  values: LoginFormValues,
): ValidationResult<LoginFormValues> {
  const errors: Partial<Record<keyof LoginFormValues, string>> = {};
  const email = values.email.trim();

  if (!email) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!values.password) {
    errors.password = 'Enter your password.';
  } else if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateResetEmail(emailRaw: string): {
  valid: boolean;
  error?: string;
} {
  const email = emailRaw.trim();
  if (!email) {
    return { valid: false, error: 'Enter your registered email address.' };
  }
  if (!EMAIL_PATTERN.test(email)) {
    return { valid: false, error: 'Enter a valid email address.' };
  }
  return { valid: true };
}

export function validateSignupForm(
  values: SignupFormValues,
): ValidationResult<SignupFormValues> {
  const errors: Partial<Record<keyof SignupFormValues, string>> = {};
  const fullName = values.fullName.trim();
  const email = values.email.trim();
  const phone = values.phone.trim();
  const digitsOnly = phone.replace(/\D/g, '');

  if (fullName.length < 2) {
    errors.fullName = 'Enter your full name.';
  }

  if (!email) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!phone) {
    errors.phone = 'Enter your phone number.';
  } else if (
    !ALLOWED_PHONE_CHARS.test(phone) ||
    digitsOnly.length < PHONE_DIGITS_MIN ||
    digitsOnly.length > PHONE_DIGITS_MAX
  ) {
    errors.phone = 'Enter a valid phone number (10–15 digits).';
  }

  const strength = evaluatePasswordStrength(values.password);
  if (!values.password) {
    errors.password = 'Create a password.';
  } else if (!strength.checks.minLength) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (!strength.checks.hasLetterAndNumber) {
    errors.password = 'Include at least one letter and one number.';
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.';
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (!values.role || !getRoleOptionById(values.role)) {
    errors.role = 'Select your account role.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function parseRouteFromHash(hash: string): AppRoute {
  const normalized = hash.trim().toLowerCase();
  if (normalized === '#/login' || normalized === '#login') {
    return 'login';
  }
  if (normalized === '#/signup' || normalized === '#signup') {
    return 'signup';
  }
  if (
    normalized === '#/ai-solutions' ||
    normalized.startsWith('#/ai-solutions/')
  ) {
    return 'ai-solutions';
  }
  return 'home';
}

export function parseSolutionsSlugFromHash(hash: string): string {
  const normalized = hash.trim().toLowerCase();
  const prefix = '#/ai-solutions/';
  if (!normalized.startsWith(prefix)) {
    return 'overview';
  }
  return normalized.slice(prefix.length).replace(/\/+$/, '') || 'overview';
}

export function routeToHash(route: AppRoute, subPath?: string): string {
  switch (route) {
    case 'login':
      return '#/login';
    case 'signup':
      return '#/signup';
    case 'ai-solutions':
      return subPath && subPath !== 'overview'
        ? `#/ai-solutions/${subPath}`
        : '#/ai-solutions';
    default:
      return '#home';
  }
}

export function isValidSupabaseUrl(raw: string | undefined): boolean {
  if (!raw || !raw.trim()) {
    return false;
  }
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:') {
      return true;
    }
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

/**
 * Strips accidentally appended API subpaths (e.g. /rest/v1 or /auth/v1) and
 * trailing slashes so @supabase/supabase-js targets the exact project origin.
 */
export function normalizeSupabaseUrl(raw: string | undefined): string {
  if (!isValidSupabaseUrl(raw)) {
    return '';
  }
  const parsed = new URL(raw!.trim());
  const cleanedPath = parsed.pathname
    .replace(/\/(rest|auth|storage|realtime|functions)\/v\d+\/?$/i, '')
    .replace(/\/+$/, '');
  return `${parsed.origin}${cleanedPath}`;
}
