import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SELECTABLE_ROLES,
  buildSignupRegistrationPayload,
  evaluatePasswordStrength,
  getInitialApprovalStatus,
  isPrivilegedRole,
  isValidSupabaseUrl,
  normalizeSupabaseUrl,
  parseRouteFromHash,
  validateLoginForm,
  validateResetEmail,
  validateSignupForm,
} from './authLogic';

test('SELECTABLE_ROLES lists the four requested roles and excludes super_admin', () => {
  assert.deepEqual(
    SELECTABLE_ROLES.map((r) => r.label),
    ['Petrol Pump Owner', 'Manager', 'Employee', 'Customer'],
  );
  assert.equal(
    SELECTABLE_ROLES.some((r) => r.label.toLowerCase().includes('super admin')),
    false,
  );
});

test('role approval policy requires Super Admin approval for privileged roles only', () => {
  assert.equal(isPrivilegedRole('owner'), true);
  assert.equal(isPrivilegedRole('manager'), true);
  assert.equal(isPrivilegedRole('employee'), true);
  assert.equal(isPrivilegedRole('customer'), false);

  assert.equal(getInitialApprovalStatus('owner'), 'pending_approval');
  assert.equal(getInitialApprovalStatus('manager'), 'pending_approval');
  assert.equal(getInitialApprovalStatus('employee'), 'pending_approval');
  assert.equal(getInitialApprovalStatus('customer'), 'active');
});

test('buildSignupRegistrationPayload never elevates client role and omits passwords', () => {
  const payload = buildSignupRegistrationPayload({
    fullName: '  Tariq Mahmood ',
    email: 'TARIQ@Example.COM',
    phone: '+92 300 1234567',
    role: 'owner',
  });
  assert.deepEqual(payload, {
    fullName: 'Tariq Mahmood',
    email: 'tariq@example.com',
    phone: '+92 300 1234567',
    requestedRole: 'owner',
    effectiveRole: 'customer',
    approvalStatus: 'pending_approval',
  });
  assert.equal('password' in (payload ?? {}), false);
});

test('validateLoginForm rejects invalid entries and accepts valid credentials', () => {
  const bad = validateLoginForm({
    email: 'not-an-email',
    password: 'short',
    rememberMe: false,
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.password);

  const ok = validateLoginForm({
    email: 'manager@station.com',
    password: 'Password123',
    rememberMe: true,
  });
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.errors, {});
});

test('validateSignupForm enforces phone, password match, strength, and role selection', () => {
  const invalid = validateSignupForm({
    fullName: 'A',
    email: 'bad',
    phone: '123',
    password: 'passwordonly',
    confirmPassword: 'different',
    role: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.phone);
  assert.ok(invalid.errors.password);
  assert.ok(invalid.errors.confirmPassword);
  assert.ok(invalid.errors.role);

  const valid = validateSignupForm({
    fullName: 'Bilal Khan',
    email: 'bilal@station.com',
    phone: '+92 321 5550199',
    password: 'FuelGuard2026!',
    confirmPassword: 'FuelGuard2026!',
    role: 'manager',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('evaluatePasswordStrength scores weak and strong passwords correctly', () => {
  assert.equal(evaluatePasswordStrength('abc').label, 'Weak');
  assert.equal(evaluatePasswordStrength('abcdefgh').label, 'Weak');
  assert.equal(evaluatePasswordStrength('abcd1234').label, 'Fair');
  assert.equal(evaluatePasswordStrength('Abcd1234!').label, 'Strong');
});

test('validateResetEmail, parseRouteFromHash, and isValidSupabaseUrl behave safely', () => {
  assert.equal(validateResetEmail('').valid, false);
  assert.equal(validateResetEmail('owner@station.com').valid, true);

  assert.equal(parseRouteFromHash('#/login'), 'login');
  assert.equal(parseRouteFromHash('#/signup'), 'signup');
  assert.equal(parseRouteFromHash('#contact'), 'home');
  assert.equal(parseRouteFromHash(''), 'home');

  assert.equal(isValidSupabaseUrl('https://xyz.supabase.co'), true);
  assert.equal(isValidSupabaseUrl('http://localhost:54321'), true);
  assert.equal(isValidSupabaseUrl('javascript:alert(1)'), false);
  assert.equal(isValidSupabaseUrl('http://insecure-remote.example.com'), false);
  assert.equal(isValidSupabaseUrl(''), false);

  assert.equal(
    normalizeSupabaseUrl('https://xyz.supabase.co/rest/v1'),
    'https://xyz.supabase.co',
  );
  assert.equal(
    normalizeSupabaseUrl('https://xyz.supabase.co/rest/v1/'),
    'https://xyz.supabase.co',
  );
  assert.equal(
    normalizeSupabaseUrl('https://xyz.supabase.co/auth/v1'),
    'https://xyz.supabase.co',
  );
  assert.equal(normalizeSupabaseUrl('https://xyz.supabase.co/'), 'https://xyz.supabase.co');
  assert.equal(normalizeSupabaseUrl(''), '');
});
