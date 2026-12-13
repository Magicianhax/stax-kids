import { Image } from 'expo-image'
import { router } from 'expo-router'
import { Text, View } from 'react-native'

import type { Chore } from '@/features/family/family'
import { family, useFamily } from '@/features/family/family-store'
import { formatMoney } from '@/features/market/money'
import { Logo } from '@/features/market/ui'
import { useMarket } from '@/features/market/use-market'
import { schedulePaydayReminder } from '@/features/payday/reminder'
import { Body, Button, Card, Heading, IconButton, Screen } from '@/features/shell/ui/kit'

export default function ParentScreen() {
  const { children, chores, currency, purchases } = useFamily()
  const review = chores.filter((chore) => chore.status === 'review')
  const approved = chores.filter((chore) => chore.status === 'approved')
  const todo = chores.filter((chore) => chore.status === 'todo')
  const owed = approved.reduce((sum, chore) => sum + chore.amount, 0)
  const nameOf = (chore: Chore) => children.find((child) => child.id === chore.childId)?.name

  return (
    <Screen
      back
      footer={
        approved.length || purchases.length ? (
          <Button onPress={() => router.push('/parent/payday')}>
            {approved.length ? `Payday, ${formatMoney(owed, currency)}` : 'Payday'}
          </Button>
        ) : undefined
      }
      right={<IconButton icon="settings-outline" label="Settings" onPress={() => router.push('/parent/settings')} />}
      title="Parents"
    >
      {review.map((chore) => (
        <ReviewCard chore={chore} key={chore.id} name={nameOf(chore)} />
      ))}

      <View className="gap-1">
        <Heading className="pb-2">Chores</Heading>
        {todo.map((chore) => (
          <View className="min-h-14 flex-row items-center gap-3" key={chore.id}>
            <View className="flex-1">
              <Body className="font-semibold">{chore.title}</Body>
              {children.length > 1 ? <Body className="text-sm text-muted">{nameOf(chore)}</Body> : null}
            </View>
            <Body>{formatMoney(chore.amount, currency)}</Body>
            <IconButton
              className="-mr-3"
              icon="close"
              label={`Remove ${chore.title}`}
              onPress={() => family.removeChore(chore.id)}
            />
          </View>
        ))}
        <View className="pt-2">
          <Button icon="add" onPress={() => router.push('/parent/new-chore')} variant="quiet">
            Add a chore
          </Button>
        </View>
      </View>
    </Screen>
  )
}

function ReviewCard({ chore, name }: { chore: Chore; name: string | undefined }) {
  const { companies, currency } = useMarket()
  const company = companies.find((item) => item.id === chore.companyId)
  return (
    <Card>
      {chore.photoUri ? (
        <Image
          accessibilityLabel={`Photo of ${chore.title}`}
          contentFit="cover"
          source={chore.photoUri}
          style={{ borderRadius: 16, height: 220 }}
        />
      ) : null}
      <View className="flex-row items-center gap-3">
        <Logo name={company?.name ?? ''} size={44} uri={company?.image} />
        <View className="flex-1">
          <Body className="font-semibold text-lg">{chore.title}</Body>
          <Body className="text-muted">
            {name} wants {company?.name}
          </Body>
        </View>
        <Text className="font-display text-xl tabular-nums text-foreground">{formatMoney(chore.amount, currency)}</Text>
      </View>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Button onPress={() => family.sendBack(chore.id)} variant="quiet">
            Not yet
          </Button>
        </View>
        <View className="flex-1">
          <Button
            onPress={() => {
              family.approve(chore.id)
              void schedulePaydayReminder()
            }}
          >
            Approve
          </Button>
        </View>
      </View>
    </Card>
  )
}
