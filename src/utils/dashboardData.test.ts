import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DASHBOARD_KPIS,
  FUEL_INVENTORY,
  RECENT_TRANSACTIONS,
  WEEKLY_SALES_DATA,
  filterTransactions,
  formatPkr,
  getTankFillPercent,
  getTotalStockLiters,
  getWeeklyMaxAmount,
} from './dashboardData';

test('Petrol and Diesel inventory sums exactly to 12,500 Liters', () => {
  assert.equal(getTotalStockLiters(FUEL_INVENTORY), 12500);
});

test('DASHBOARD_KPIS contains all four requested metrics and exact values', () => {
  assert.deepEqual(
    DASHBOARD_KPIS.map((k) => [k.label, k.value]),
    [
      ['Total Fuel Stock', '12,500 Liters'],
      ["Today's Sales", 'Rs. 250,000'],
      ['Total Transactions', '185'],
      ['Estimated Profit', 'Rs. 35,000'],
    ],
  );
});

test('getTankFillPercent computes accurate integer percentages clamped to 0-100', () => {
  assert.equal(getTankFillPercent(FUEL_INVENTORY[0]), 72);
  assert.equal(getTankFillPercent(FUEL_INVENTORY[1]), 66);
});

test('WEEKLY_SALES_DATA covers all seven days ending at today sample sales', () => {
  assert.equal(WEEKLY_SALES_DATA.length, 7);
  assert.equal(WEEKLY_SALES_DATA[6].amount, 250000);
  assert.equal(getWeeklyMaxAmount(WEEKLY_SALES_DATA), 281000);
});

test('filterTransactions filters Petrol and Diesel rows cleanly', () => {
  assert.equal(filterTransactions(RECENT_TRANSACTIONS, 'All').length, 5);
  assert.ok(filterTransactions(RECENT_TRANSACTIONS, 'Petrol').every((r) => r.fuel === 'Petrol'));
  assert.ok(filterTransactions(RECENT_TRANSACTIONS, 'Diesel').every((r) => r.fuel === 'Diesel'));
});

test('formatPkr formats currency consistently', () => {
  assert.equal(formatPkr(250000), 'Rs. 250,000');
  assert.equal(formatPkr(35000), 'Rs. 35,000');
});
