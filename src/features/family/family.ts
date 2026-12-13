/**
 * The family's chores and what they earned. Pure functions only: no storage, no React, no network,
 * so every money rule here can be tested directly.
 */

import type { Avatar, Colour, Goal } from './profile'

export type Slice = {
  /** Token amount in its smallest unit, as text because it can exceed a safe number. */
  rawAmount: string
  /** What was paid for it. */
  usd: number
  paidAt: number
  practice: boolean
  /** The purchase on Solana. Practice slices have none. */
  transactionId?: string
}

/** todo → review → approved → paying → paid. Practice paydays skip `paying`. */
export type ChoreStatus = 'todo' | 'review' | 'approved' | 'paying' | 'paid'

export type Chore = {
  id: string
  childId: string
  title: string
  /** In the family's currency. */
  amount: number
  repeats: boolean
  status: ChoreStatus
  createdAt: number
  /** When the child finished it. */
  doneAt?: number
  companyId?: string
  photoUri?: string
  slice?: Slice
}

export type Child = {
  id: string
  name: string
  avatar?: Avatar
  colour?: Colour
  goal?: Goal
  /** The latest payday this child has been shown. */
  celebratedAt?: number
}

/** A signed purchase whose result is not known yet. Kept so a closed app never pays twice. */
export type Purchase = {
  /** The family wallet's own signature, known before the purchase is sent. */
  signature: string
  wallet: string
  companyId: string
  choreIds: string[]
  usd: number
  startedAt: number
}

export type Family = {
  children: Child[]
  activeChildId?: string
  chores: Chore[]
  purchases: Purchase[]
  currency: string
  practice: boolean
}

export const MIN_PURCHASE_USD = 1
export const MAX_PURCHASE_USD = 100

export const emptyFamily: Family = { children: [], chores: [], purchases: [], currency: 'usd', practice: true }

function updateChores(family: Family, ids: string[], change: (chore: Chore) => Chore): Family {
  return { ...family, chores: family.chores.map((chore) => (ids.includes(chore.id) ? change(chore) : chore)) }
}

export function addChild(family: Family, child: Child): Family {
  return { ...family, children: [...family.children, child], activeChildId: child.id }
}

export function addChore(
  family: Family,
  chore: Pick<Chore, 'id' | 'childId' | 'title' | 'amount' | 'repeats' | 'createdAt'>,
): Family {
  return { ...family, chores: [{ ...chore, status: 'todo' }, ...family.chores] }
}

/** Only a chore nobody has finished can be removed. Earned money never disappears. */
export function removeChore(family: Family, id: string): Family {
  return { ...family, chores: family.chores.filter((chore) => chore.id !== id || chore.status !== 'todo') }
}

export function submitChore(family: Family, id: string, companyId: string, photoUri?: string, doneAt?: number): Family {
  return updateChores(family, [id], (chore) =>
    chore.status === 'todo' ? { ...chore, status: 'review', companyId, doneAt, photoUri } : chore,
  )
}

export function sendBack(family: Family, id: string): Family {
  return updateChores(family, [id], (chore) =>
    chore.status === 'review' ? { ...chore, status: 'todo', doneAt: undefined, photoUri: undefined } : chore,
  )
}

/** Approve a finished chore. A repeating one comes straight back as a fresh chore. */
export function approveChore(family: Family, id: string, nextId: string, now: number): Family {
  const chore = family.chores.find((item) => item.id === id)
  if (chore?.status !== 'review') return family
  const approved = updateChores(family, [id], (item) => ({ ...item, status: 'approved', photoUri: undefined }))
  if (!chore.repeats) return approved
  const { childId, title, amount, repeats } = chore
  return addChore(approved, { id: nextId, childId, title, amount, repeats, createdAt: now })
}

export type Leg = { companyId: string; choreIds: string[]; usd: number; ready: boolean }

/** One purchase per company, so a wallet pays the network once for several chores. */
export function groupPayday(chores: Chore[], rate: number): Leg[] {
  const legs = new Map<string, { choreIds: string[]; amount: number }>()
  for (const chore of chores) {
    if (chore.status !== 'approved' || !chore.companyId) continue
    const leg = legs.get(chore.companyId) ?? { choreIds: [], amount: 0 }
    leg.choreIds.push(chore.id)
    leg.amount += chore.amount
    legs.set(chore.companyId, leg)
  }
  return [...legs].map(([companyId, { choreIds, amount }]) => {
    const usd = Math.round((amount / rate) * 100) / 100
    return { companyId, choreIds, usd, ready: usd >= MIN_PURCHASE_USD && usd <= MAX_PURCHASE_USD }
  })
}

