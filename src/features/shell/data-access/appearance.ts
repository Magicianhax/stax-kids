import { Uniwind, useUniwind } from 'uniwind'

import { storage } from './storage'

export type Appearance = 'dark' | 'light'

const KEY = 'appearance'

/** Light unless a parent chose dark. The phone's own setting is not followed. */
export function restoreAppearance() {
  Uniwind.setTheme(storage.getString(KEY) === 'dark' ? 'dark' : 'light')
}

export function setAppearance(appearance: Appearance) {
  storage.set(KEY, appearance)
  Uniwind.setTheme(appearance)
}

export function useAppearance(): Appearance {
  return useUniwind().theme === 'dark' ? 'dark' : 'light'
}
