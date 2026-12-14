import { choreIcon } from './chore-icon'
import type { Chore, Family } from './family'
import { getBadges } from './profile'

export type News = { icon: string; title: string; note?: string; isBad?: boolean }

/** What to tell the family after a change. One place, so no action can forget to say something. */
export function getNews(before: Family, after: Family, now: number): News[] {
  const news: News[] = []
  const nameOf = (childId: string) => after.children.find((child) => child.id === childId)?.name ?? ''
  const old = new Map(before.chores.map((chore) => [chore.id, chore]))
  const became = (from: Chore['status'][], to: Chore['status']) =>
    after.chores.filter((chore) => chore.status === to && from.includes(old.get(chore.id)?.status ?? 'paid'))

  for (const child of after.children) {
    const was = before.children.find((item) => item.id === child.id)
    if (!was) {
      // The first child starts the app, and needs no message.
      if (before.children.length) news.push({ icon: 'account-plus', title: `${child.name} joined` })
    } else if (child.goal && (child.goal.title !== was.goal?.title || child.goal.amount !== was.goal.amount)) {
      news.push({ icon: 'flag', note: child.goal.title, title: 'New goal' })
    }
  }

  for (const chore of after.chores) {
    // A repeating chore comes back by itself, which is not news.
    const isRepeat = after.chores.some((item) => item.status === 'approved' && old.get(item.id)?.status === 'review')
    if (!old.has(chore.id) && !isRepeat) {
      news.push({ icon: choreIcon(chore.title), note: chore.title, title: `New chore for ${nameOf(chore.childId)}` })
    }
  }
  for (const chore of became(['todo'], 'review')) {
    news.push({ icon: choreIcon(chore.title), note: chore.title, title: `${nameOf(chore.childId)} finished a chore` })
  }
  for (const chore of became(['review'], 'todo')) {
    news.push({ icon: 'undo-variant', note: chore.title, title: 'Not done yet' })
  }
  for (const chore of became(['review'], 'approved')) {
    news.push({ icon: 'check-bold', note: chore.title, title: 'Chore approved' })
  }

  const paid = became(['approved', 'paying'], 'paid').length
  if (paid) news.push({ icon: 'cash', note: paid === 1 ? '1 chore paid' : `${paid} chores paid`, title: 'Payday done' })
  if (became(['paying'], 'approved').length) {
    news.push({ icon: 'alert', isBad: true, note: 'No money was spent on it.', title: 'A payday did not go through' })
  }

  for (const child of after.children) {
    if (!before.children.some((item) => item.id === child.id)) continue
    // Reaching a goal depends on prices as well, so it is celebrated where prices are known.
    const had = new Set(getBadges(before, child.id, 0, now).flatMap((badge) => (badge.earned ? badge.title : [])))
    for (const badge of getBadges(after, child.id, 0, now)) {
      const isNew = badge.earned && !had.has(badge.title) && before.practice === after.practice
      if (isNew) news.push({ icon: badge.icon, note: badge.title, title: `New badge for ${child.name}` })
    }
  }
  return news
}
