// The browser preview has no Seeker wallet. Screens fall back to the ordinary connect button.
import type { SeekerConnect } from '@solana-mobile/seeker-connect-react-native'

export function SeekerConnectButton() {
  return null
}

export async function getSeeker(): Promise<typeof SeekerConnect> {
  throw new Error('Seeker Connect needs Android.')
}

export function isShownBySeeker() {
  return false
}
