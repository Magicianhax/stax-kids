import { Redirect, router } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'

import { family, useActiveChild } from '@/features/family/family-store'
import { AmountField, Field } from '@/features/family/ui/fields'
import { formatMoney, suggestAmounts } from '@/features/market/money'
import { useMarket } from '@/features/market/use-market'
import { Button, Choice, Screen } from '@/features/shell/ui/kit'

const IDEAS = ['A bike', 'A game', 'A phone', 'A trip', 'A present', 'Headphones']

export default function GoalScreen() {
  const child = useActiveChild()
  const { currency, rate = 1 } = useMarket()
  const [title, setTitle] = useState(child?.goal?.title ?? '')
  const [amountText, setAmountText] = useState(child?.goal ? String(child.goal.amount) : '')
  if (!child) return <Redirect href="/" />

  const amount = Math.round(Number(amountText.replace(',', '.')) * 100) / 100
  const valid = Boolean(title.trim()) && amount > 0

  function save(goal: { title: string; amount: number } | undefined) {
    family.updateChild(child!.id, { goal })
    router.back()
  }

  return (
    <Screen
      footer={
        <View className="gap-2">
          <Button disabled={!valid} onPress={() => save({ amount, title: title.trim() })}>
            Save goal
          </Button>
          {child.goal ? (
            <Button onPress={() => save(undefined)} variant="quiet">
              Remove goal
            </Button>
          ) : null}
        </View>
      }
      title="My goal"
    >
      <View className="items-center gap-5">
        <AmountField currency={currency} label="How much does it cost?" onChange={setAmountText} value={amountText} />
        <Choice
          onChange={setAmountText}
          options={suggestAmounts(rate * 20).map((value) => ({
            label: formatMoney(value, currency),
            value: String(value),
          }))}
          value={amountText}
        />
      </View>
      <View className="gap-3">
        <Field label="What are you saving for?" maxLength={24} onChange={setTitle} value={title} />
        <Choice onChange={setTitle} options={IDEAS.map((idea) => ({ label: idea, value: idea }))} value={title} />
      </View>
    </Screen>
  )
}
