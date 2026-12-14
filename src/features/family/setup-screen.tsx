import { getLocales } from 'expo-localization'
import { router } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'

import { CURRENCIES } from '@/features/market/money'
import { askForRealMoney } from '@/features/payday/real-money'
import { Button, Dropdown, Screen, Section, Segmented } from '@/features/shell/ui/kit'
import { family } from './family-store'
import { NameField } from './ui/fields'

function localCurrency(): string {
  const code = getLocales()[0]?.currencyCode?.toLowerCase()
  return code && code in CURRENCIES ? code : 'usd'
}

export function SetupScreen() {
  const [name, setName] = useState('')
  const [currency, setCurrency] = useState(localCurrency)
  /** Nothing is picked for a parent, because one of the two spends their money. */
  const [mode, setMode] = useState<'practice' | 'real'>()
  const ready = Boolean(name.trim() && mode)

  async function pick(next: 'practice' | 'real') {
    if (next === 'practice' || (await askForRealMoney())) setMode(next)
    else setMode('practice')
  }

  function start() {
    family.setUp(name.trim(), currency, mode !== 'real')
    router.push('/parent')
  }

  return (
    <Screen
      footer={
        <View className="gap-2">
          <Button disabled={!ready} onPress={start}>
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
      <NameField onChange={setName} onSubmit={() => ready && start()} value={name} />
      <Section title="Pay chores in">
        <Dropdown
          label="Pay chores in"
          onChange={setCurrency}
          options={Object.entries(CURRENCIES).map(([value, label]) => ({ label, value }))}
          value={currency}
        />
      </Section>
      <Section title="Paydays">
        <Segmented
          onChange={(next) => void pick(next)}
          options={[
            { label: 'Real money', value: 'real' },
            { label: 'Practice', value: 'practice' },
          ]}
          value={mode}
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
