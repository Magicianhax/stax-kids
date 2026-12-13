import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'

import type { Holding } from '@/features/family/family'
import type { Company } from '@/features/market/api'
import { formatMoney } from '@/features/market/money'
import { Logo } from '@/features/market/ui'

const SHADES = ['#2c5f47', '#37765a', '#2f6f69', '#3d7f60', '#28564f']
const WAVE = 14
const OVERLAP = 8

/** The Stax mark, made of what the child owns: one wavy layer per company, thicker when worth more. */
export function SavingsStack(props: { companies: Company[]; currency: string; holdings: Holding[]; rate: number }) {
  const [width, setWidth] = useState(0)
  const total = props.holdings.reduce((sum, holding) => sum + holding.valueUsd, 0)
  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width
        ? props.holdings.map((holding, i) => {
            const company = props.companies.find((item) => item.id === holding.companyId)
            const height = 84 + Math.round((total ? holding.valueUsd / total : 0) * 72)
            const value = formatMoney(holding.valueUsd * props.rate, props.currency)
            const name = company?.name ?? holding.companyId
            return (
              <Pressable
                accessibilityLabel={`${name}, ${value}`}
                accessibilityRole="button"
                className="active:opacity-90"
                key={holding.companyId}
                onPress={() => router.push({ pathname: '/company/[id]', params: { id: holding.companyId } })}
                style={{ height, marginTop: i ? -OVERLAP : 0 }}
              >
                <Svg height={height} style={{ position: 'absolute' }} width={width}>
                  <Path d={layer(width, height)} fill={SHADES[i % SHADES.length]} />
                </Svg>
                <View className="flex-1 flex-row items-center gap-3 px-5">
                  <Logo name={name} size={44} uri={company?.image} />
                  <Text className="flex-1 font-semibold text-lg text-[#f7faf5]" numberOfLines={1}>
                    {name}
                  </Text>
                  <Text className="font-display text-xl tabular-nums text-[#f7faf5]">{value}</Text>
                </View>
              </Pressable>
            )
          })
        : null}
    </View>
  )
}

function layer(width: number, height: number): string {
  const r = 22
  const bottom = height - WAVE
  const mid = width / 2
  return [
    `M0 ${WAVE + r}Q0 ${WAVE} ${r} ${WAVE}`,
    `C${mid * 0.7} ${WAVE} ${mid * 0.9} 0 ${mid * 1.4} 0`,
    `L${width - r} 0Q${width} 0 ${width} ${r}`,
    `L${width} ${bottom - r}Q${width} ${bottom} ${width - r} ${bottom}`,
    `L${mid * 1.4} ${bottom}C${mid * 0.9} ${bottom} ${mid * 0.7} ${height} ${r} ${height}`,
    `Q0 ${height} 0 ${height - r}Z`,
  ].join('')
}
