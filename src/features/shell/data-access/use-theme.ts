import { useCSSVariable, useUniwind } from 'uniwind'

const TOKENS = ['accent', 'accent-foreground', 'background', 'card', 'danger', 'foreground', 'muted'] as const
const LAYERS = ['--color-layer-1', '--color-layer-2', '--color-layer-3']

/** Colours from global.css, for icons and drawings that need a value instead of a class. */
export function useTheme() {
  const { theme } = useUniwind()
  const values = useCSSVariable(TOKENS.map((token) => `--color-${token}`))
  const layers = useCSSVariable(LAYERS)
  const [accent, onAccent, background, card, danger, foreground, muted] = values.map(String)
  return {
    accent,
    onAccent,
    background,
    card,
    danger,
    foreground,
    isDark: theme === 'dark',
    layers: layers.map(String),
    muted,
  }
}
