import glyphs from '@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json'
import { describe, expect, it } from 'vitest'

import { choreIcon, IDEAS } from './chore-icon'
import { addChild, addChore, approveChore, emptyFamily, type Family, sendBack, submitChore } from './family'
import { AVATARS, getBadges, getStreak, getUncelebrated, goalProgress, updateChild } from './profile'

const noon = (day: number) => new Date(2026, 2, day, 12).getTime()

/** A family whose child finished one chore on each of these days. */
function doneOn(...days: number[]): Family {
  let family = addChild(emptyFamily, { id: 'kid', name: 'Zara' })
  days.forEach((day, i) => {
    const id = `chore-${i}`
    family = addChore(family, { id, childId: 'kid', title: 'Bed', amount: 1, repeats: false, createdAt: noon(day) })
    family = submitChore(family, id, 'apple-xstock', undefined, noon(day))
    family = approveChore(family, id, 'next', noon(day))
  })
  return family
}

describe('streaks', () => {
  it('counts days in a row, once per day, across a clock change', () => {
    expect(getStreak(doneOn(27, 28, 28, 29, 30), 'kid', noon(30))).toEqual({ best: 4, current: 4 })
  })

  it('lasts until the end of the next day', () => {
    expect(getStreak(doneOn(1, 2), 'kid', noon(3)).current).toBe(2)
    expect(getStreak(doneOn(1, 2), 'kid', noon(4))).toEqual({ best: 2, current: 0 })
  })

  it('forgets a chore that was sent back', () => {
    let family = addChore(doneOn(), { id: 'a', childId: 'kid', title: 'Bed', amount: 1, repeats: false, createdAt: 0 })
    family = submitChore(family, 'a', 'apple-xstock', undefined, noon(1))
    expect(getStreak(family, 'kid', noon(1)).current).toBe(1)
    expect(getStreak(sendBack(family, 'a'), 'kid', noon(1)).current).toBe(0)
  })
})

describe('badges', () => {
  const earned = (family: Family, saved = 0) =>
    getBadges(family, 'kid', saved, noon(30))
      .filter((badge) => badge.earned)
      .map((badge) => badge.title)

  it('starts with none and earns them from real chores', () => {
    expect(earned(doneOn())).toEqual([])
    expect(earned(doneOn(1, 2, 3))).toEqual(['First chore', '3 days in a row'])
  })

  it('needs the whole goal', () => {
    const family = updateChild(doneOn(), 'kid', { goal: { amount: 50, title: 'Bike' } })
    expect(earned(family, 49.99)).toEqual([])
    expect(earned(family, 50)).toEqual(['Goal reached'])
    expect(goalProgress({ amount: 50, title: 'Bike' }, 25)).toBe(0.5)
    expect(goalProgress({ amount: 50, title: 'Bike' }, 80)).toBe(1)
  })
})

it('celebrates each payday once', () => {
  const family = doneOn(1)
  const slice = { paidAt: 100, practice: true, rawAmount: '1', usd: 1 }
  const paid = { ...family, chores: family.chores.map((chore) => ({ ...chore, slice })) }
  expect(getUncelebrated(paid, 'kid')).toHaveLength(1)
  expect(getUncelebrated(updateChild(paid, 'kid', { celebratedAt: 100 }), 'kid')).toEqual([])
})

describe('icons', () => {
  it('knows an icon for what parents type', () => {
    expect(['Walk the dog', 'VACUUM the hall', 'Brush teeth', 'Clean your room', 'Be kind'].map(choreIcon)).toEqual([
      'paw',
      'broom',
      'tooth',
      'broom',
      'star-four-points',
    ])
  })

  it('only uses icons that exist', () => {
    const badges = getBadges(doneOn(), 'kid', 0, 0).map((badge) => badge.icon)
    const typed = ['bed', 'dish', 'table', 'pet', 'bin', 'laundry', 'plant', 'read', 'study', 'cook', 'car', 'shop']
    const more = ['tooth', 'bath', 'piano', 'baby', 'mop', '?']
    const names = [...AVATARS, ...badges, ...IDEAS.map((idea) => idea.icon), ...[...typed, ...more].map(choreIcon)]
    expect(names.filter((name) => !(name in glyphs))).toEqual([])
  })
})
