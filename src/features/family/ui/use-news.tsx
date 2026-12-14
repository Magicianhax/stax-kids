import { useToast } from 'heroui-native/toast'
import { useEffect } from 'react'
import { View } from 'react-native'

import { Icon } from '@/features/shell/ui/icon'
import { onFamilyChange } from '../family-store'
import { getNews } from '../news'

/** Shows a message on screen whenever something happens in the family. Runs once, for the whole app. */
export function useNews() {
  const { toast } = useToast()
  useEffect(
    () =>
      onFamilyChange((before, after) => {
        for (const { icon, isBad, note, title } of getNews(before, after, Date.now())) {
          toast.show({
            description: note,
            duration: isBad ? 8_000 : 3_500,
            icon: (
              <View className={`size-10 items-center justify-center rounded-full ${isBad ? 'bg-look-1' : 'bg-look-3'}`}>
                <Icon className="text-look-foreground" name={icon} />
              </View>
            ),
            label: title,
          })
        }
      }),
    [toast],
  )
}
