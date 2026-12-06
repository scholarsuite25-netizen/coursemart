export const CURRENCY_CODE = 'NGN' as const;
export const CURRENCY_SYMBOL = '₦' as const;

export function formatNaira(
  amount: number,
  options?: { showKobo?: boolean }
): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const isNegative = safe < 0;
  const abs = Math.abs(safe);
  const hasFraction = Math.abs(abs - Math.round(abs)) >= 0.005;
  const useKobo = Boolean(options?.showKobo) || hasFraction;

  const formatted = abs.toLocaleString('en-NG', {
    minimumFractionDigits: useKobo ? 2 : 0,
    maximumFractionDigits: useKobo ? 2 : 0,
  });

  return `${isNegative ? '-' : ''}${CURRENCY_SYMBOL}${formatted}`;
}

export type DisplayCurrency = 'NGN' | 'USD';
export const DEFAULT_NGN_PER_USD = 1600;
export const CURRENCY_PREF_STORAGE_KEY = 'dwc_currency_v1';

export function formatUsdFromNgn(amountNgn: number, ngnPerUsd: number = DEFAULT_NGN_PER_USD): string {
  const safeNgn = Number.isFinite(amountNgn) ? amountNgn : 0;
  const safeRate = Number.isFinite(ngnPerUsd) && ngnPerUsd > 0 ? ngnPerUsd : DEFAULT_NGN_PER_USD;
  const usd = safeNgn / safeRate;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: usd > 0 && usd < 10 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(usd);
}

export function formatDisplayCurrency(
  amountNgn: number,
  currency: DisplayCurrency,
  ngnPerUsd: number = DEFAULT_NGN_PER_USD
): string {
  return currency === 'USD' ? formatUsdFromNgn(amountNgn, ngnPerUsd) : formatNaira(amountNgn);
}

export function detectDefaultDisplayCurrency(): DisplayCurrency {
  if (typeof window === 'undefined') return 'NGN';
  try {
    const saved = window.localStorage.getItem(CURRENCY_PREF_STORAGE_KEY);
    if (saved === 'USD' || saved === 'NGN') return saved;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const lang = (navigator.language || '').toLowerCase();
    if (tz === 'Africa/Lagos' || lang === 'en-ng') return 'NGN';
    return 'USD';
  } catch {
    return 'NGN';
  }
}
