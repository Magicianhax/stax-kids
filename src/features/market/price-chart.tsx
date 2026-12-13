import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg'

import { useTheme } from '@/features/shell/data-access/use-theme'
import { chartShape, describeMove, nearestPoint, type Prices } from './chart-path'
import { formatMoney } from './money'

const HEIGHT = 180
const STEP = 5

type PriceChartProps = { currency: string; days: number; name: string; prices: Prices; rate: number }

/** Slide a finger along the line to read the price on any day. Let go to see the whole move again. */
export function PriceChart({ currency, days, name, prices, rate }: PriceChartProps) {
  const { accent, background, muted } = useTheme()
  const [width, setWidth] = useState(0)
  const [selected, setSelected] = useState<number>()
  const shape = width ? chartShape(prices, width, HEIGHT) : undefined
  const point = selected === undefined ? undefined : shape?.points[selected]
  const price = selected === undefined ? undefined : prices[selected]

  const follow = ({ x }: { x: number }) => {
    if (shape) setSelected(nearestPoint(shape.points, x))
  }
  // Sideways follows the line. Up and down still scrolls the page.
  const slide = usePanGesture({
    activeOffsetX: [-4, 4],
    failOffsetY: [-12, 12],
    onActivate: (event) => {
      void Haptics.selectionAsync()
      follow(event)
    },
    onDeactivate: () => setSelected(undefined),
    onUpdate: follow,
    runOnJS: true,
  })

  const reading = price ? `${formatMoney(price[1] * rate, currency)}, ${formatTime(price[0], days)}` : undefined

  return (
    <View className="gap-3">
      {/* Above the line, where a finger never covers it. One height, so nothing moves. */}
      <View className="h-6 flex-row items-center justify-between px-1">
        {price ? (
          <>
            <Text className="font-semibold text-base tabular-nums text-foreground">
              {formatMoney(price[1] * rate, currency)}
            </Text>
            <Text className="font-normal text-sm tabular-nums text-muted">{formatTime(price[0], days)}</Text>
          </>
        ) : (
          <Text className="font-normal text-sm text-muted">{describeMove(prices)}</Text>
        )}
      </View>
      <GestureDetector gesture={slide}>
        <View
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          accessibilityLabel={`${name} price over ${days} days`}
          accessibilityRole="adjustable"
          accessibilityValue={{ text: reading ?? describeMove(prices) }}
          onAccessibilityAction={({ nativeEvent }) => {
            const from = selected ?? prices.length - 1
            const to = from + (nativeEvent.actionName === 'increment' ? STEP : -STEP)
            setSelected(Math.min(Math.max(to, 0), prices.length - 1))
          }}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          style={{ height: HEIGHT }}
        >
          {shape ? (
            <Svg height={HEIGHT} width={width}>
              <Defs>
                <LinearGradient id="fade" x1="0" x2="0" y1="0" y2="1">
                  <Stop offset="0" stopColor={accent} stopOpacity={0.16} />
                  <Stop offset="1" stopColor={accent} stopOpacity={0} />
                </LinearGradient>
              </Defs>
              <Path d={shape.area} fill="url(#fade)" />
              <Path d={shape.line} fill="none" stroke={accent} strokeLinejoin="round" strokeWidth={2} />
              {point ? (
                <>
                  <Line stroke={muted} strokeWidth={1} x1={point.x} x2={point.x} y1={0} y2={HEIGHT} />
                  <Circle cx={point.x} cy={point.y} fill={accent} r={6} stroke={background} strokeWidth={3} />
                </>
              ) : null}
            </Svg>
          ) : null}
        </View>
      </GestureDetector>
    </View>
  )
}

/** A week is short enough for the hour to matter. Longer than that, the day is enough. */
function formatTime(time: number, days: number): string {
  return new Date(time).toLocaleString(
    undefined,
    days <= 7
      ? { hour: 'numeric', minute: '2-digit', weekday: 'short' }
      : { day: 'numeric', month: 'short', weekday: 'short' },
  )
}
