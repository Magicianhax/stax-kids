import { Redirect } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { cn } from 'heroui-native/utils'

import { getHoldings } from '@/features/family/family'
import { family, useActiveChild, useFamily } from '@/features/family/family-store'
import { AVATARS, COLOURS, defaultLook, getBadges, getStreak } from '@/features/family/profile'
import { Avatar, AVATAR_COLOURS } from '@/features/family/ui/avatar'
import { GoalCard } from '@/features/family/ui/goal-card'
import { useMarket } from '@/features/market/use-market'
import { Icon } from '@/features/shell/ui/icon'
import { Screen, Section } from '@/features/shell/ui/kit'
import { Press } from '@/features/shell/ui/press'

/** The child's own page: how they look, what they are saving for, and what they have earned. */
export default function ProfileScreen() {
  const child = useActiveChild()
  const state = useFamily()
  const { companies, currency, rate } = useMarket()
  const [now] = useState(() => Date.now())
  if (!child) return <Redirect href="/" />

  const look = { ...defaultLook(0), ...child }
  const holdings = getHoldings(state, child.id, companies)
  const saved = holdings.reduce((sum, holding) => sum + holding.valueUsd, 0) * (rate ?? 0)
  const streak = getStreak(state, child.id, now)
  const badges = getBadges(state, child.id, saved, now)
  const done = state.chores.filter((chore) => chore.childId === child.id && chore.doneAt !== undefined).length

  return (
    <Screen title={child.name}>
      <View className="items-center gap-6">
        <Avatar child={child} size={128} />
        <View className="w-full flex-row gap-2">
          <Stat label={done === 1 ? 'chore done' : 'chores done'} value={done} />
          <Stat label={streak.current === 1 ? 'day in a row' : 'days in a row'} value={streak.current} />
          <Stat label={holdings.length === 1 ? 'company' : 'companies'} value={holdings.length} />
        </View>
      </View>

      {rate !== undefined ? <GoalCard child={child} currency={currency} saved={saved} /> : null}

      <Section title="Badges">
        <View className="flex-row flex-wrap gap-y-4 rounded-3xl bg-surface py-5">
          {badges.map((badge, i) => (
            <View
              accessibilityLabel={`${badge.title}, ${badge.earned ? 'earned' : 'not earned yet'}`}
              accessible
              className="w-1/3 items-center gap-2 px-2"
              key={badge.title}
            >
              <View
                className={cn(
                  'size-14 items-center justify-center rounded-full',
                  badge.earned ? AVATAR_COLOURS[COLOURS[i % COLOURS.length]] : 'bg-default',
                )}
              >
                <Icon
                  className={badge.earned ? 'text-look-foreground' : 'text-muted'}
                  name={badge.earned ? badge.icon : 'lock'}
                  size={badge.earned ? 28 : 20}
                />
              </View>
              <Text
                className={cn('text-center font-normal text-sm', badge.earned ? 'text-foreground' : 'text-muted')}
                numberOfLines={2}
              >
                {badge.title}
              </Text>
            </View>
          ))}
        </View>
      </Section>

      <Section title="Character">
        <View accessibilityRole="radiogroup" className="flex-row flex-wrap rounded-3xl bg-surface p-2">
          {AVATARS.map((avatar) => {
            const selected = avatar === look.avatar
            return (
              <Press
                accessibilityLabel={avatar.replace(/-/g, ' ')}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                className={cn('h-16 items-center justify-center rounded-2xl', selected && AVATAR_COLOURS[look.colour])}
                key={avatar}
                onPress={() => family.updateChild(child.id, { avatar })}
                style={{ padding: 4, width: '25%' }}
              >
                <Icon className={selected ? 'text-look-foreground' : 'text-foreground'} name={avatar} size={32} />
              </Press>
            )
          })}
        </View>
      </Section>

      <Section title="Colour">
        <View accessibilityRole="radiogroup" className="flex-row justify-between rounded-3xl bg-surface p-4">
          {COLOURS.map((colour) => (
            <Press
              accessibilityLabel={`Colour ${colour}`}
              accessibilityRole="radio"
              accessibilityState={{ checked: colour === look.colour }}
              className={cn('size-11 items-center justify-center rounded-full', AVATAR_COLOURS[colour])}
              key={colour}
              onPress={() => family.updateChild(child.id, { colour })}
            >
              {colour === look.colour ? <Icon className="text-look-foreground" name="check-bold" /> : null}
            </Press>
          ))}
        </View>
      </Section>
    </Screen>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View accessible className="flex-1 items-center gap-0.5 rounded-3xl bg-surface px-2 py-3.5">
      <Text className="font-bold text-2xl tabular-nums text-foreground">{value}</Text>
      <Text className="text-center font-normal text-sm text-muted" numberOfLines={1}>
        {label}
      </Text>
    </View>
  )
}
