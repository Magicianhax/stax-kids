import { router } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'

import { getCompanyOrder, type Holding } from '@/features/family/family'
import { useActiveChild, useFamily } from '@/features/family/family-store'
import type { Company } from '@/features/market/api'
import { formatMoney, formatPercent } from '@/features/market/money'
import { Logo } from '@/features/market/ui'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { Press } from '@/features/shell/ui/press'
import { layoutBlocks } from './block-layout'

/** A company keeps one colour for a child, from the order they earned them in. */
export function useCompanyColour() {
  const { blocks } = useTheme()
  const family = useFamily()
  const child = useActiveChild()
  const order = child ? getCompanyOrder(family, child.id) : []
  return (companyId: string) => {
    const index = order.indexOf(companyId)
    return blocks[(index < 0 ? order.length : index) % blocks.length]
  }
}

type CompanyBlocksProps = { companies: Company[]; currency: string; holdings: Holding[]; rate: number }

/** Everything the child owns. The more a company is worth to them, the more of the screen it takes. */
export function CompanyBlocks({ companies, currency, holdings, rate }: CompanyBlocksProps) {
  const colourOf = useCompanyColour()
  const [width, setWidth] = useState(0)
  const layout = width
    ? layoutBlocks(
        holdings.map((holding) => holding.valueUsd),
        width,
      )
    : undefined

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={{ height: layout?.height }}>
      {layout?.blocks.map((block, i) => {
        const holding = holdings[i]
        const company = companies.find((item) => item.id === holding.companyId)
        const name = company?.name ?? holding.companyId
        const value = formatMoney(holding.valueUsd * rate, currency)
        const move = formatPercent((holding.valueUsd / holding.paidUsd - 1) * 100)
        const isLarge = block.width > 240 && block.height > 120
        const hasRoomForName = block.width > 150
        return (
          <Animated.View
            entering={FadeIn.duration(200).delay(i * 50)}
            key={holding.companyId}
            style={{ height: block.height, left: block.x, position: 'absolute', top: block.y, width: block.width }}
          >
            <Press
              accessibilityLabel={`${name}, ${value}, ${move}`}
              accessibilityRole="button"
              className="flex-1 justify-between rounded-3xl"
              onPress={() => router.push({ pathname: '/company/[id]', params: { id: holding.companyId } })}
              style={{ flex: 1 }}
              tint={{ backgroundColor: colourOf(holding.companyId), padding: isLarge ? 16 : 12 }}
            >
              <View className="flex-row items-center gap-2.5">
                <Logo company={company} size={isLarge ? 32 : 28} />
                {hasRoomForName ? (
                  <Text
                    className={`shrink font-semibold text-block-foreground ${isLarge ? 'text-lg' : 'text-base'}`}
                    numberOfLines={1}
                  >
                    {name}
                  </Text>
                ) : null}
              </View>
              <View className={hasRoomForName ? 'flex-row items-end justify-between gap-2' : 'gap-0.5'}>
                <Text
                  adjustsFontSizeToFit
                  className={`shrink font-bold tabular-nums tracking-tight text-block-foreground ${
                    isLarge ? 'text-5xl' : hasRoomForName ? 'text-3xl' : 'text-2xl'
                  }`}
                  numberOfLines={1}
                >
                  {value}
                </Text>
                <Text
                  className={`font-semibold tabular-nums ${isLarge ? 'text-base' : 'text-sm'} ${
                    holding.valueUsd < holding.paidUsd ? 'text-block-down' : 'text-block-up'
                  }`}
                >
                  {move}
                </Text>
              </View>
            </Press>
          </Animated.View>
        )
      })}
    </View>
  )
}
