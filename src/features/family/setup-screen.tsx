import { getLocales } from 'expo-localization'
import { router } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'

import { CURRENCIES } from '@/features/market/money'
import { Button, Dropdown, Screen, Section } from '@/features/shell/ui/kit'
import { family } from './family-store'
import { NameField } from './ui/fields'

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
        <View className="gap-2">
          <Button disabled={!name.trim()} onPress={start}>
            Start
          </Button>
          <Button onPress={() => router.push('/restore')} variant="quiet">
            I have a saved family
          </Button>
        </View>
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

/** The name on the first block, with two more to come. */
function Masthead() {
  return (
    <View className="gap-1.5">
      <View className="h-28 justify-end rounded-3xl bg-block-1 p-4">
        <Text accessibilityRole="header" className="font-bold text-4xl tracking-tight text-block-foreground">
          Stax Kids
        </Text>
      </View>
      <View className="h-16 flex-row gap-1.5">
        <View className="flex-[2] rounded-3xl bg-block-2" />
        <View className="flex-1 rounded-3xl bg-block-3" />
      </View>
    </View>
  )
}
