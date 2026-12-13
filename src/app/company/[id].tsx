import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Linking, View } from 'react-native'

import { getHoldings } from '@/features/family/family'
import { useActiveChild, useFamily } from '@/features/family/family-store'
import { Change } from '@/features/family/ui/change'
import { useCompanyColour } from '@/features/family/ui/company-blocks'
import { formatMoney } from '@/features/market/money'
import { PriceChart } from '@/features/market/price-chart'
import { Attribution, Logo } from '@/features/market/ui'
import { useChart, useMarket } from '@/features/market/use-market'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { Body, Button, Figure, List, Row, Screen, Section, Segmented } from '@/features/shell/ui/kit'

export default function CompanyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { onBlock } = useTheme()
  const colourOf = useCompanyColour()
  const state = useFamily()
  const child = useActiveChild()
  const { companies, currency, rate } = useMarket()
  const [days, setDays] = useState(30)
  const chart = useChart(id, days)
  const company = companies.find((item) => item.id === id)
  const holding = child ? getHoldings(state, child.id, companies).find((item) => item.companyId === id) : undefined

  return (
    <Screen title={company?.name} titleIcon={<Logo company={company} size={24} />}>
      <View className="gap-3">
        <View className="gap-5 rounded-[32px] p-5" style={{ backgroundColor: colourOf(id) }}>
          {holding && rate !== undefined ? (
            <View className="gap-1">
              <Figure className="text-block-foreground">{formatMoney(holding.valueUsd * rate, currency)}</Figure>
              <View className="flex-row justify-between gap-3">
                <Change
                  amount={(holding.valueUsd - holding.paidUsd) * rate}
                  className="text-block-foreground"
                  currency={currency}
                />
                {state.practice ? <Body className="text-block-foreground">Practice</Body> : null}
              </View>
            </View>
          ) : null}
          {chart.data && rate !== undefined ? (
            <PriceChart
              currency={currency}
              days={days}
              key={days}
              name={company?.name ?? ''}
              prices={chart.data.prices}
              rate={rate}
            />
          ) : (
            // As tall as the chart, so the page does not jump when it arrives.
            <View className="h-64 items-center justify-center">
              {chart.error ? (
                <Button icon="refresh" loading={chart.isFetching} onPress={() => void chart.refetch()}>
                  Load the chart
                </Button>
              ) : (
                <ActivityIndicator color={onBlock} />
              )}
            </View>
          )}
        </View>
        <Segmented
          onChange={setDays}
          options={[
            { label: 'Week', value: 7 },
            { label: 'Month', value: 30 },
            { label: '3 months', value: 90 },
          ]}
          value={days}
        />
      </View>

      <Body className="px-1">{company?.about}</Body>

      {holding && rate !== undefined ? (
        <Section title="Earned with">
          <List>
            {holding.chores.map(({ id: choreId, slice, title }) => {
              const transactionId = slice?.transactionId
              return (
                <Row
                  key={choreId}
                  onPress={
                    transactionId ? () => void Linking.openURL(`https://solscan.io/tx/${transactionId}`) : undefined
                  }
                  role="link"
                  title={title}
                  value={formatMoney((slice?.usd ?? 0) * rate, currency)}
                />
              )
            })}
          </List>
        </Section>
      ) : null}
      <Attribution />
    </Screen>
  )
}
