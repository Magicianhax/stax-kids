import { Image } from 'expo-image'
import { useState } from 'react'
import { Linking, Text, View } from 'react-native'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'

import { useTheme } from '@/features/shell/data-access/use-theme'
import type { Company } from './api'
import { chartPaths } from './chart-path'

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

export function PriceChart({ label, prices }: { label: string; prices: [number, number][] }) {
  const { accent } = useTheme()
  const [width, setWidth] = useState(0)
  const height = 180
  const paths = width ? chartPaths(prices, width, height) : undefined
  return (
    <View
      accessibilityLabel={label}
      accessibilityRole="image"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ height }}
    >
      {paths ? (
        <Svg height={height} width={width}>
          <Defs>
            <LinearGradient id="fade" x1="0" x2="0" y1="0" y2="1">
              <Stop offset="0" stopColor={accent} stopOpacity={0.16} />
              <Stop offset="1" stopColor={accent} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={paths.area} fill="url(#fade)" />
          <Path d={paths.line} fill="none" stroke={accent} strokeLinejoin="round" strokeWidth={2} />
        </Svg>
      ) : null}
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
