import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { type AppIdentity, createSolanaMainnet, MobileWalletProvider } from '@wallet-ui/react-native-kit'
import { StatusBar } from 'expo-status-bar'
import { HeroUINativeProvider } from 'heroui-native/provider'
import type { ReactNode } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'

import { useTheme } from '@/features/shell/data-access/use-theme'

const identity: AppIdentity = { icon: 'icon-192.png', name: 'Stax Kids', uri: 'https://www.stax.best' }
const queryClient = new QueryClient()

// The server does all chain reads. The wallet only needs to know this is mainnet, where the stocks are.
const cluster = createSolanaMainnet({ url: 'https://api.mainnet-beta.solana.com' })

export function AppProviders({ children }: { children: ReactNode }) {
  const { isDark } = useTheme()
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HeroUINativeProvider config={{ devInfo: { stylingPrinciples: false } }}>
        <QueryClientProvider client={queryClient}>
          <MobileWalletProvider cluster={cluster} identity={identity}>
            {children}
            <StatusBar style={isDark ? 'light' : 'dark'} />
          </MobileWalletProvider>
        </QueryClientProvider>
      </HeroUINativeProvider>
    </GestureHandlerRootView>
  )
}
