import { describe, expect, it } from 'vitest'

import {
  addChild,
  addChore,
  approveChore,
  emptyFamily,
  type Family,
  payPractice,
  releasePurchase,
  sendBack,
  startPurchase,
  submitChore,
} from './family'
import { getNews } from './news'
import { updateChild } from './profile'

const zara = addChild(emptyFamily, { id: 'kid', name: 'Zara' })
const chore = { amount: 2, childId: 'kid', createdAt: 0, id: 'a', repeats: true, title: 'Walk the dog' }
const todo = addChore(zara, chore)
const review = submitChore(todo, 'a', 'apple-xstock', undefined, 0)
const approved = approveChore(review, 'a', 'b', 0)
const titles = (before: Family, after: Family) => getNews(before, after, 0).map((item) => item.title)

describe('news', () => {
  it('tells about every step of a chore, once', () => {
    expect(getNews(zara, todo, 0)).toEqual([{ icon: 'paw', note: 'Walk the dog', title: 'New chore for Zara' }])
    expect(titles(todo, review)).toEqual(['Zara finished a chore'])
    expect(titles(review, sendBack(review, 'a'))).toEqual(['Not done yet'])
    expect(titles(review, approved)).toEqual(['Chore approved', 'New badge for Zara'])
  })

  it('tells about a payday that worked, and one that did not', () => {
    const leg = { choreIds: ['a'], companyId: 'apple-xstock', ready: true, usd: 2 }
    const paid = payPractice(approved, [leg], [{ id: 'apple-xstock', multiplier: 1, priceUsd: 100 }], 1)
    expect(titles(approved, paid)).toEqual(['Payday done', 'New badge for Zara'])
    const purchase = { choreIds: ['a'], companyId: 'apple-xstock', signature: 's', startedAt: 0, usd: 2, wallet: 'w' }
    const paying = startPurchase(approved, purchase)
    expect(titles(approved, paying)).toEqual([])
    expect(getNews(paying, releasePurchase(paying, 's'), 0)).toMatchObject([{ isBad: true }])
  })

  it('stays quiet about looks, modes and the first child', () => {
    expect(titles(emptyFamily, zara)).toEqual([])
    expect(titles(approved, updateChild(approved, 'kid', { avatar: 'owl', celebratedAt: 5 }))).toEqual([])
    expect(titles(approved, { ...approved, practice: false })).toEqual([])
    expect(titles(zara, addChild(zara, { id: 'two', name: 'Omar' }))).toEqual(['Omar joined'])
    expect(titles(zara, updateChild(zara, 'kid', { goal: { amount: 5, title: 'A bike' } }))).toEqual(['New goal'])
  })
})
