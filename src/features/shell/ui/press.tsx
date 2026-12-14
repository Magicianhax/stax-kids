import * as Haptics from 'expo-haptics'
import type { ReactNode } from 'react'
import { Keyboard, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'

type PressProps = Omit<PressableProps, 'children' | 'style'> & {
  children: ReactNode
  /** Where it sits. Everything inside shrinks together. */
  style?: StyleProp<ViewStyle>
  /** For colours and sizes worked out in code, where a class cannot say it. */
  tint?: ViewStyle
}

/** Something to press that gives a little under the finger, with a tick from the phone. */
export function Press({ children, className, onPress, onPressIn, style, tint, ...props }: PressProps) {
  const still = useReducedMotion()
  const scale = useSharedValue(1)
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))
  return (
    <Animated.View style={[style, animated]}>
      <Pressable
        className={className}
        style={tint}
        onPress={(event) => {
          Keyboard.dismiss()
          onPress?.(event)
        }}
        onPressIn={(event) => {
          if (!still) scale.set(withTiming(0.97, { duration: 90 }))
          void Haptics.selectionAsync()
          onPressIn?.(event)
        }}
        onPressOut={() => scale.set(withTiming(1, { duration: 160 }))}
        {...props}
      >
        {children}
      </Pressable>
    </Animated.View>
  )
}
