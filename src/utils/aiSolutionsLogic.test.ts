import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_MODULES,
  buildCsvDocument,
  buildStatisticalForecast,
  computeCashDiscrepancy,
  computeExtinguisherStatus,
  computeFuelLossEntry,
  computeInventoryStatus,
  computeMaintenanceStatus,
  estimateWaitMinutes,
  evaluateFuelQualityReport,
} from './aiSolutionsLogic';
import { SAMPLE_SALES_HISTORY } from './aiSolutionsData';

test('AI_MODULES defines exactly 10 unique requested modules', () => {
  assert.equal(AI_MODULES.length, 10);
  assert.equal(new Set(AI_MODULES.map((m) => m.id)).size, 10);
});

test('computeFuelLossEntry calculates expected closing stock, variance, and flags suspicious losses', () => {
  const suspicious = computeFuelLossEntry({
    id: '1',
    date: '2026-12-20',
    tankName: 'Tank 02',
    fuelGrade: 'Diesel',
    openingStockL: 3400,
    deliveriesL: 3000,
    salesL: 548,
    actualClosingL: 5820,
    notes: '',
  });
  assert.equal(suspicious.expectedClosingL, 5852);
  assert.equal(suspicious.varianceL, -32);
  assert.equal(suspicious.status, 'Suspicious');

  const normal = computeFuelLossEntry({
    id: '2',
    date: '2026-12-20',
    tankName: 'Tank 01',
    fuelGrade: 'Petrol',
    openingStockL: 8000,
    deliveriesL: 0,
    salesL: 800,
    actualClosingL: 7198,
    notes: '',
  });
  assert.equal(normal.varianceL, -2);
  assert.equal(normal.status, 'Normal');
});

test('computeInventoryStatus computes fill %, days remaining, and reorder quantity', () => {
  const low = computeInventoryStatus({
    id: 'T2',
    tankName: 'Tank 02',
    fuelGrade: 'Diesel',
    currentLiters: 5300,
    capacityLiters: 8000,
    reorderLevelLiters: 4000,
    dailyAvgSalesLiters: 1380,
    lastDeliveryDate: '2026-12-18',
  });
  assert.equal(low.fillPercent, 66);
  assert.equal(low.status, 'Low Stock');
  assert.ok(low.suggestedReorderLiters > 0);
});

test('buildStatisticalForecast generates 7 future projections from historical sales', () => {
  const forecast = buildStatisticalForecast(SAMPLE_SALES_HISTORY, 7);
  assert.equal(forecast.length, 7);
  assert.ok(forecast.every((p) => p.projectedPetrolL > 0 && p.projectedDieselL > 0));
});

test('computeCashDiscrepancy detects Matched, Shortage, and Overage accurately', () => {
  const shortage = computeCashDiscrepancy({
    id: 'c1',
    date: '2026-12-20',
    shiftLabel: 'Evening',
    cashierName: 'Ali',
    recordedSalesPkr: 108000,
    cardFleetPkr: 43200,
    cashReceivedPkr: 63500,
    notes: '',
  });
  assert.equal(shortage.expectedCashPkr, 64800);
  assert.equal(shortage.discrepancyPkr, -1300);
  assert.equal(shortage.status, 'Shortage');

  const matched = computeCashDiscrepancy({
    id: 'c2',
    date: '2026-12-20',
    shiftLabel: 'Morning',
    cashierName: 'Usman',
    recordedSalesPkr: 100000,
    cardFleetPkr: 20000,
    cashReceivedPkr: 80000,
    notes: '',
  });
  assert.equal(matched.status, 'Matched');
});

test('estimateWaitMinutes adjusts wait time based on open dispenser lanes', () => {
  assert.equal(estimateWaitMinutes(8, 4, 2), 16);
  assert.equal(estimateWaitMinutes(8, 4, 4), 8);
});

test('maintenance, extinguisher expiry, fuel quality flags, and CSV escaping work accurately', () => {
  const overdue = computeMaintenanceStatus(
    {
      id: 'm1',
      equipmentName: 'Pump 02',
      equipmentType: 'Dispenser',
      lastServiceDate: '2026-09-10',
      nextDueDate: '2026-12-10',
      technician: 'Tech',
      notes: '',
    },
    '2026-12-20',
  );
  assert.equal(overdue.status, 'Overdue');
  assert.equal(overdue.daysUntilDue, -10);

  const expired = computeExtinguisherStatus(
    {
      id: 'e1',
      unitCode: 'FE-01',
      location: 'Room',
      type: 'CO₂',
      lastCheckedDate: '2026-10-01',
      expiryDate: '2026-12-05',
    },
    '2026-12-20',
  );
  assert.equal(expired.status, 'Expired');

  const badDiesel = evaluateFuelQualityReport({
    id: 'q1',
    testDate: '2026-12-19',
    tankName: 'Tank 02',
    fuelGrade: 'Diesel',
    labName: 'Lab',
    densityKgM3: 845,
    waterPpm: 250,
    ratingValue: 49,
    flashPointC: 50,
    clarity: 'Hazy',
    notes: '',
  });
  assert.equal(badDiesel.status, 'Fail');
  assert.ok(badDiesel.flags.length >= 2);

  const csv = buildCsvDocument(['Name', 'Note'], [['=SUM(A1)', 'He said "hi"']]);
  assert.equal(csv, `Name,Note\n'=SUM(A1),"He said ""hi"""`);
});
