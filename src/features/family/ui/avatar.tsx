import { View } from 'react-native'

import { Icon } from '@/features/shell/ui/icon'
import type { Child } from '../family'
import { type Colour, defaultLook } from '../profile'

/** Written out in full, because the build only keeps the classes it can read. */
export const AVATAR_COLOURS: Record<Colour, string> = {
  1: 'bg-look-1',
  2: 'bg-look-2',
  3: 'bg-look-3',
  4: 'bg-look-4',
  5: 'bg-look-5',
  6: 'bg-look-6',
}

export function Avatar({ child, size = 40 }: { child: Pick<Child, 'avatar' | 'colour'>; size?: number }) {
  const look = { ...defaultLook(0), ...child }
  return (
    <View
      accessible={false}
      className={`items-center justify-center rounded-full ${AVATAR_COLOURS[look.colour]}`}
      style={{ height: size, width: size }}
    >
      <Icon className="text-look-foreground" name={look.avatar} size={Math.round(size * 0.6)} />
    </View>
  )
}
