import type { Child, Chore, Family } from './family'

/** What makes a child's corner of the app theirs: looks, streaks, badges and goals. Pure functions only. */

export const AVATARS = [
  'cat',
  'dog',
  'panda',
  'koala',
  'owl',
  'penguin',
  'rabbit',
  'unicorn',
  'turtle',
  'dolphin',
  'ladybug',
  'teddy-bear',
  'rocket-launch',
  'robot-happy',
  'alien',
  'ninja',
] as const
export type Avatar = (typeof AVATARS)[number]

export const COLOURS = [1, 2, 3, 4, 5, 6] as const
export type Colour = (typeof COLOURS)[number]

export type Goal = { title: string; amount: number }

/** Brothers and sisters start out looking different. */
export function defaultLook(index: number): { avatar: Avatar; colour: Colour } {
  return { avatar: AVATARS[index % AVATARS.length], colour: COLOURS[index % COLOURS.length] }
}

export function updateChild(family: Family, id: string, change: Partial<Omit<Child, 'id'>>): Family {
  return { ...family, children: family.children.map((child) => (child.id === id ? { ...child, ...change } : child)) }
}

/** How much of a goal is saved, from 0 to 1. */
export function goalProgress(goal: Goal, saved: number): number {
  return goal.amount > 0 ? Math.min(Math.max(saved / goal.amount, 0), 1) : 0
}

const isApproved = (chore: Chore) => ['approved', 'paying', 'paid'].includes(chore.status)

/** A whole number for each day on the phone's own calendar, so a streak never breaks when clocks change. */
function dayNumber(time: number): number {
  const date = new Date(time)
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
}

/** Days in a row with a finished chore. Today still counts as open, so a streak lasts until tomorrow. */
export function getStreak(family: Family, childId: string, now: number): { current: number; best: number } {
  const done = family.chores.filter((chore) => chore.childId === childId && chore.doneAt !== undefined)
  const days = [...new Set(done.map((chore) => dayNumber(chore.doneAt!)))].sort((a, b) => a - b)
  let best = 0
  let run = 0
  days.forEach((day, i) => {
    run = i && day === days[i - 1] + 1 ? run + 1 : 1
    best = Math.max(best, run)
  })
  const last = days[days.length - 1]
  return { best, current: last !== undefined && dayNumber(now) - last <= 1 ? run : 0 }
}

export type Badge = { icon: string; title: string; earned: boolean }

export function getBadges(family: Family, childId: string, saved: number, now: number): Badge[] {
  const child = family.children.find((item) => item.id === childId)
  const approved = family.chores.filter((chore) => chore.childId === childId && isApproved(chore)).length
  const owned = family.chores.filter(
    (chore) => chore.childId === childId && chore.slice?.practice === family.practice && chore.companyId,
  )
  const companies = new Set(owned.map((chore) => chore.companyId)).size
  const { best } = getStreak(family, childId, now)
  return [
    { icon: 'star', title: 'First chore', earned: approved >= 1 },
    { icon: 'domain', title: 'First company', earned: companies >= 1 },
    { icon: 'fire', title: '3 days in a row', earned: best >= 3 },
    { icon: 'medal', title: '10 chores', earned: approved >= 10 },
    { icon: 'briefcase-check', title: '5 companies', earned: companies >= 5 },
    { icon: 'calendar-check', title: '7 days in a row', earned: best >= 7 },
    { icon: 'trophy', title: '50 chores', earned: approved >= 50 },
    {
      icon: 'flag-checkered',
      title: 'Goal reached',
      earned: Boolean(child?.goal && goalProgress(child.goal, saved) >= 1),
    },
    { icon: 'crown', title: '10 companies', earned: companies >= 10 },
  ]
}

/** Paid chores the child has not been shown yet. */
export function getUncelebrated(family: Family, childId: string): Chore[] {
  const child = family.children.find((item) => item.id === childId)
  return family.chores.filter(
    (chore) =>
      chore.childId === childId &&
      chore.slice?.practice === family.practice &&
      chore.slice.paidAt > (child?.celebratedAt ?? 0),
  )
}
