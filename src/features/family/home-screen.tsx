import { router } from 'expo-router'
import { useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'

import { formatMoney } from '@/features/market/money'
import { Attribution, Logo } from '@/features/market/ui'
import { useMarket } from '@/features/market/use-market'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { Icon, IconTile } from '@/features/shell/ui/icon'
import { Body, Button, Choice, Figure, IconButton, List, Row, Screen, Section } from '@/features/shell/ui/kit'
import { Press } from '@/features/shell/ui/press'
import { choreIcon } from './chore-icon'
import { type Child, type Chore, getHoldings } from './family'
import { family, useFamily } from './family-store'
import { getStreak, getUncelebrated } from './profile'
import { Avatar } from './ui/avatar'
import { Celebration } from './ui/celebration'
import { Change } from './ui/change'
import { CompanyBlocks } from './ui/company-blocks'
import { GoalCard } from './ui/goal-card'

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
  const [now] = useState(() => Date.now())
  const streak = getStreak(state, child.id, now).current
  const paidNow = getUncelebrated(state, child.id)

  return (
    <Screen
      header={
        <View className="h-16 w-full max-w-[560px] flex-row items-center justify-between gap-3 self-center px-4">
          <Press
            accessibilityLabel={`${child.name}, profile`}
            accessibilityRole="button"
            className="h-12 flex-row items-center gap-2.5 rounded-full bg-default pl-1 pr-4"
            onPress={() => router.push('/profile')}
            style={{ flexShrink: 1 }}
          >
            <Avatar child={child} size={40} />
            <Text className="shrink font-semibold text-lg text-foreground" numberOfLines={1}>
              {child.name}
            </Text>
            {streak > 1 ? (
              <View
                accessibilityLabel={`${streak} days in a row`}
                accessible
                className="flex-row items-center gap-0.5 rounded-full bg-look-1 py-1 pl-1.5 pr-2.5"
              >
                <Icon className="text-look-foreground" name="fire" size={18} />
                <Text className="font-semibold text-sm tabular-nums text-look-foreground">{streak}</Text>
              </View>
            ) : null}
          </Press>
          <IconButton filled icon="account-supervisor" label="Parents" onPress={() => router.push('/parent')} />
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
          <GoalCard child={child} currency={currency} saved={valueUsd * rate} />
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

      <Section title="Chores">
        {todo.length ? (
          <List>
            {todo.map((chore) => (
              <Row
                key={chore.id}
                leading={<IconTile name={choreIcon(chore.title)} />}
                onPress={() => router.push({ pathname: '/chore/[id]', params: { id: chore.id } })}
                title={chore.title}
                trailing={<Amount>{formatMoney(chore.amount, currency)}</Amount>}
              />
            ))}
          </List>
        ) : null}
        {waiting.length ? (
          <List>
            {waiting.map((chore) => (
              <Row
                key={chore.id}
                leading={<IconTile name={choreIcon(chore.title)} />}
                note={WAITING[chore.status]}
                title={chore.title}
                trailing={<Logo company={companies.find((item) => item.id === chore.companyId)} size={28} />}
                value={formatMoney(chore.amount, currency)}
              />
            ))}
          </List>
        ) : null}
        {open.length === 0 ? (
          <Button icon="plus" onPress={() => router.push('/parent/new-chore')} variant="quiet">
            Add a chore
          </Button>
        ) : null}
      </Section>

      {holdings.length ? <Attribution /> : null}

      {paidNow.length && rate !== undefined ? (
        <Celebration
          chores={paidNow}
          companies={companies}
          currency={currency}
          onClose={() =>
            family.updateChild(child.id, {
              celebratedAt: Math.max(...paidNow.map((chore) => chore.slice?.paidAt ?? 0)),
            })
          }
          rate={rate}
        />
      ) : null}
    </Screen>
  )
}

/** What a chore pays, as something to go and get. */
function Amount({ children }: { children: string }) {
  return (
    <View className="rounded-full bg-accent px-3 py-1.5">
      <Text className="font-semibold text-sm tabular-nums text-accent-foreground">{children}</Text>
    </View>
  )
}
