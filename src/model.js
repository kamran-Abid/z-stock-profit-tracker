export const initial = {
  name: '', basis: 'amount', quantity: '', buy: '', target: 'sell', exit: '',
  buyCom: '0.5', sellCom: '0.5', other: '0.606292', tax: '5'
}

export function values(d) {
  const buy = Number(d.buy)
  const shares = d.basis === 'shares' ? +d.quantity : +d.quantity / buy
  const amount = d.basis === 'amount' ? +d.quantity : shares * buy
  const sell = d.target === 'sell' ? +d.exit : buy * (1 + d.exit / 100)
  const increase = d.target === 'increase' ? +d.exit : (sell / buy - 1) * 100
  return {buy, shares, amount, sell, increase}
}

export function calculate(d) {
  if (!d || typeof d.name !== 'string' || d.name.length > 80 ||
      !['amount','shares'].includes(d.basis) || !['sell','increase'].includes(d.target)) return
  const decimal = v => typeof v === 'string' && v.length <= 24 && /^(?:\d+\.?\d*|\.\d+)$/.test(v)
  if (![d.quantity, d.buy, d.buyCom, d.sellCom, d.tax, d.other].every(decimal) ||
      typeof d.exit !== 'string' || !decimal(d.target === 'increase' ? d.exit.replace(/^-/, '') : d.exit)) return
  const {buy, shares, amount, sell, increase} = values(d)
  const charges = (+d.other + +d.tax) / 100
  if (!(buy > 0 && shares > 0 && sell > 0 && charges < 1 && d.buyCom <= 100 && d.sellCom < 100)) return
  const buyFee = amount * d.buyCom / 100
  const gross = shares * sell
  const sellFee = gross * d.sellCom / 100
  const actualSell = gross - sellFee
  const afterTax = actualSell * (1 - charges)
  // Match the source calculator. Buy commission affects actual buy only.
  const profit = afterTax - amount
  const breakEven = buy / ((1 - d.sellCom / 100) * (1 - charges))
  return {amount, shares, sell, increase, buyFee, actualBuy: amount - buyFee,
    gross, sellFee, actualSell, deductions: actualSell - afterTax,
    afterTax, profit, percent: profit / amount * 100, breakEven}
}
