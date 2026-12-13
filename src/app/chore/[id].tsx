import * as Haptics from 'expo-haptics'
import { Redirect, router, useLocalSearchParams } from 'expo-router'
import { cn } from 'heroui-native/utils'
import { useToast } from 'heroui-native/toast'
import { useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'

import { family, useFamily } from '@/features/family/family-store'
import { takePhoto } from '@/features/family/photo'
import { formatMoney } from '@/features/market/money'
import { Attribution, Logo } from '@/features/market/ui'
import { useMarket } from '@/features/market/use-market'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { Body, Button, Figure, Screen, Section } from '@/features/shell/ui/kit'
import { formatError } from '@/features/wallet/util/format-error'

/** The child picks a company and shows the finished chore. */
export default function ChoreScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { accent } = useTheme()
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
      footer={
        <Button disabled={!companyId} icon="camera" onPress={() => void finish()}>
          Show it is done
        </Button>
      }
      title={chore.title}
    >
      <View className="items-center gap-2 px-4">
        <Figure>{formatMoney(chore.amount, currency)}</Figure>
        {/* Room for two lines, so picking a company never moves the grid. */}
        <Body className="min-h-12 text-center text-muted">{company?.about}</Body>
      </View>

      <Section title="Which company do you want a piece of?">
        {companies.length === 0 ? (
          error ? (
            <Button icon="refresh" loading={isFetching} onPress={() => void refetch()} variant="quiet">
              Load companies
            </Button>
          ) : (
            <ActivityIndicator className="py-10" color={accent} />
          )
        ) : (
          <View accessibilityRole="radiogroup" className="flex-row flex-wrap rounded-2xl bg-surface py-2">
            {companies.map((item) => {
              const selected = item.id === companyId
              return (
                <Pressable
                  accessibilityLabel={item.name}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  className="w-1/4 items-center gap-1.5 py-3 active:opacity-70"
                  key={item.id}
                  onPress={() => {
                    setCompanyId(item.id)
                    void Haptics.selectionAsync()
                  }}
                >
                  <View
                    className={cn('rounded-full border-2 p-0.5', selected ? 'border-accent' : 'border-transparent')}
                  >
                    <Logo company={item} size={52} />
                  </View>
                  <Text
                    className={cn('text-sm', selected ? 'font-semibold text-foreground' : 'font-normal text-muted')}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        )}
      </Section>
      <Attribution />
    </Screen>
  )
}
