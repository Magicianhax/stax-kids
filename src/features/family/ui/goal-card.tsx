import { router } from 'expo-router'
import { Text, View } from 'react-native'

import { formatMoney } from '@/features/market/money'
import { Icon, IconTile } from '@/features/shell/ui/icon'
import { Press } from '@/features/shell/ui/press'
import type { Child } from '../family'
import { goalProgress } from '../profile'

/** What the child is saving for, and how close they are. */
export function GoalCard({ child, currency, saved }: { child: Child; currency: string; saved: number }) {
  const { goal } = child
  const progress = goal ? goalProgress(goal, saved) : 0
  const label = goal
    ? `${goal.title}, ${formatMoney(saved, currency)} of ${formatMoney(goal.amount, currency)}`
    : 'Set a goal'
  return (
    <Press
      accessibilityLabel={label}
      accessibilityRole="button"
      className="flex-row items-center gap-3 rounded-3xl bg-surface p-4"
      onPress={() => router.push('/goal')}
    >
      <IconTile name={progress >= 1 ? 'flag-checkered' : 'flag'} />
      {goal ? (
        <View className="flex-1 gap-2">
          <View className="flex-row items-baseline justify-between gap-3">
            <Text className="shrink font-semibold text-base text-foreground" numberOfLines={1}>
              {goal.title}
            </Text>
            <Text className="font-normal text-sm tabular-nums text-muted">
              {progress >= 1 ? 'You did it!' : `${formatMoney(Math.max(goal.amount - saved, 0), currency)} to go`}
            </Text>
          </View>
          <View className="h-2.5 overflow-hidden rounded-full bg-default">
            <View
              className="h-full rounded-full bg-up"
              style={{ width: `${Math.max(progress * 100, progress ? 4 : 0)}%` }}
            />
          </View>
        </View>
      ) : (
        <>
          <Text className="flex-1 font-semibold text-base text-foreground">Set a goal</Text>
          <Icon className="text-muted" name="chevron-right" />
        </>
      )}
    </Press>
  )
}
