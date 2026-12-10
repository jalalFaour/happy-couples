export const SYP_ROUNDING = 500;

export function roundSYP(amountSYP) {
  return Math.round(amountSYP / SYP_ROUNDING) * SYP_ROUNDING;
}

export function formatNumber(n) {
  return Number(n).toLocaleString('en-US');
}

export function formatUSD(usd) {
  return `$${Number(usd).toFixed(2)}`;
}

export function formatSYP(syp) {
  return `${formatNumber(roundSYP(syp))} ل.س`;
}

export function toDisplayPrice(priceUSD, settings) {
  const currency = settings?.displayCurrency || 'SYP';
  if (currency === 'USD') {
    return { displayPrice: formatUSD(priceUSD), displayCurrency: 'USD' };
  }
  const rate = Number(settings?.usdToSypRate) || 1;
  return { displayPrice: formatSYP(priceUSD * rate), displayCurrency: 'SYP' };
}

export function discountPercent(priceUSD, compareAtPriceUSD) {
  if (!compareAtPriceUSD || compareAtPriceUSD <= priceUSD) return 0;
  return Math.round((1 - priceUSD / compareAtPriceUSD) * 100);
}
