import { describe, expect, it } from 'vitest'

import {
  addChild,
  addChore,
  approveChore,
  emptyFamily,
  getCompanyOrder,
  getHoldings,
  groupPayday,
  payPractice,
  releasePurchase,
  removeChore,
  sendBack,
  settlePurchase,
  splitRaw,
  startPurchase,
  submitChore,
  type Family,
} from './family'

const netflix = { id: 'netflix-xstock', priceUsd: 62.5, multiplier: 10 }
const apple = { id: 'apple-xstock', priceUsd: 250, multiplier: 1 }

function familyWith(chores: { id: string; amount: number; companyId: string; repeats?: boolean }[]): Family {
  let family = addChild(emptyFamily, { id: 'kid', name: 'Zara' })
  for (const { id, amount, companyId, repeats = false } of chores) {
    family = addChore(family, { id, childId: 'kid', title: id, amount, repeats, createdAt: 0 })
    family = submitChore(family, id, companyId, 'file://photo')
    family = approveChore(family, id, `${id}-next`, 1)
  }
  return family
}

const chore = (family: Family, id: string) => family.chores.find((item) => item.id === id)

describe('chores', () => {
  it('cannot be approved before the child finishes it', () => {
    const family = addChore(emptyFamily, {
      id: 'bed',
      childId: 'kid',
      title: 'Bed',
      amount: 2,
      repeats: false,
      createdAt: 0,
    })
    expect(approveChore(family, 'bed', 'next', 1)).toBe(family)
  })

  it('drops the photo when approved or sent back', () => {
    const approved = familyWith([{ id: 'bed', amount: 2, companyId: apple.id }])
    expect(chore(approved, 'bed')).toMatchObject({ status: 'approved', photoUri: undefined })

    let returned = addChore(emptyFamily, {
      id: 'x',
      childId: 'kid',
      title: 'x',
      amount: 1,
      repeats: false,
      createdAt: 0,
    })
    returned = sendBack(submitChore(returned, 'x', apple.id, 'file://photo'), 'x')
    expect(chore(returned, 'x')).toMatchObject({ status: 'todo', photoUri: undefined })
  })

  it('brings a repeating chore back once', () => {
    const family = familyWith([{ id: 'bed', amount: 2, companyId: apple.id, repeats: true }])
    expect(family.chores.map((item) => [item.id, item.status])).toEqual([
      ['bed-next', 'todo'],
      ['bed', 'approved'],
    ])
  })

  it('cannot be removed once it has earned money', () => {
    const family = familyWith([{ id: 'bed', amount: 2, companyId: apple.id }])
    expect(chore(removeChore(family, 'bed'), 'bed')).toBeDefined()
  })
})

describe('payday', () => {
  it('makes one purchase per company and converts the currency', () => {
    const family = familyWith([
      { id: 'a', amount: 560, companyId: netflix.id },
      { id: 'b', amount: 280, companyId: netflix.id },
      { id: 'c', amount: 100, companyId: apple.id },
    ])
    expect(groupPayday(family.chores, 280)).toEqual([
      { companyId: apple.id, choreIds: ['c'], usd: 0.36, ready: false },
      { companyId: netflix.id, choreIds: ['b', 'a'], usd: 3, ready: true },
    ])
  })

  it('splits without losing or inventing a single unit', () => {
    for (const weights of [[1, 1, 1], [0.1, 0.2, 0.7], [5], [3, 0]]) {
      const parts = splitRaw('1000000007', weights)
      expect(parts.reduce((sum, part) => sum + BigInt(part), 0n)).toBe(1_000_000_007n)
    }
  })

  it('pays a practice payday at the real price, split included', () => {
    const family = familyWith([{ id: 'a', amount: 2, companyId: netflix.id }])
    const paid = payPractice(family, groupPayday(family.chores, 1), [netflix], 5)
    const [holding] = getHoldings(paid, 'kid', [netflix])
    expect(holding.valueUsd).toBeCloseTo(2, 4)
    expect(holding.paidUsd).toBe(2)
  })
})

describe('real purchases', () => {
  const purchase = {
    signature: 'sig',
    wallet: 'w',
    companyId: apple.id,
    choreIds: ['a', 'b'],
    usd: 4,
    startedAt: 1,
  }
  const ready = familyWith([
    { id: 'a', amount: 1, companyId: apple.id },
    { id: 'b', amount: 3, companyId: apple.id },
  ])

  it('cannot be paid again while the first attempt is unknown', () => {
    const family = startPurchase(ready, purchase)
    expect(groupPayday(family.chores, 1)).toEqual([])
    expect(startPurchase(family, purchase)).toBe(family)
  })

  it('shares out what arrived, by chore value', () => {
    const family = settlePurchase(
      startPurchase(ready, purchase),
      'sig',
      { rawAmount: '1600000', transactionId: 'tx' },
      9,
    )
    expect(chore(family, 'a')?.slice).toMatchObject({
      rawAmount: '400000',
      usd: 1,
      practice: false,
      transactionId: 'tx',
    })
    expect(chore(family, 'b')?.slice).toMatchObject({ rawAmount: '1200000', usd: 3 })
    expect(family.purchases).toEqual([])
  })

  it('settles once even if the answer arrives twice', () => {
    const family = settlePurchase(
      startPurchase(ready, purchase),
      'sig',
      { rawAmount: '1600000', transactionId: 'tx' },
      9,
    )
    expect(settlePurchase(family, 'sig', { rawAmount: '1600000', transactionId: 'tx' }, 10)).toBe(family)
  })

  it('puts chores back in line when the purchase failed', () => {
    const family = releasePurchase(startPurchase(ready, purchase), 'sig')
    expect(groupPayday(family.chores, 1)).toHaveLength(1)
  })

  it('keeps the order companies were first earned in', () => {
    const pay = (family: Family, at: number) => payPractice(family, groupPayday(family.chores, 1), [netflix, apple], at)
    let family = pay(familyWith([{ id: 'a', amount: 2, companyId: netflix.id }]), 1)
    for (const [id, companyId] of [
      ['b', apple.id],
      ['c', netflix.id],
    ]) {
      family = addChore(family, { id, childId: 'kid', title: id, amount: 9, repeats: false, createdAt: 2 })
      family = pay(approveChore(submitChore(family, id, companyId), id, 'x', 2), 2)
    }
    expect(getCompanyOrder(family, 'kid')).toEqual([netflix.id, apple.id])
  })

  it('never mixes practice slices into the real jar', () => {
    const practised = payPractice(ready, groupPayday(ready.chores, 1), [apple], 5)
    expect(getHoldings(practised, 'kid', [apple])).toHaveLength(1)
    expect(getHoldings({ ...practised, practice: false }, 'kid', [apple])).toEqual([])
  })
})
