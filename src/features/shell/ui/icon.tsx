import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'
import type { ComponentProps } from 'react'
import { View } from 'react-native'
import { withUniwind } from 'uniwind'

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name']

const Glyph = withUniwind(MaterialCommunityIcons)

type IconProps = { className?: string; color?: string; name: string; size?: number }

/** The one icon set. Names are checked against it in profile.test.ts. */
export function Icon({ className = '', color, name, size = 22 }: IconProps) {
  return <Glyph className={className} color={color} name={name as IconName} size={size} />
}

/** A chore or a goal, as a picture. */
export function IconTile({ name, size = 44 }: { name: string; size?: number }) {
  return (
    <View className="items-center justify-center rounded-2xl bg-default" style={{ height: size, width: size }}>
      <Icon className="text-foreground" name={name} size={Math.round(size * 0.5)} />
    </View>
  )
}
