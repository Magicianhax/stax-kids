import { Image } from 'expo-image'
import { useState } from 'react'
import { Linking, Text, View } from 'react-native'
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg'

import { useTheme } from '@/features/shell/data-access/use-theme'
import { chartPaths } from './chart-path'

/** The token images draw a frame around the logo. Zooming in leaves only the logo. */
const LOGO_ZOOM = 1.45

export function Logo({ name, size = 48, uri }: { name: string; size?: number; uri: string | undefined }) {
  return (
    <View className="overflow-hidden rounded-full bg-default" style={{ height: size, width: size }}>
      <Image
        accessibilityLabel={name}
        source={uri}
        style={{ height: size, transform: [{ scale: LOGO_ZOOM }], width: size }}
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
              <Stop offset="0" stopColor={accent} stopOpacity={0.28} />
              <Stop offset="1" stopColor={accent} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={paths.area} fill="url(#fade)" />
          <Path d={paths.line} fill="none" stroke={accent} strokeLinejoin="round" strokeWidth={3} />
        </Svg>
      ) : null}
    </View>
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
