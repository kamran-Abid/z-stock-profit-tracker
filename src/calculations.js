export function calculateTrade(input) {
  const shares = Number(input.shares) || 0;
  const buyPrice = Number(input.buyPrice) || 0;
  const sellPrice = Number(input.sellPrice) || 0;
  const buyCommissionRate = Number(input.buyCommission) || 0;
  const sellCommissionRate = Number(input.sellCommission) || 0;
  const otherCharges = Number(input.otherCharges) || 0;
  const taxRate = Number(input.taxRate) || 0;
  const purchaseAmount = shares * buyPrice;
  const saleAmount = shares * sellPrice;
  const buyCommissionAmount = purchaseAmount * buyCommissionRate / 100;
  const sellCommissionAmount = saleAmount * sellCommissionRate / 100;
  const pretaxProfit = saleAmount - purchaseAmount - buyCommissionAmount - sellCommissionAmount - otherCharges;
  const taxAmount = Math.max(0, pretaxProfit) * taxRate / 100;
  const netProfit = pretaxProfit - taxAmount;
  const totalCost = purchaseAmount + buyCommissionAmount;

  return {
    shares,
    purchaseAmount,
    saleAmount,
    buyCommissionAmount,
    sellCommissionAmount,
    otherCharges,
    taxAmount,
    afterTaxProceeds: saleAmount - sellCommissionAmount - otherCharges - taxAmount,
    netProfit,
    roi: totalCost > 0 ? netProfit / totalCost * 100 : 0,
    breakEvenPrice: shares > 0 && sellCommissionRate < 100
      ? (purchaseAmount + buyCommissionAmount + otherCharges) / (shares * (1 - sellCommissionRate / 100))
      : 0
  };
}

export function validateScenario(scenario) {
  if (!scenario || typeof scenario !== 'object' || Array.isArray(scenario)) {
    return 'Scenario data must be an object.';
  }
  if (typeof scenario.name !== 'string' || !scenario.name.trim()) {
    return 'A scenario name is required.';
  }
  if (scenario.name.trim().length > 100) {
    return 'Scenario names must be 100 characters or fewer.';
  }
  if (!scenario.inputs || typeof scenario.inputs !== 'object' || Array.isArray(scenario.inputs)) {
    return 'Scenario inputs must be an object.';
  }
  if (scenario.inputs.symbol !== undefined && (typeof scenario.inputs.symbol !== 'string' || scenario.inputs.symbol.length > 30)) {
    return 'Stock name or symbol must be 30 characters or fewer.';
  }
  const numericFields = ['investment', 'buyPrice', 'shares', 'sellPrice', 'buyCommission', 'sellCommission', 'otherCharges', 'taxRate'];
  for (const field of numericFields) {
    if (scenario.inputs[field] === undefined || scenario.inputs[field] === '') continue;
    const value = Number(scenario.inputs[field]);
    if (!Number.isFinite(value) || value < 0) {
      return `${field} must be a non-negative number.`;
    }
  }
  if (scenario.inputs.changePercent !== undefined && scenario.inputs.changePercent !== '') {
    const changePercent = Number(scenario.inputs.changePercent);
    if (!Number.isFinite(changePercent) || changePercent < -100) {
      return 'changePercent must be a number greater than or equal to -100%.';
    }
  }
  if (Number(scenario.inputs.sellCommission) >= 100) {
    return 'Sell commission must be less than 100%.';
  }
  if (Number(scenario.inputs.buyCommission) > 100 || Number(scenario.inputs.taxRate) > 100) {
    return 'Commission and tax rates must be 100% or less.';
  }
  return null;
}
