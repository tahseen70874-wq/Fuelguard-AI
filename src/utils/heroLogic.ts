export type NavLinkId = 'home' | 'features' | 'ai-solutions' | 'about' | 'store' | 'contact';

export interface NavLinkItem {
  id: NavLinkId;
  label: string;
  href: string;
}

export type FeatureHighlightId = 'monitoring' | 'reports' | 'stock';

export interface FeatureHighlight {
  id: FeatureHighlightId;
  title: string;
  shortDesc: string;
  detailDesc: string;
}

export type AuthMode = 'login' | 'signup';

export interface AuthFormValues {
  stationName: string;
  email: string;
  password: string;
}

export interface AuthValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof AuthFormValues, string>>;
}

export const HERO_COPY = {
  heading: 'Smart Fuel Management Starts Here',
  subtitle:
    'Manage your petrol pump, monitor fuel stock, detect fuel losses and grow your business with AI-powered technology.',
  primaryCta: 'Get Started',
  secondaryCta: 'Explore Features',
} as const;

export const NAV_LINKS: readonly NavLinkItem[] = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'features', label: 'Features', href: '#features' },
  { id: 'ai-solutions', label: 'AI Solutions', href: '#/ai-solutions' },
  { id: 'about', label: 'About', href: '#about' },
  { id: 'store', label: 'Store', href: '#store' },
  { id: 'contact', label: 'Contact', href: '#contact' },
];

export const FEATURE_HIGHLIGHTS: readonly FeatureHighlight[] = [
  {
    id: 'monitoring',
    title: 'AI Fuel Monitoring',
    shortDesc: 'Detect leaks, drops, and meter mismatches early.',
    detailDesc:
      'Compare nozzle dispensing logs against underground tank readings continuously so shrinkage, pilferage, and calibration drift are flagged before daily reconciliation.',
  },
  {
    id: 'reports',
    title: 'Smart Reports',
    shortDesc: 'Shift summaries, sales trends, and loss alerts.',
    detailDesc:
      'Turn daily forecourt transactions into structured shift reports covering fuel grade volumes, attendant totals, payment splits, and margin shifts across every station.',
  },
  {
    id: 'stock',
    title: 'Stock Management',
    shortDesc: 'Timely refill alerts before reserves run low.',
    detailDesc:
      'Track petrol, diesel, and lubricant balances across underground tanks and forecourt shelves with timely reorder reminders based on actual consumption pace.',
  },
];

export type SmartFeatureId =
  | 'loss-detection'
  | 'stock-management'
  | 'sales-forecasting'
  | 'shift-management'
  | 'business-reports'
  | 'customer-assistant';

export interface SmartFeatureItem {
  id: SmartFeatureId;
  index: string;
  title: string;
  description: string;
}

export const SMART_FEATURES_COPY = {
  heading: 'Our Smart Features',
  subtitle: 'Powerful AI tools to make your petrol pump smarter.',
} as const;

export const SMART_FEATURES: readonly SmartFeatureItem[] = [
  {
    id: 'loss-detection',
    index: '01',
    title: 'AI Fuel Loss Detection',
    description: 'Detect unusual differences in fuel stock and sales.',
  },
  {
    id: 'stock-management',
    index: '02',
    title: 'Smart Stock Management',
    description: 'Monitor fuel inventory and receive low-stock alerts.',
  },
  {
    id: 'sales-forecasting',
    index: '03',
    title: 'AI Sales Forecasting',
    description: 'Predict future fuel demand and sales.',
  },
  {
    id: 'shift-management',
    index: '04',
    title: 'Employee Shift Management',
    description: 'Manage employee attendance and shift records.',
  },
  {
    id: 'business-reports',
    index: '05',
    title: 'Smart Business Reports',
    description: 'Generate daily sales, expenses and profit reports.',
  },
  {
    id: 'customer-assistant',
    index: '06',
    title: 'AI Customer Assistant',
    description: 'Answer customer questions and handle complaints.',
  },
];

export type AboutHighlightId = 'technology' | 'control' | 'growth';

export interface AboutHighlightItem {
  id: AboutHighlightId;
  title: string;
  description: string;
}

