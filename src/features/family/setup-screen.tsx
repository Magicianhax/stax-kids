import { getLocales } from 'expo-localization'
import { Image } from 'expo-image'
import { router } from 'expo-router'
import { useState } from 'react'
import { Text, View } from 'react-native'

import { CURRENCIES } from '@/features/market/money'
import { Button, Choice, Heading, Screen } from '@/features/shell/ui/kit'
import { family } from './family-store'
import { NameField } from './ui/fields'

function localCurrency(): string {
  const code = getLocales()[0]?.currencyCode?.toLowerCase()
  return CURRENCIES.find((currency) => currency === code) ?? 'usd'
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
    >
      <View className="items-center gap-3 pb-4 pt-10">
        <Image accessible={false} source={require('@/assets/images/stax.png')} style={{ height: 112, width: 112 }} />
        <Text accessibilityRole="header" className="font-display text-4xl text-foreground">
          Stax Kids
        </Text>
      </View>
      <NameField onChange={setName} onSubmit={() => name.trim() && start()} value={name} />
      <Heading>Pay chores in</Heading>
      <Choice
        onChange={setCurrency}
        options={CURRENCIES.map((value) => ({ label: value.toUpperCase(), value: value as string }))}
        value={currency}
      />
    </Screen>
  )
}
