import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import Svg, { Circle, Line, Path } from 'react-native-svg'

import { useTheme } from '@/features/shell/data-access/use-theme'
import { chartShape, describeMove, nearestPoint, type Prices, simplify } from './chart-path'
import { formatMoney } from './money'

const HEIGHT = 184
/** Enough to show the shape of a month, few enough to stay a calm line. */
const POINTS = 22
const STEP = 2

type PriceChartProps = { currency: string; days: number; name: string; prices: Prices; rate: number }

/**
 * Slide a finger along the line to read the price on any day. Let go to see the whole move again.
 * Drawn to sit on a company's block.
 */
export function PriceChart({ currency, days, name, prices: all, rate }: PriceChartProps) {
  const { blockDown, blockUp, onBlock } = useTheme()
  const colour = all[all.length - 1][1] < all[0][1] ? blockDown : blockUp
  const prices = simplify(all, POINTS)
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
    <View>
      {/* Above the line, where a finger never covers it. One height, so nothing moves. */}
      <View className="h-7 flex-row items-center justify-between px-5">
        {price ? (
          <>
            <Text className="font-bold text-lg tabular-nums text-block-foreground">
              {formatMoney(price[1] * rate, currency)}
            </Text>
            <Text className="font-normal text-sm tabular-nums text-block-foreground">{formatTime(price[0], days)}</Text>
          </>
        ) : (
          <Text className="font-normal text-sm text-block-foreground">{describeMove(prices)}</Text>
        )}
      </View>
      <GestureDetector gesture={slide}>
        <View
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          accessibilityLabel={`${name} price over ${days === 1 ? 'a day' : `${days} days`}`}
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
              <Path d={shape.area} fill={colour} fillOpacity={0.12} />
              <Path d={shape.line} fill="none" stroke={colour} strokeWidth={3} />
              {point ? (
                <>
                  <Line
                    stroke={onBlock}
                    strokeOpacity={0.4}
                    strokeWidth={1}
                    x1={point.x}
                    x2={point.x}
                    y1={0}
                    y2={HEIGHT}
                  />
                  <Circle cx={point.x} cy={point.y} fill={onBlock} r={8} />
                </>
              ) : null}
            </Svg>
          ) : null}
        </View>
      </GestureDetector>
    </View>
  )
}

/** Only as much of the date as the chart needs: the time today, the day and time this week, else the day. */
function formatTime(time: number, days: number): string {
  const clock = { hour: 'numeric', minute: '2-digit' } as const
  const date = new Date(time)
  if (days === 1) return date.toLocaleTimeString(undefined, clock)
  if (days <= 7) return date.toLocaleString(undefined, { ...clock, weekday: 'short' })
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', weekday: 'short' })
}
