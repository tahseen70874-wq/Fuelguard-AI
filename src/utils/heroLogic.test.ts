import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ABOUT_HIGHLIGHTS,
  CONTACT_INFO,
  FEATURE_HIGHLIGHTS,
  FOOTER_SERVICES,
  NAV_LINKS,
  SMART_FEATURES,
  getFeatureById,
  getNavNotice,
  validateAuthForm,
  validateContactForm,
} from './heroLogic';

test('NAV_LINKS contains all six primary navigation links in order', () => {
  assert.deepEqual(
    NAV_LINKS.map((item) => item.label),
    ['Home', 'Features', 'AI Solutions', 'About', 'Store', 'Contact'],
  );
});

test('FEATURE_HIGHLIGHTS contains the three requested highlights', () => {
  assert.deepEqual(
    FEATURE_HIGHLIGHTS.map((item) => item.title),
    ['AI Fuel Monitoring', 'Smart Reports', 'Stock Management'],
  );
});

test('validateAuthForm rejects empty signup fields with specific errors', () => {
  const result = validateAuthForm('signup', {
    stationName: ' ',
    email: '',
    password: '',
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.stationName);
  assert.ok(result.errors.email);
  assert.ok(result.errors.password);
});

test('validateAuthForm validates email format and minimum password length', () => {
  const result = validateAuthForm('login', {
    stationName: '',
    email: 'owner@bad-email',
    password: '123',
  });
  assert.equal(result.valid, false);
  assert.equal(result.errors.stationName, undefined);
  assert.equal(result.errors.email, 'Enter a valid email address.');
  assert.equal(result.errors.password, 'Password must be at least 6 characters.');
});

test('validateAuthForm accepts valid signup and login inputs', () => {
  const signup = validateAuthForm('signup', {
    stationName: 'Highway Fuel Point',
    email: 'manager@fuelstation.com',
    password: 'strongpassword',
  });
  assert.equal(signup.valid, true);
  assert.deepEqual(signup.errors, {});

  const login = validateAuthForm('login', {
    stationName: '',
    email: 'manager@fuelstation.com',
    password: 'secret',
  });
  assert.equal(login.valid, true);
  assert.deepEqual(login.errors, {});
});

test('getNavNotice returns honest notices only for unbuilt pages', () => {
  assert.equal(getNavNotice('home'), null);
  assert.equal(getNavNotice('features'), null);
  assert.equal(getNavNotice('about'), null);
  assert.equal(getNavNotice('contact'), null);
  assert.match(getNavNotice('store') ?? '', /Store page/);
});

test('getFeatureById finds matching highlights and returns null otherwise', () => {
  assert.equal(getFeatureById(null), null);
  assert.equal(getFeatureById('reports')?.title, 'Smart Reports');
});

test('SMART_FEATURES lists all six requested feature cards in order', () => {
  assert.deepEqual(
    SMART_FEATURES.map((item) => item.title),
    [
      'AI Fuel Loss Detection',
      'Smart Stock Management',
      'AI Sales Forecasting',
      'Employee Shift Management',
      'Smart Business Reports',
      'AI Customer Assistant',
    ],
  );
  assert.equal(new Set(SMART_FEATURES.map((item) => item.id)).size, 6);
  assert.ok(SMART_FEATURES.every((item) => item.description.length > 10));
});

test('ABOUT_HIGHLIGHTS contains all three requested highlight cards', () => {
  assert.deepEqual(
    ABOUT_HIGHLIGHTS.map((item) => item.title),
    ['Smart Technology', 'Better Control', 'Business Growth'],
  );
});

test('CONTACT_INFO and FOOTER_SERVICES match requested items', () => {
  assert.deepEqual(
    CONTACT_INFO.map((item) => item.label),
    ['Email', 'Phone', 'Location'],
  );
  assert.deepEqual(
    FOOTER_SERVICES.map((item) => item.label),
    ['Fuel Management', 'AI Analytics', 'Stock Monitoring', 'Smart Reports'],
  );
});

test('validateContactForm validates required fields and accepts valid input', () => {
  const invalid = validateContactForm({
    fullName: 'A',
    email: 'not-an-email',
    subject: 'Hi',
    message: 'Short',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.subject);
  assert.ok(invalid.errors.message);

  const valid = validateContactForm({
    fullName: 'Ahmed Raza',
    email: 'ahmed@highwaystation.com',
    subject: 'Product Demo',
    message: 'We would like to learn more about FuelGuard AI for our two stations.',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});
