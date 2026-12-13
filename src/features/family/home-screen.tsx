import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { formatMoney } from '@/features/market/money'
import { Attribution, Logo } from '@/features/market/ui'
import { useMarket } from '@/features/market/use-market'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { Body, Button, Choice, Heading, IconButton, Screen } from '@/features/shell/ui/kit'
import { type Child, type Chore, getHoldings } from './family'
import { family, useFamily } from './family-store'
import { SavingsStack } from './ui/savings-stack'

const WAITING: Partial<Record<Chore['status'], string>> = {
  approved: 'Waiting for payday',
  paying: 'Being paid',
  review: 'Waiting for a grown-up',
}

/** The child's screen. */
export function HomeScreen({ child }: { child: Child }) {
  const state = useFamily()
  const { companies, currency, rate } = useMarket()
  const holdings = getHoldings(state, child.id, companies)
  const value = holdings.reduce((sum, holding) => sum + holding.valueUsd, 0)
  const paid = holdings.reduce((sum, holding) => sum + holding.paidUsd, 0)
  const open = state.chores.filter((chore) => chore.childId === child.id && chore.status !== 'paid')
  const todo = open.filter((chore) => chore.status === 'todo')
  const waiting = open.filter((chore) => chore.status !== 'todo')

  return (
    <Screen
      right={<IconButton icon="lock-closed-outline" label="Parents" onPress={() => router.push('/parent')} />}
      title={child.name}
    >
      {state.children.length > 1 ? (
        <Choice
          onChange={family.selectChild}
          options={state.children.map((item) => ({ label: item.name, value: item.id }))}
          value={child.id}
        />
      ) : null}

      {rate !== undefined && holdings.length ? (
        <View className="gap-4">
          <View className="gap-1">
            {state.practice ? <PracticeTag /> : null}
            <Text adjustsFontSizeToFit className="font-display text-6xl tabular-nums text-foreground" numberOfLines={1}>
              {formatMoney(value * rate, currency)}
            </Text>
            <Change amount={(value - paid) * rate} currency={currency} />
          </View>
          <SavingsStack companies={companies} currency={currency} holdings={holdings} rate={rate} />
        </View>
      ) : null}

      <View className="gap-3">
        <Heading>Chores</Heading>
        {todo.map((chore) => (
          <Pressable
            accessibilityRole="button"
            className="min-h-18 flex-row items-center gap-3 rounded-3xl bg-surface p-4 active:opacity-80"
            key={chore.id}
            onPress={() => router.push({ pathname: '/chore/[id]', params: { id: chore.id } })}
          >
            <Body className="flex-1 font-semibold text-lg">{chore.title}</Body>
            <Text className="font-display text-xl tabular-nums text-accent">{formatMoney(chore.amount, currency)}</Text>
          </Pressable>
        ))}
        {waiting.map((chore) => {
          const company = companies.find((item) => item.id === chore.companyId)
          return (
            <View className="min-h-18 flex-row items-center gap-3 px-4" key={chore.id}>
              <Logo name={company?.name ?? ''} size={40} uri={company?.image} />
              <View className="flex-1">
                <Body className="font-semibold">{chore.title}</Body>
                <Body className="text-sm text-muted">{WAITING[chore.status]}</Body>
              </View>
              <Body className="text-muted">{formatMoney(chore.amount, currency)}</Body>
            </View>
          )
        })}
        {open.length === 0 ? (
          <Button icon="add" onPress={() => router.push('/parent/new-chore')} variant="quiet">
            Add a chore
          </Button>
        ) : null}
      </View>

      {holdings.length ? <Attribution /> : null}
    </Screen>
  )
}

export function PracticeTag() {
  return (
    <View className="self-start rounded-full bg-default px-3 py-1">
      <Text className="font-semibold text-sm text-foreground">Practice</Text>
    </View>
  )
}

/** Losses are shown as plainly as gains. */
export function Change({ amount, currency }: { amount: number; currency: string }) {
  const { accent, danger } = useTheme()
  const text = formatMoney(Math.abs(amount), currency)
  if (text === formatMoney(0, currency)) return <Body className="text-muted">Same as you earned</Body>
  const up = amount > 0
  return (
    <View className="flex-row items-center gap-1">
      <Ionicons color={up ? accent : danger} name={up ? 'arrow-up' : 'arrow-down'} size={18} />
      <Body className={up ? 'font-semibold text-accent' : 'font-semibold text-danger'}>
        {text} {up ? 'more' : 'less'} than you earned
      </Body>
    </View>
  )
}
