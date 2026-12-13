import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications/build/NotificationChannelManager.types'

const ID = 'payday'
const CHANNEL = 'payday'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
})

/** Remind the parent next Saturday at 10:00. Asking again replaces the earlier reminder. */
export async function schedulePaydayReminder() {
  const permission = await Notifications.requestPermissionsAsync()
  if (!permission.granted) return
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    importance: AndroidImportance.DEFAULT,
    name: 'Payday',
  })
  await Notifications.scheduleNotificationAsync({
    content: { body: 'Chores are waiting to be paid.', data: { url: '/parent/payday' }, title: 'It is payday' },
    identifier: ID,
    trigger: {
      channelId: CHANNEL,
      date: nextSaturday(new Date()),
      type: Notifications.SchedulableTriggerInputTypes.DATE,
    },
  })
}

export function cancelPaydayReminder() {
  return Notifications.cancelScheduledNotificationAsync(ID)
}

function nextSaturday(now: Date): Date {
  const date = new Date(now)
  date.setHours(10, 0, 0, 0)
  date.setDate(date.getDate() + ((6 - date.getDay() + 7) % 7))
  if (date <= now) date.setDate(date.getDate() + 7)
  return date
}
