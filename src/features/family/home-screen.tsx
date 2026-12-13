import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'

import { formatMoney } from '@/features/market/money'
import { Attribution, Logo } from '@/features/market/ui'
import { useMarket } from '@/features/market/use-market'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { Body, Button, Choice, Figure, IconButton, List, Row, Screen, Section } from '@/features/shell/ui/kit'
import { type Child, type Chore, getHoldings } from './family'
import { family, useFamily } from './family-store'
import { Change } from './ui/change'
import { CompanyBlocks } from './ui/company-blocks'

const WAITING: Partial<Record<Chore['status'], string>> = {
  approved: 'Waiting for payday',
  paying: 'Being paid',
  review: 'Waiting for a grown-up',
}

/** The child's screen. */
export function HomeScreen({ child }: { child: Child }) {
  const { foreground } = useTheme()
  const state = useFamily()
  const { companies, currency, error, isFetching, rate, refetch } = useMarket()
  const holdings = getHoldings(state, child.id, companies)
  const valueUsd = holdings.reduce((sum, holding) => sum + holding.valueUsd, 0)
  const paidUsd = holdings.reduce((sum, holding) => sum + holding.paidUsd, 0)
  const open = state.chores.filter((chore) => chore.childId === child.id && chore.status !== 'paid')
  const todo = open.filter((chore) => chore.status === 'todo')
  const waiting = open.filter((chore) => chore.status !== 'todo')

  return (
    <Screen
      header={
        <View className="h-16 w-full max-w-[560px] flex-row items-center justify-between self-center pl-5 pr-2">
          <Text accessibilityRole="header" className="shrink font-semibold text-xl text-foreground" numberOfLines={1}>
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

      {rate !== undefined ? (
        <View className="gap-4">
          <View className="gap-1 px-1">
            <Figure>{formatMoney(valueUsd * rate, currency)}</Figure>
            <View className="flex-row justify-between gap-3">
              {holdings.length ? <Change amount={(valueUsd - paidUsd) * rate} currency={currency} /> : null}
              {state.practice ? <Body className="text-muted">Practice</Body> : null}
            </View>
          </View>
          {holdings.length ? (
            <CompanyBlocks companies={companies} currency={currency} holdings={holdings} rate={rate} />
          ) : null}
        </View>
      ) : error ? (
        <View className="gap-3 rounded-3xl bg-surface p-4">
          <Body>{error.message}</Body>
          <Button icon="refresh" loading={isFetching} onPress={() => void refetch()} variant="quiet">
            Try again
          </Button>
        </View>
      ) : (
        <ActivityIndicator className="self-start p-4" color={foreground} />
      )}

      <Section title={holdings.length && todo.length ? 'Make them bigger' : 'Chores'}>
        {todo.length ? (
          <View className="flex-row flex-wrap gap-2">
            {todo.map((chore) => (
              <ChoreBlock chore={chore} currency={currency} key={chore.id} />
            ))}
          </View>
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

function ChoreBlock({ chore, currency }: { chore: Chore; currency: string }) {
  const { foreground } = useTheme()
  const amount = formatMoney(chore.amount, currency)
  return (
    <Pressable
      accessibilityLabel={`${chore.title}, ${amount}`}
      accessibilityRole="button"
      className="min-h-36 grow basis-[46%] justify-between gap-3 rounded-[28px] bg-foreground p-4 active:opacity-80"
      onPress={() => router.push({ pathname: '/chore/[id]', params: { id: chore.id } })}
    >
      <Text className="font-semibold text-base text-background" numberOfLines={2}>
        {chore.title}
      </Text>
      <View className="flex-row items-center justify-between gap-2">
        <Text
          adjustsFontSizeToFit
          className="shrink font-bold text-2xl tabular-nums tracking-tight text-background"
          numberOfLines={1}
        >
          {amount}
        </Text>
        <View className="size-11 items-center justify-center rounded-full bg-background">
          <Ionicons color={foreground} name="camera" size={20} />
        </View>
      </View>
    </Pressable>
  )
}
