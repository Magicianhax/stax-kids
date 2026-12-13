import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native'

import { getHoldings } from '@/features/family/family'
import { useActiveChild, useFamily } from '@/features/family/family-store'
import { Change, PracticeTag } from '@/features/family/home-screen'
import { formatMoney } from '@/features/market/money'
import { Attribution, Logo, PriceChart } from '@/features/market/ui'
import { describeMove } from '@/features/market/chart-path'
import { useChart, useMarket } from '@/features/market/use-market'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { Body, Button, Choice, Heading, Screen } from '@/features/shell/ui/kit'

export default function CompanyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { accent } = useTheme()
  const state = useFamily()
  const child = useActiveChild()
  const { companies, currency, rate } = useMarket()
  const [days, setDays] = useState(30)
  const chart = useChart(id, days)
  const company = companies.find((item) => item.id === id)
  const holding = child ? getHoldings(state, child.id, companies).find((item) => item.companyId === id) : undefined

  return (
    <Screen back title={company?.name}>
      <View className="flex-row items-center gap-4">
        <Logo name={company?.name ?? ''} size={64} uri={company?.image} />
        <Body className="flex-1 text-lg">{company?.about}</Body>
      </View>

      {holding && rate !== undefined ? (
        <View className="gap-1">
          {state.practice ? <PracticeTag /> : null}
          <Text className="font-display text-5xl tabular-nums text-foreground">
            {formatMoney(holding.valueUsd * rate, currency)}
          </Text>
          <Change amount={(holding.valueUsd - holding.paidUsd) * rate} currency={currency} />
        </View>
      ) : null}

      <View className="gap-4">
        {chart.data ? (
          <>
            <PriceChart label={`${company?.name} price over ${days} days`} prices={chart.data.prices} />
            <Body className="text-muted">{describeMove(chart.data.prices)}</Body>
          </>
        ) : chart.error ? (
          <Button icon="refresh" loading={chart.isFetching} onPress={() => void chart.refetch()} variant="quiet">
            Load the chart
          </Button>
        ) : (
          <View className="h-45 items-center justify-center">
            <ActivityIndicator color={accent} />
          </View>
        )}
        <Choice
          onChange={setDays}
          options={[
            { label: 'Week', value: 7 },
            { label: 'Month', value: 30 },
            { label: '3 months', value: 90 },
          ]}
          value={days}
        />
      </View>

      {holding && rate !== undefined ? (
        <View className="gap-3">
          <Heading>Earned with</Heading>
          {holding.chores.map(({ id: choreId, slice, title }) => {
            const transactionId = slice?.transactionId
            return (
              <Pressable
                accessibilityRole={transactionId ? 'link' : undefined}
                className="min-h-12 flex-row items-center gap-3"
                disabled={!transactionId}
                key={choreId}
                onPress={() => void Linking.openURL(`https://solscan.io/tx/${transactionId}`)}
              >
                <Body className={transactionId ? 'flex-1 underline' : 'flex-1'}>{title}</Body>
                <Body className="text-muted">{formatMoney((slice?.usd ?? 0) * rate, currency)}</Body>
              </Pressable>
            )
          })}
        </View>
      ) : null}
      <Attribution />
    </Screen>
  )
}
