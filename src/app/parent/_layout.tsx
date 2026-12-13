import * as LocalAuthentication from 'expo-local-authentication'
import { router, Stack } from 'expo-router'
import { useEffect, useState } from 'react'

import { useTheme } from '@/features/shell/data-access/use-theme'

/** Asks for the phone's own lock each time a parent comes in. Leaving locks it again. */
export default function ParentLayout() {
  const { background } = useTheme()
  const [unlocked, setUnlocked] = useState(false)

  useEffect(() => {
    let left = false
    void (async () => {
      const level = await LocalAuthentication.getEnrolledLevelAsync()
      // A phone without any lock has nothing to ask for.
      const open =
        level === LocalAuthentication.SecurityLevel.NONE ||
        (await LocalAuthentication.authenticateAsync({ promptMessage: 'Parents only' })).success
      if (left) return
      if (open) setUnlocked(true)
      else if (router.canGoBack()) router.back()
      else router.replace('/')
    })()
    return () => {
      left = true
    }
  }, [])

  return unlocked ? (
    <Stack screenOptions={{ contentStyle: { backgroundColor: background }, headerShown: false }} />
  ) : null
}
