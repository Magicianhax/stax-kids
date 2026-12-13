import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Linking, View } from 'react-native'

import { getHoldings } from '@/features/family/family'
import { useActiveChild, useFamily } from '@/features/family/family-store'
import { Change } from '@/features/family/ui/balance-card'
import { formatMoney } from '@/features/market/money'
import { PriceChart } from '@/features/market/price-chart'
import { Attribution, Logo } from '@/features/market/ui'
import { useChart, useMarket } from '@/features/market/use-market'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { Body, Button, Figure, List, Row, Screen, Section, Segmented } from '@/features/shell/ui/kit'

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
    <Screen title={company?.name} titleIcon={<Logo company={company} size={24} />}>
      {holding && rate !== undefined ? (
        <View className="gap-1 px-1">
          <Figure>{formatMoney(holding.valueUsd * rate, currency)}</Figure>
          <Change amount={(holding.valueUsd - holding.paidUsd) * rate} currency={currency} />
          {state.practice ? <Body className="text-muted">Practice</Body> : null}
        </View>
      ) : null}

      <View className="gap-4">
        {chart.data && rate !== undefined ? (
          <PriceChart
            currency={currency}
            days={days}
            key={days}
            name={company?.name ?? ''}
            prices={chart.data.prices}
            rate={rate}
          />
        ) : chart.error ? (
          <Button icon="refresh" loading={chart.isFetching} onPress={() => void chart.refetch()} variant="quiet">
            Load the chart
          </Button>
        ) : (
          <View className="h-52 items-center justify-center">
            <ActivityIndicator color={accent} />
          </View>
        )}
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
