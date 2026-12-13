import { useCSSVariable, useUniwind } from 'uniwind'

const TOKENS = [
  'accent',
  'accent-foreground',
  'background',
  'block-down',
  'block-foreground',
  'block-up',
  'danger',
  'foreground',
  'muted',
] as const
const BLOCKS = [1, 2, 3, 4, 5, 6].map((n) => `--color-block-${n}`)

/** Colours from global.css, for icons and drawings that need a value instead of a class. */
export function useTheme() {
  const { theme } = useUniwind()
  const values = useCSSVariable(TOKENS.map((token) => `--color-${token}`))
  const blocks = useCSSVariable(BLOCKS)
  const [accent, onAccent, background, blockDown, onBlock, blockUp, danger, foreground, muted] = values.map(String)
  return {
    accent,
    background,
    blockDown,
    blockUp,
    blocks: blocks.map(String),
    danger,
    foreground,
    isDark: theme === 'dark',
    muted,
    onAccent,
    onBlock,
  }
}
