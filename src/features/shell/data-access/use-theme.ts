import { useUniwind } from 'uniwind'

/** For places that need a colour value instead of a class, such as icons. Mirrors global.css. */
const COLORS = {
  dark: {
    accent: '#6cc09c',
    onAccent: '#11150f',
    background: '#11150f',
    danger: '#ef8f7e',
    foreground: '#eef2f0',
    muted: '#aeb6b3',
  },
  light: {
    accent: '#377a5a',
    onAccent: '#f7faf5',
    background: '#eef1e8',
    danger: '#b03f27',
    foreground: '#232a25',
    muted: '#545d52',
  },
}

export function useTheme() {
  const { theme } = useUniwind()
  const isDark = theme === 'dark'
  return { ...COLORS[isDark ? 'dark' : 'light'], isDark }
}
