import { Image } from 'expo-image'
import { router } from 'expo-router'
import { View } from 'react-native'

import type { Chore } from '@/features/family/family'
import { choreIcon } from '@/features/family/chore-icon'
import { family, useFamily } from '@/features/family/family-store'
import { formatMoney } from '@/features/market/money'
import { Logo } from '@/features/market/ui'
import { useMarket } from '@/features/market/use-market'
import { schedulePaydayReminder } from '@/features/payday/reminder'
import { IconTile } from '@/features/shell/ui/icon'
import { Button, IconButton, List, Row, Screen, Section } from '@/features/shell/ui/kit'

export default function ParentScreen() {
  const { children, chores, currency, purchases } = useFamily()
  const review = chores.filter((chore) => chore.status === 'review')
  const approved = chores.filter((chore) => chore.status === 'approved')
  const todo = chores.filter((chore) => chore.status === 'todo')
  const owed = approved.reduce((sum, chore) => sum + chore.amount, 0)
  const nameOf = (chore: Chore) => children.find((child) => child.id === chore.childId)?.name

  return (
    <Screen
      footer={
        approved.length || purchases.length ? (
          <Button onPress={() => router.push('/parent/payday')}>
            {approved.length ? `Payday, ${formatMoney(owed, currency)}` : 'Payday'}
          </Button>
        ) : undefined
      }
      right={<IconButton icon="cog-outline" label="Settings" onPress={() => router.push('/parent/settings')} />}
      title="Parents"
    >
      {review.map((chore) => (
        <ReviewCard chore={chore} key={chore.id} name={nameOf(chore)} />
      ))}

      <Section title="Chores">
        {todo.length ? (
          <List>
            {todo.map((chore) => (
              <Row
                key={chore.id}
                leading={<IconTile name={choreIcon(chore.title)} />}
                note={children.length > 1 ? nameOf(chore) : undefined}
                title={chore.title}
                trailing={
                  <View className="-mr-3">
                    <IconButton
                      icon="close"
                      label={`Remove ${chore.title}`}
                      onPress={() => family.removeChore(chore.id)}
                    />
                  </View>
                }
                value={formatMoney(chore.amount, currency)}
              />
            ))}
          </List>
        ) : null}
        <Button icon="plus" onPress={() => router.push('/parent/new-chore')} variant="quiet">
          Add a chore
        </Button>
      </Section>
    </Screen>
  )
}

function ReviewCard({ chore, name }: { chore: Chore; name: string | undefined }) {
  const { companies, currency } = useMarket()
  const company = companies.find((item) => item.id === chore.companyId)
  return (
    <View className="overflow-hidden rounded-3xl bg-surface">
      {chore.photoUri ? (
        <Image
          accessibilityLabel={`Photo of ${chore.title}`}
          contentFit="cover"
          source={chore.photoUri}
          style={{ height: 232 }}
        />
      ) : null}
      <Row
        leading={<Logo company={company} />}
        note={company ? `${name} wants ${company.name}` : name}
        title={chore.title}
        value={formatMoney(chore.amount, currency)}
      />
      <View className="flex-row gap-3 px-4 pb-4 pt-1">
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
    </View>
  )
}
