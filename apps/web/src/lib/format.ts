const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPaiseToInr(paise: number): string {
  return inrFormatter.format(paise / 100);
}

export function formatGstRate(bps: number): string {
  const pct = bps / 100;
  return `${Number.isInteger(pct) ? pct : pct.toFixed(2)}%`;
}

export function calculateLineTotals(
  unitPricePaise: number,
  quantity: number,
  gstRateBps: number,
) {
  const subtotalPaise = unitPricePaise * quantity;
  const taxPaise = Math.round((subtotalPaise * gstRateBps) / 10000);
  const totalPaise = subtotalPaise + taxPaise;
  return { subtotalPaise, taxPaise, totalPaise };
}