/** Split a token amount by weight. The parts always add up to exactly the whole. */
export function splitRaw(rawAmount: string, weights: number[]): string[] {
  const total = BigInt(rawAmount)
  const units = weights.map((weight) => BigInt(Math.round(weight * 1_000_000)))
  const sum = units.reduce((a, b) => a + b, 0n)
  if (sum === 0n) return weights.map(() => '0')
  const parts = units.map((unit) => (total * unit) / sum)
  const rest = total - parts.reduce((a, b) => a + b, 0n)
  parts[parts.length - 1] += rest
  return parts.map(String)
}

export function startPurchase(family: Family, purchase: Purchase): Family {
  if (family.purchases.some((item) => item.signature === purchase.signature)) return family
  return {
    ...updateChores(family, purchase.choreIds, (chore) => ({ ...chore, status: 'paying' })),
    purchases: [...family.purchases, purchase],
  }
}

function payChores(family: Family, choreIds: string[], rawAmount: string, slice: Omit<Slice, 'rawAmount'>): Family {
  const chores = choreIds.flatMap((id) => family.chores.find((chore) => chore.id === id) ?? [])
  const amounts = chores.map((chore) => chore.amount)
  const total = amounts.reduce((a, b) => a + b, 0)
  const parts = splitRaw(rawAmount, amounts)
  return updateChores(family, choreIds, (chore) => {
    const index = chores.indexOf(chore)
    const usd = total ? (slice.usd * chore.amount) / total : 0
    return { ...chore, status: 'paid', slice: { ...slice, usd, rawAmount: parts[index] } }
  })
}

/** The chain confirmed the purchase: hand each chore its share of what arrived. */
export function settlePurchase(
  family: Family,
  signature: string,
  result: { rawAmount: string; transactionId: string },
  now: number,
): Family {
  const purchase = family.purchases.find((item) => item.signature === signature)
  if (!purchase) return family
  const paid = payChores(family, purchase.choreIds, result.rawAmount, {
    usd: purchase.usd,
    paidAt: now,
    practice: false,
    transactionId: result.transactionId,
  })
  return { ...paid, purchases: paid.purchases.filter((item) => item !== purchase) }
}

/** The purchase never happened, so its chores are waiting to be paid again. */
export function releasePurchase(family: Family, signature: string): Family {
  const purchase = family.purchases.find((item) => item.signature === signature)
  if (!purchase) return family
  const released = updateChores(family, purchase.choreIds, (chore) => ({ ...chore, status: 'approved' }))
  return { ...released, purchases: released.purchases.filter((item) => item !== purchase) }
}

export type Price = { id: string; priceUsd: number; multiplier: number }

const TOKEN_UNITS = 1e8

/** Pay chores at today's real price without buying anything. */
export function payPractice(family: Family, legs: Leg[], prices: Price[], now: number): Family {
  return legs.reduce((current, leg) => {
    const price = prices.find((item) => item.id === leg.companyId)
    if (!price || !leg.ready) return current
    const rawAmount = String(Math.floor((leg.usd / price.priceUsd / price.multiplier) * TOKEN_UNITS))
    return payChores(current, leg.choreIds, rawAmount, { usd: leg.usd, paidAt: now, practice: true })
  }, family)
}

export function sliceValueUsd(slice: Slice, price: Price): number {
  return (Number(slice.rawAmount) / TOKEN_UNITS) * price.multiplier * price.priceUsd
}

/** Companies in the order a child first earned them. It only ever grows, so colours never change. */
export function getCompanyOrder(family: Family, childId: string): string[] {
  const earned = family.chores
    .filter((chore) => chore.childId === childId && chore.companyId && chore.slice?.practice === family.practice)
    .reverse()
    .sort((a, b) => (a.slice?.paidAt ?? 0) - (b.slice?.paidAt ?? 0))
  return [...new Set(earned.flatMap((chore) => chore.companyId ?? []))]
}

export type Holding = { companyId: string; chores: Chore[]; paidUsd: number; valueUsd: number }

/** What one child owns in the current mode. Practice and real slices are never added together. */
export function getHoldings(family: Family, childId: string, prices: Price[]): Holding[] {
  const holdings = new Map<string, Holding>()
  for (const chore of family.chores) {
    if (chore.childId !== childId || !chore.slice || !chore.companyId) continue
    if (chore.slice.practice !== family.practice) continue
    const price = prices.find((item) => item.id === chore.companyId)
    const holding = holdings.get(chore.companyId) ?? {
      companyId: chore.companyId,
      chores: [],
      paidUsd: 0,
      valueUsd: 0,
    }
    holding.chores.push(chore)
    holding.paidUsd += chore.slice.usd
    // Without a price, show what was paid instead of pretending it is worth nothing.
    holding.valueUsd += price ? sliceValueUsd(chore.slice, price) : chore.slice.usd
    holdings.set(chore.companyId, holding)
  }
  return [...holdings.values()].sort((a, b) => b.valueUsd - a.valueUsd)
}
