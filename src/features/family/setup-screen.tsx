import { getLocales } from 'expo-localization'
import { useState } from 'react'
import { router } from 'expo-router'
import { Text, View } from 'react-native'

import { CURRENCIES } from '@/features/market/money'
import { Button, Dropdown, Screen, Section } from '@/features/shell/ui/kit'
import { family } from './family-store'
import { NameField } from './ui/fields'
import { StackMark } from './ui/stack-mark'

function localCurrency(): string {
  const code = getLocales()[0]?.currencyCode?.toLowerCase()
  return code && code in CURRENCIES ? code : 'usd'
}

export function SetupScreen() {
  const [name, setName] = useState('')
  const [currency, setCurrency] = useState(localCurrency)

  function start() {
    family.setUp(name.trim(), currency)
    router.push('/parent')
  }

  return (
    <Screen
      footer={
        <Button disabled={!name.trim()} onPress={start}>
          Start
        </Button>
      }
      header={<View className="h-4" />}
    >
      <Masthead />
      <NameField onChange={setName} onSubmit={() => name.trim() && start()} value={name} />
      <Section title="Pay chores in">
        <Dropdown
          label="Pay chores in"
          onChange={setCurrency}
          options={Object.entries(CURRENCIES).map(([value, label]) => ({ label, value }))}
          value={currency}
        />
      </Section>
    </Screen>
  )
}

/** The balance card before there is a balance: the name, over the three layers of the Stax mark. */
function Masthead() {
  return (
    <View className="overflow-hidden rounded-3xl bg-card">
      <Text accessibilityRole="header" className="p-5 pb-8 font-semibold text-4xl tracking-tight text-card-foreground">
        Stax Kids
      </Text>
      <StackMark height={104} values={[1, 1, 1]} />
    </View>
  )
}
