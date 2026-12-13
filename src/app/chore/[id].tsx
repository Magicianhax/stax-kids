import * as Haptics from 'expo-haptics'
import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { useToast } from 'heroui-native/toast'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { family, useFamily } from '@/features/family/family-store'
import { takePhoto } from '@/features/family/photo'
import { formatMoney } from '@/features/market/money'
import { Attribution, Logo } from '@/features/market/ui'
import { useMarket } from '@/features/market/use-market'
import { Body, Button, Heading, Screen } from '@/features/shell/ui/kit'
import { formatError } from '@/features/wallet/util/format-error'

/** The child picks a company and shows the finished chore. */
export default function ChoreScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { chores } = useFamily()
  const { companies, currency, error, isFetching, refetch } = useMarket()
  const { toast } = useToast()
  const [companyId, setCompanyId] = useState<string>()
  const chore = chores.find((item) => item.id === id)
  const company = companies.find((item) => item.id === companyId)

  if (chore?.status !== 'todo') return <Redirect href="/" />

  async function finish() {
    if (!companyId) return
    try {
      const photo = await takePhoto()
      if (!photo) return
      family.submitChore(id, companyId, photo)
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      router.back()
    } catch (reason) {
      toast.show({ label: formatError(reason), variant: 'danger' })
    }
  }

  return (
    <Screen
      back
      footer={
        <Button disabled={!companyId} icon="camera" onPress={() => void finish()}>
          Show it is done
        </Button>
      }
      right={
        <Text className="font-display text-2xl tabular-nums text-accent">{formatMoney(chore.amount, currency)}</Text>
      }
      title={chore.title}
    >
      <Heading>{company ? company.about : 'Which company do you want a piece of?'}</Heading>

      {companies.length === 0 && error ? (
        <Button icon="refresh" loading={isFetching} onPress={() => void refetch()} variant="quiet">
          Load companies
        </Button>
      ) : null}

      <View accessibilityRole="radiogroup" className="flex-row flex-wrap">
        {companies.map((item) => {
          const selected = item.id === companyId
          return (
            <Pressable
              accessibilityLabel={item.name}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              className="w-1/3 items-center gap-2 py-3"
              key={item.id}
              onPress={() => {
                setCompanyId(item.id)
                void Haptics.selectionAsync()
              }}
            >
              <View className={selected ? 'rounded-full bg-accent p-1' : 'rounded-full p-1'}>
                <Logo name={item.name} size={68} uri={item.image} />
              </View>
              <Body className={selected ? 'text-center font-semibold' : 'text-center'} numberOfLines={1}>
                {item.name}
              </Body>
            </Pressable>
          )
        })}
      </View>
      <Attribution />
    </Screen>
  )
}
