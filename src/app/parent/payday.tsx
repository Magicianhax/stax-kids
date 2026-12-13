import { useMobileWallet } from '@wallet-ui/react-native-kit'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { Text, View } from 'react-native'

import { groupPayday, MIN_PURCHASE_USD, type Leg } from '@/features/family/family'
import { family, useFamily } from '@/features/family/family-store'
import { PracticeTag } from '@/features/family/home-screen'
import { formatMoney } from '@/features/market/money'
import { Attribution, Logo } from '@/features/market/ui'
import { useMarket } from '@/features/market/use-market'
import { cancelPaydayReminder } from '@/features/payday/reminder'
import { usePayday, usePracticePayday, useQuotes } from '@/features/payday/use-payday'
import { Body, Button, Card, Screen } from '@/features/shell/ui/kit'
import { useWalletErrors } from '@/features/wallet/use-wallet-errors'

export default function PaydayScreen() {
  const { chores, practice, purchases } = useFamily()
  const { companies, currency, rate } = useMarket()
  const { account, connect } = useMobileWallet()
  const showError = useWalletErrors()
  const legs = rate === undefined ? [] : groupPayday(chores, rate)
  const ready = legs.filter((leg) => leg.ready)
  const quotes = useQuotes(practice ? [] : legs, account?.address)
  const payday = usePayday()
  const practicePayday = usePracticePayday()
  const paying = payday.isPending || practicePayday.isPending
  const total = ready.reduce((sum, leg) => sum + leg.usd, 0)

  async function pay() {
    try {
      if (!account) {
        await connect()
        return
      }
      if (practice) await practicePayday.mutateAsync({ legs, prices: companies })
      else if (quotes.data) await payday.mutateAsync({ legs, quotes: quotes.data })
      void cancelPaydayReminder()
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      // Anything still being checked stays on this screen.
      if (family.get().purchases.length === 0) router.dismissTo('/')
    } catch (error) {
      showError(error)
    }
  }

  const needsQuotes = Boolean(account) && !practice
  const label = !account
    ? 'Connect wallet'
    : practice
      ? 'Sign practice payday'
      : `Pay ${formatMoney(total, 'usd')} in USDC`

  return (
    <Screen
      back
      footer={
        ready.length ? (
          <Button
            disabled={needsQuotes && !quotes.data}
            loading={paying || (needsQuotes && quotes.isFetching && !quotes.data)}
            onPress={() => void pay()}
          >
            {label}
          </Button>
        ) : undefined
      }
      title="Payday"
    >
      {practice ? <PracticeTag /> : null}

      {purchases.map((purchase) => {
        const company = companies.find((item) => item.id === purchase.companyId)
        return (
          <Row
            image={company?.image}
            key={purchase.signature}
            name={company?.name ?? purchase.companyId}
            note="Checking with Solana"
            value={formatMoney(purchase.usd, 'usd')}
          />
        )
      })}

      {legs.map((leg) => {
        const company = companies.find((item) => item.id === leg.companyId)
        return (
          <Row
            image={company?.image}
            key={leg.companyId}
            name={company?.name ?? leg.companyId}
            note={noteFor(leg, chores)}
            value={formatMoney(rate === undefined ? leg.usd : leg.usd * rate, currency)}
          />
        )
      })}

      {legs.length === 0 && purchases.length === 0 ? <Body className="text-lg">No chores to pay.</Body> : null}

      {needsQuotes && quotes.error ? (
        <Card>
          <Body className="text-danger">{quotes.error.message}</Body>
          <Button icon="refresh" loading={quotes.isFetching} onPress={() => void quotes.refetch()} variant="quiet">
            Check again
          </Button>
        </Card>
      ) : null}

      {needsQuotes && quotes.data ? (
        <View className="gap-2">
          <Line label="Worth when it arrives" value={sum(quotes.data, (quote) => quote.valueUsd)} />
          {sum(quotes.data, (quote) => quote.feeUsd) > 0 ? (
            <Line label="Network fee" value={sum(quotes.data, (quote) => quote.feeUsd)} />
          ) : null}
          <Body className="pt-2 text-sm text-muted">Not investment advice. Stocks can go down as well as up.</Body>
        </View>
      ) : null}
      <Attribution />
    </Screen>
  )
}

function noteFor(leg: Leg, chores: { id: string; title: string }[]): string {
  if (!leg.ready && leg.usd < MIN_PURCHASE_USD) return `Waits until it reaches ${formatMoney(MIN_PURCHASE_USD, 'usd')}`
  if (!leg.ready) return 'Too much for one payday'
  return leg.choreIds.map((id) => chores.find((chore) => chore.id === id)?.title).join(', ')
}

const sum = <T,>(items: T[], pick: (item: T) => number) => items.reduce((total, item) => total + pick(item), 0)

function Line({ label, value }: { label: string; value: number }) {
  return (
    <View className="flex-row justify-between gap-3">
      <Body className="text-muted">{label}</Body>
      <Body className="font-semibold">{formatMoney(value, 'usd')}</Body>
    </View>
  )
}

function Row(props: { image: string | undefined; name: string; note: string; value: string }) {
  return (
    <View className="flex-row items-center gap-4">
      <Logo name={props.name} size={52} uri={props.image} />
      <View className="flex-1">
        <Body className="font-semibold text-lg">{props.name}</Body>
        <Body className="text-sm text-muted">{props.note}</Body>
      </View>
      <Text className="font-display text-xl tabular-nums text-foreground">{props.value}</Text>
    </View>
  )
}
