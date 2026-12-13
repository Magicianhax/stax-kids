/** Currencies CoinGecko converts, by name. The app offers them in this order. */
export const CURRENCIES: Record<string, string> = {
  ars: 'Argentine peso',
  bdt: 'Bangladeshi taka',
  brl: 'Brazilian real',
  gbp: 'British pound',
  eur: 'Euro',
  inr: 'Indian rupee',
  idr: 'Indonesian rupiah',
  myr: 'Malaysian ringgit',
  mxn: 'Mexican peso',
  ngn: 'Nigerian naira',
  pkr: 'Pakistani rupee',
  php: 'Philippine peso',
  zar: 'South African rand',
  thb: 'Thai baht',
  try: 'Turkish lira',
  aed: 'UAE dirham',
  usd: 'US dollar',
  vnd: 'Vietnamese dong',
}

/** Currencies whose everyday prices have no cents. */
const WHOLE = new Set(['inr', 'pkr', 'bdt', 'ngn', 'ars', 'idr', 'php', 'vnd', 'thb', 'try'])

export function formatMoney(amount: number, currency: string): string {
  const digits = WHOLE.has(currency) && Math.abs(amount) >= 10 ? 0 : 2
  const number = Math.abs(amount)
    .toFixed(digits)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const sign = amount < 0 && Number(number.replace(/,/g, '')) !== 0 ? '-' : ''
  const symbol = SYMBOLS[currency]
  return symbol ? `${sign}${symbol}${number}` : `${sign}${currency.toUpperCase()} ${number}`
}

const SYMBOLS: Record<string, string> = {
  usd: '$',
  eur: '€',
  gbp: '£',
  inr: '₹',
  pkr: 'Rs ',
  bdt: '৳',
  ngn: '₦',
  zar: 'R',
  brl: 'R$',
  idr: 'Rp ',
  php: '₱',
  vnd: '₫',
  thb: '฿',
  myr: 'RM ',
  try: '₺',
}

/** Three round amounts near $1, $2 and $5 in the family's currency. */
export function suggestAmounts(rate: number): number[] {
  return [1, 2, 5].map((usd) => roundUpNicely(usd * rate))
}

function roundUpNicely(value: number): number {
  const step = 10 ** Math.floor(Math.log10(value))
  const nice = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((n) => n * step >= value - 1e-9) ?? 10
  return Number((nice * step).toPrecision(2))
}
