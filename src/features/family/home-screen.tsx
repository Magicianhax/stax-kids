import { router } from 'expo-router'
import { Text, View } from 'react-native'

import { formatMoney } from '@/features/market/money'
import { Attribution, Logo, Percent } from '@/features/market/ui'
import { useMarket } from '@/features/market/use-market'
import { Body, Button, Chevron, Choice, IconButton, List, Row, Screen, Section } from '@/features/shell/ui/kit'
import { type Child, type Chore, getHoldings } from './family'
import { family, useFamily } from './family-store'
import { BalanceCard } from './ui/balance-card'

const WAITING: Partial<Record<Chore['status'], string>> = {
  approved: 'Waiting for payday',
  paying: 'Being paid',
  review: 'Waiting for a grown-up',
}

/** The child's screen. */
export function HomeScreen({ child }: { child: Child }) {
  const state = useFamily()
  const { companies, currency, error, isFetching, rate, refetch } = useMarket()
  const holdings = getHoldings(state, child.id, companies)
  const open = state.chores.filter((chore) => chore.childId === child.id && chore.status !== 'paid')
  const todo = open.filter((chore) => chore.status === 'todo')
  const waiting = open.filter((chore) => chore.status !== 'todo')

  return (
    <Screen
      header={
        <View className="h-16 flex-row items-center gap-3 pl-4 pr-2">
          <View accessible={false} className="size-10 items-center justify-center rounded-full bg-default">
            <Text className="font-semibold text-base text-foreground">{child.name.slice(0, 1).toUpperCase()}</Text>
          </View>
          <Text accessibilityRole="header" className="flex-1 font-semibold text-xl text-foreground" numberOfLines={1}>
            {child.name}
          </Text>
          <IconButton icon="lock-closed-outline" label="Parents" onPress={() => router.push('/parent')} />
        </View>
      }
    >
      {state.children.length > 1 ? (
        <Choice
          onChange={family.selectChild}
          options={state.children.map((item) => ({ label: item.name, value: item.id }))}
          value={child.id}
        />
      ) : null}

      {rate === undefined && error ? (
        <View className="gap-3 rounded-2xl bg-surface p-4">
          <Body>{error.message}</Body>
          <Button icon="refresh" loading={isFetching} onPress={() => void refetch()} variant="quiet">
            Try again
          </Button>
        </View>
      ) : (
        <BalanceCard currency={currency} holdings={holdings} practice={state.practice} rate={rate} />
      )}

      {rate !== undefined && holdings.length ? (
        <Section title="Companies">
          <List>
            {holdings.map((holding) => {
              const company = companies.find((item) => item.id === holding.companyId)
              return (
                <Row
                  key={holding.companyId}
                  leading={<Logo company={company} />}
                  onPress={() => router.push({ pathname: '/company/[id]', params: { id: holding.companyId } })}
                  title={company?.name ?? holding.companyId}
                  value={formatMoney(holding.valueUsd * rate, currency)}
                  valueNote={<Percent value={(holding.valueUsd / holding.paidUsd - 1) * 100} />}
                />
              )
            })}
          </List>
        </Section>
      ) : null}

      <Section title="Chores">
        {todo.length ? (
          <List>
            {todo.map((chore) => (
              <Row
                key={chore.id}
                onPress={() => router.push({ pathname: '/chore/[id]', params: { id: chore.id } })}
                title={chore.title}
                trailing={<Chevron />}
                value={formatMoney(chore.amount, currency)}
              />
            ))}
          </List>
        ) : null}
        {waiting.length ? (
          <List>
            {waiting.map((chore) => (
              <Row
                key={chore.id}
                leading={<Logo company={companies.find((item) => item.id === chore.companyId)} />}
                note={WAITING[chore.status]}
                title={chore.title}
                value={formatMoney(chore.amount, currency)}
              />
            ))}
          </List>
        ) : null}
        {open.length === 0 ? (
          <Button icon="add" onPress={() => router.push('/parent/new-chore')} variant="quiet">
            Add a chore
          </Button>
        ) : null}
      </Section>

      {holdings.length ? <Attribution /> : null}
    </Screen>
  )
}
