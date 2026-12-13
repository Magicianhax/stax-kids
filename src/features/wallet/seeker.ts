import { SeekerConnect, SeekerConnectButton, SeekerConnectError } from '@solana-mobile/seeker-connect-react-native'

import { identity } from './identity'

export { SeekerConnectButton }

let configured: Promise<void> | undefined

/** The Seeker Connect client, configured on first use. */
export async function getSeeker() {
  configured ??= SeekerConnect.configure({ identity }).catch((error: unknown) => {
    configured = undefined
    throw error
  })
  await configured
  return SeekerConnect
}

/** Seeker Connect draws its own dialog for these, so the app must not show a second message. */
export function isShownBySeeker(error: unknown): boolean {
  return (
    error instanceof SeekerConnectError && !['invalid-argument', 'no-activity', 'not-configured'].includes(error.code)
  )
}
