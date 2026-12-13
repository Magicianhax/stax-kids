import '../global.css'

import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold'
import { HankenGrotesk_500Medium } from '@expo-google-fonts/hanken-grotesk/500Medium'
import { HankenGrotesk_700Bold } from '@expo-google-fonts/hanken-grotesk/700Bold'
import { useFonts } from 'expo-font'
import * as Notifications from 'expo-notifications'
import { router, Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'

import { AppProviders } from '@/features/core/data-access/app-providers'
import { useSettlePurchases } from '@/features/payday/use-payday'
import { useTheme } from '@/features/shell/data-access/use-theme'

void SplashScreen.preventAutoHideAsync()

export default function Layout() {
  const [loaded, error] = useFonts({ Fraunces_600SemiBold, HankenGrotesk_500Medium, HankenGrotesk_700Bold })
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

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(({ notification }) => {
      if (notification.request.content.data?.url === '/parent/payday') router.push('/parent/payday')
    })
    return () => subscription.remove()
  }, [])

  return <Stack screenOptions={{ contentStyle: { backgroundColor: background }, headerShown: false }} />
}
