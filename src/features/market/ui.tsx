import { Image } from 'expo-image'
import { Linking, Text, View } from 'react-native'

import type { Company } from './api'

/** The token images draw a frame around the logo. Zooming in leaves only the logo. */
const LOGO_ZOOM = 1.45
/** Wider logos that would lose an edge at the usual zoom. */
const WIDE_LOGO_ZOOM: Record<string, number> = { 'nvidia-xstock': 1.32 }

export function Logo({ company, size = 44 }: { company: Company | undefined; size?: number }) {
  if (company?.id === 'sp500-xstock') {
    return (
      <View className="items-center justify-center rounded-full bg-card" style={{ height: size, width: size }}>
        <Text className="font-semibold text-card-foreground" style={{ fontSize: size * 0.34 }}>
          500
        </Text>
      </View>
    )
  }
  const scale = (company && WIDE_LOGO_ZOOM[company.id]) ?? LOGO_ZOOM
  return (
    <View className="overflow-hidden rounded-full bg-default" style={{ height: size, width: size }}>
      <Image
        accessibilityLabel={company?.name}
        source={company?.image}
        style={{ height: size, transform: [{ scale }], width: size }}
        transition={150}
      />
    </View>
  )
}

/** How far a holding moved, as a percentage. */
export function Percent({ value }: { value: number }) {
  const text = `${Math.abs(value).toFixed(1)}%`
  if (text === '0.0%') return <Text className="font-normal text-sm tabular-nums text-muted">{text}</Text>
  return (
    <Text className={`font-normal text-sm tabular-nums ${value > 0 ? 'text-accent' : 'text-danger'}`}>
      {value > 0 ? '+' : '-'}
      {text}
    </Text>
  )
}

/** Required wherever CoinGecko data is shown: https://brand.coingecko.com/resources/attribution-guide */
export function Attribution() {
  return (
    <Text className="self-center p-3 font-normal text-sm text-muted">
      Price data by{' '}
      <Text
        accessibilityRole="link"
        className="underline"
        onPress={() => void Linking.openURL('https://www.coingecko.com?utm_source=stax-kids&utm_medium=referral')}
      >
        Coingecko
      </Text>
    </Text>
  )
}
