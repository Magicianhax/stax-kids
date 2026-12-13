import { ActivityIndicator, Text, View } from 'react-native'

import type { Holding } from '@/features/family/family'
import { formatMoney } from '@/features/market/money'
import { Figure } from '@/features/shell/ui/kit'
import { StackMark } from './stack-mark'

type BalanceCardProps = { currency: string; holdings: Holding[]; practice: boolean; rate: number | undefined }

/** What the child has. The Stax mark runs along the bottom, one layer per company, thicker when worth more. */
export function BalanceCard({ currency, holdings, practice, rate }: BalanceCardProps) {
  const valueUsd = holdings.reduce((sum, holding) => sum + holding.valueUsd, 0)
  const paidUsd = holdings.reduce((sum, holding) => sum + holding.paidUsd, 0)

  return (
    <View className="overflow-hidden rounded-3xl bg-card">
      <View className="min-h-36 gap-1 p-5">
        <View className="h-7 flex-row items-center justify-between">
          <Text className="font-normal text-base text-card-muted">Savings</Text>
          {practice ? <Text className="font-semibold text-sm text-card-foreground">Practice</Text> : null}
        </View>
        {rate === undefined ? (
          <ActivityIndicator className="self-start py-4" />
        ) : (
          <>
            <Figure className="text-card-foreground">{formatMoney(valueUsd * rate, currency)}</Figure>
            {holdings.length ? <Change amount={(valueUsd - paidUsd) * rate} currency={currency} onCard /> : null}
          </>
        )}
      </View>
      {holdings.length ? <StackMark height={88} values={holdings.map((holding) => holding.valueUsd)} /> : null}
    </View>
  )
}

/** Losses are shown as plainly as gains. */
export function Change({ amount, currency, onCard }: { amount: number; currency: string; onCard?: boolean }) {
  const text = formatMoney(Math.abs(amount), currency)
  const same = text === formatMoney(0, currency)
  const colour = same
    ? onCard
      ? 'text-card-muted'
      : 'text-muted'
    : amount > 0
      ? onCard
        ? 'text-card-up'
        : 'text-accent'
      : onCard
        ? 'text-card-down'
        : 'text-danger'
  return (
    <Text className={`font-semibold text-base tabular-nums ${colour}`}>
      {same ? 'Same as you earned' : `${text} ${amount > 0 ? 'more' : 'less'} than you earned`}
    </Text>
  )
}
