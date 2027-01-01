import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateTrade, validateScenario } from '../src/calculations.js';

test('calculates commissions, tax, ROI, after-tax proceeds, and break-even price', () => {
  const result = calculateTrade({
    shares: 10,
    buyPrice: 100,
    sellPrice: 120,
    buyCommission: 1,
    sellCommission: 0.5,
    otherCharges: 2,
    taxRate: 20
  });

  assert.equal(result.purchaseAmount, 1000);
  assert.equal(result.saleAmount, 1200);
  assert.equal(result.buyCommissionAmount, 10);
  assert.equal(result.sellCommissionAmount, 6);
  assert.equal(result.taxAmount, 36.4);
  assert.equal(result.netProfit, 145.6);
  assert.equal(result.afterTaxProceeds, 1155.6);
  assert.ok(Math.abs(result.roi - 14.415841584158416) < 1e-10);
  assert.ok(Math.abs(result.breakEvenPrice - 101.70854271356784) < 1e-10);
});

test('losses do not incur profit tax and empty trades remain finite', () => {
  const loss = calculateTrade({
    shares: 2, buyPrice: 50, sellPrice: 40,
    buyCommission: 0, sellCommission: 0, otherCharges: 1, taxRate: 25
  });
  assert.equal(loss.taxAmount, 0);
  assert.equal(loss.netProfit, -21);

  const empty = calculateTrade({});
  assert.equal(empty.netProfit, 0);
  assert.equal(empty.roi, 0);
  assert.equal(empty.breakEvenPrice, 0);
});

test('validates required names, numeric values, and permits a loss percentage', () => {
  const base = { name: 'NVDA pullback', inputs: { symbol: 'NVDA', changePercent: -12.5, sellCommission: 0.1 } };
  assert.equal(validateScenario(base), null);
  assert.match(validateScenario({ ...base, name: '  ' }), /name is required/);
  assert.match(validateScenario({ ...base, inputs: { ...base.inputs, buyPrice: -1 } }), /non-negative/);
  assert.match(validateScenario({ ...base, inputs: { ...base.inputs, changePercent: -101 } }), /greater than or equal/);
});
