import { useStore } from '@nanostores/react'
import { randomUUID } from 'expo-crypto'
import { atom } from 'nanostores'

import { storage } from '@/features/shell/data-access/storage'
import * as rules from './family'
import { deletePhoto } from './photo'
import { defaultLook, updateChild } from './profile'

const KEY = 'family'

function load(): rules.Family {
  const saved = storage.getString(KEY)
  return saved ? { ...rules.emptyFamily, ...(JSON.parse(saved) as rules.Family) } : rules.emptyFamily
}

const $family = atom(load())

type Listener = (before: rules.Family, after: rules.Family) => void
const listeners = new Set<Listener>()

/** Hears about everything that happens in the family, but not about a whole family being replaced. */
export function onFamilyChange(listener: Listener) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

function save(next: rules.Family) {
  storage.set(KEY, JSON.stringify(next))
  $family.set(next)
}

/** Saved before anyone can see the change, so a crash never loses a signed purchase. */
function update(change: (family: rules.Family) => rules.Family) {
  const before = $family.get()
  const next = change(before)
  if (next === before) return
  save(next)
  listeners.forEach((listener) => listener(before, next))
}

function photoOf(id: string) {
  return $family.get().chores.find((chore) => chore.id === id)?.photoUri
}

export const family = {
  get: () => $family.get(),
  /** Takes over a saved family. It has no photos, so the ones still waiting on this phone are kept. */
  replace(next: rules.Family) {
    const photos = new Map($family.get().chores.map((chore) => [chore.id, chore.photoUri]))
    const chores = next.chores.map((chore) =>
      chore.status === 'review' ? { ...chore, photoUri: photos.get(chore.id) } : chore,
    )
    const kept = new Set(chores.map((chore) => chore.photoUri))
    save({ ...rules.emptyFamily, ...next, chores })
    photos.forEach((uri) => kept.has(uri) || deletePhoto(uri))
  },

  setUp(name: string, currency: string, practice: boolean) {
    update((current) =>
      rules.addChild({ ...current, currency, practice }, { id: randomUUID(), name, ...defaultLook(0) }),
    )
  },
  addChild(name: string) {
    update((current) => rules.addChild(current, { id: randomUUID(), name, ...defaultLook(current.children.length) }))
  },
  updateChild(id: string, change: Partial<Omit<rules.Child, 'id'>>) {
    update((current) => updateChild(current, id, change))
  },
  selectChild(id: string) {
    update((current) => ({ ...current, activeChildId: id }))
  },
  setPractice(practice: boolean) {
    update((current) => ({ ...current, practice }))
  },

  addChore(chore: Pick<rules.Chore, 'childId' | 'title' | 'amount' | 'repeats'>) {
    update((current) => rules.addChore(current, { ...chore, id: randomUUID(), createdAt: Date.now() }))
  },
  removeChore(id: string) {
    update((current) => rules.removeChore(current, id))
  },
  submitChore(id: string, companyId: string, photoUri?: string) {
    update((current) => rules.submitChore(current, id, companyId, photoUri, Date.now()))
  },
  sendBack(id: string) {
    const photo = photoOf(id)
    update((current) => rules.sendBack(current, id))
    deletePhoto(photo)
  },
  approve(id: string) {
    const photo = photoOf(id)
    update((current) => rules.approveChore(current, id, randomUUID(), Date.now()))
    deletePhoto(photo)
  },

  payPractice(legs: rules.Leg[], prices: rules.Price[]) {
    update((current) => rules.payPractice(current, legs, prices, Date.now()))
  },
  startPurchases(purchases: rules.Purchase[]) {
    update((current) => purchases.reduce(rules.startPurchase, current))
  },
  settle(signature: string, result: { rawAmount: string; transactionId: string }) {
    update((current) => rules.settlePurchase(current, signature, result, Date.now()))
  },
  release(signature: string) {
    update((current) => rules.releasePurchase(current, signature))
  },
}

export function useFamily() {
  return useStore($family)
}

export function useActiveChild() {
  const { activeChildId, children } = useFamily()
  return children.find((child) => child.id === activeChildId) ?? children[0]
}
