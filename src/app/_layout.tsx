import '../global.css'

import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium'
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold'
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold'
import { useFonts } from 'expo-font'
import * as Notifications from 'expo-notifications'
import { router, Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'

import { AppProviders } from '@/features/core/data-access/app-providers'
import { useAutoSave } from '@/features/backup/use-backup'
import { useNews } from '@/features/family/ui/use-news'
import { useSettlePurchases } from '@/features/payday/use-payday'
import { restoreAppearance } from '@/features/shell/data-access/appearance'
import { useTheme } from '@/features/shell/data-access/use-theme'

void SplashScreen.preventAutoHideAsync()
// Before the first screen is drawn, so it never appears in the wrong colours.
restoreAppearance()

export default function Layout() {
  const [loaded, error] = useFonts({ Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold })
  const ready = loaded || error

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync()
  }, [ready])

  return ready ? (
    <AppProviders>
      <Screens />
    </AppProviders>
  ) : null
}

function Screens() {
  const { background } = useTheme()
  useSettlePurchases()
  useAutoSave()
  useNews()

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(({ notification }) => {
      if (notification.request.content.data?.url === '/parent/payday') router.push('/parent/payday')
    })
    return () => subscription.remove()
  }, [])

  return <Stack screenOptions={{ contentStyle: { backgroundColor: background }, headerShown: false }} />
}
