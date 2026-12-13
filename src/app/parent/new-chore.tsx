import { router } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'

import { MAX_PURCHASE_USD } from '@/features/family/family'
import { family, useActiveChild, useFamily } from '@/features/family/family-store'
import { AmountField, Field } from '@/features/family/ui/fields'
import { formatMoney, suggestAmounts } from '@/features/market/money'
import { useMarket } from '@/features/market/use-market'
import { Button, Choice, Screen, Section, Segmented } from '@/features/shell/ui/kit'

const IDEAS = ['Make the bed', 'Tidy your room', 'Wash the dishes', 'Feed the pet', 'Take out the rubbish', 'Homework']

export default function NewChoreScreen() {
  const { children } = useFamily()
  const active = useActiveChild()
  const { currency, rate = 1 } = useMarket()
  const [childId, setChildId] = useState(active?.id)
  const [title, setTitle] = useState('')
  const [amountText, setAmountText] = useState('')
  const [repeats, setRepeats] = useState(0)

  const amount = Math.round(Number(amountText.replace(',', '.')) * 100) / 100
  const valid = Boolean(childId && title.trim()) && amount > 0 && amount / rate <= MAX_PURCHASE_USD

  function add() {
    if (!childId || !valid) return
    family.addChore({ amount, childId, repeats: repeats === 1, title: title.trim() })
    router.back()
  }

  return (
    <Screen
      footer={
        <Button disabled={!valid} onPress={add}>
          Add chore
        </Button>
      }
      title="New chore"
    >
      {children.length > 1 ? (
        <Choice
          onChange={setChildId}
          options={children.map((child) => ({ label: child.name, value: child.id }))}
          value={childId}
        />
      ) : null}
      <View className="items-center gap-5">
        <AmountField currency={currency} label="What does it pay?" onChange={setAmountText} value={amountText} />
        <Choice
          onChange={setAmountText}
          options={suggestAmounts(rate).map((value) => ({ label: formatMoney(value, currency), value: String(value) }))}
          value={amountText}
        />
      </View>
      <View className="gap-3">
        <Field label="What needs doing?" maxLength={40} onChange={setTitle} value={title} />
        <Choice onChange={setTitle} options={IDEAS.map((idea) => ({ label: idea, value: idea }))} value={title} />
      </View>
      <Section title="How often?">
        <Segmented
          onChange={setRepeats}
          options={[
            { label: 'Once', value: 0 },
            { label: 'Again and again', value: 1 },
          ]}
          value={repeats}
        />
      </Section>
    </Screen>
  )
}
