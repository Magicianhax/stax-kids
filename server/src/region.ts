import { AppError } from './errors.js'

/**
 * Where xStocks cannot be bought. The issuer's own list, plus the UK, Canada and Australia, which xStocks excludes.
 * https://assets.backed.fi/legal-documentation/restricted-countries and https://xstocks.com, read on 15 December 2026.
 */
const BLOCKED = new Set(
  // The United States and its territories come first.
  'US PR GU VI AS MP GB CA AU IR KP SY AF BY CF CD CU ET HT IQ LB LY ML MZ MM NI NG PH RU SO SS SD VE YE ZW'.split(' '),
)
/** Crimea, Sevastopol, Donetsk and Luhansk. */
const BLOCKED_IN_UKRAINE = new Set(['43', '40', '14', '09'])

/** Vercel adds these headers itself, and replaces any that a caller sends. They are missing on a local server. */
export function canBuyFrom(headers: Headers): boolean {
  const country = headers.get('x-vercel-ip-country') ?? ''
  if (country === 'UA') return !BLOCKED_IN_UKRAINE.has(headers.get('x-vercel-ip-country-region') ?? '')
  return !BLOCKED.has(country)
}

export function requireRegion(headers: Headers) {
  if (canBuyFrom(headers)) return
  throw new AppError('region', 'These stocks cannot be bought in your country. You can still use Practice.', 451)
}