export const ABOUT_COPY = {
  eyebrow: 'About Us',
  heading: 'About FuelGuard AI',
  body: 'FuelGuard AI is an intelligent petrol pump management platform designed to simplify daily operations. Our mission is to help petrol pump owners manage fuel inventory, monitor sales, reduce manual errors and make smarter business decisions using Artificial Intelligence.',
} as const;

export const ABOUT_HIGHLIGHTS: readonly AboutHighlightItem[] = [
  {
    id: 'technology',
    title: 'Smart Technology',
    description: 'AI-powered business management.',
  },
  {
    id: 'control',
    title: 'Better Control',
    description: 'Monitor fuel stock, sales and employees.',
  },
  {
    id: 'growth',
    title: 'Business Growth',
    description: 'Make data-driven decisions.',
  },
];

export type ContactInfoId = 'email' | 'phone' | 'location';

export interface ContactInfoItem {
  id: ContactInfoId;
  label: string;
  value: string;
  note: string;
}

export interface ContactFormValues {
  fullName: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof ContactFormValues, string>>;
}

export const CONTACT_COPY = {
  heading: 'Get in Touch',
  subtitle: 'We are here to help you make your petrol pump smarter.',
  submitLabel: 'Submit Message',
  placeholderNote: 'Placeholder contact details shown for preview.',
} as const;

export const CONTACT_INFO: readonly ContactInfoItem[] = [
  {
    id: 'email',
    label: 'Email',
    value: 'hello@fuelguard-example.com',
    note: 'General inquiries & demos',
  },
  {
    id: 'phone',
    label: 'Phone',
    value: '+92 300 000 0000',
    note: 'Mon–Sat · 9:00 AM – 6:00 PM',
  },
  {
    id: 'location',
    label: 'Location',
    value: '123 Business Avenue, Lahore',
    note: 'Pakistan · Sample Office Address',
  },
];

export const FOOTER_QUICK_LINKS: readonly NavLinkItem[] = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'about', label: 'About', href: '#about' },
  { id: 'features', label: 'Features', href: '#features' },
  { id: 'ai-solutions', label: 'AI Solutions', href: '#/ai-solutions' },
  { id: 'store', label: 'Store', href: '#store' },
  { id: 'contact', label: 'Contact', href: '#contact' },
];

export const FOOTER_SERVICES: readonly { label: string; targetId: string }[] = [
  { label: 'Fuel Management', targetId: 'our-smart-features' },
  { label: 'AI Analytics', targetId: 'dashboard-preview' },
  { label: 'Stock Monitoring', targetId: 'our-smart-features' },
  { label: 'Smart Reports', targetId: 'dashboard-preview' },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateAuthForm(
  mode: AuthMode,
  values: AuthFormValues,
): AuthValidationResult {
  const errors: Partial<Record<keyof AuthFormValues, string>> = {};
  const trimmedEmail = values.email.trim();
  const trimmedStation = values.stationName.trim();

  if (mode === 'signup' && trimmedStation.length < 2) {
    errors.stationName = 'Enter your petrol station or business name.';
  }

  if (!trimmedEmail) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!values.password) {
    errors.password = 'Enter your password.';
  } else if (values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateContactForm(
  values: ContactFormValues,
): ContactValidationResult {
  const errors: Partial<Record<keyof ContactFormValues, string>> = {};
  const name = values.fullName.trim();
  const email = values.email.trim();
  const subject = values.subject.trim();
  const message = values.message.trim();

  if (name.length < 2) {
    errors.fullName = 'Enter your full name.';
  }

  if (!email) {
    errors.email = 'Enter your email address.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (subject.length < 3) {
    errors.subject = 'Enter a brief subject.';
  }

  if (message.length < 10) {
    errors.message = 'Enter a message (at least 10 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function getNavNotice(id: NavLinkId): string | null {
  switch (id) {
    case 'store':
      return 'The Store page is not part of this preview yet. You are viewing the FuelGuard AI home page.';
    default:
      return null;
  }
}

export function getFeatureById(id: FeatureHighlightId | null): FeatureHighlight | null {
  if (!id) {
    return null;
  }
  return FEATURE_HIGHLIGHTS.find((item) => item.id === id) ?? null;
}
