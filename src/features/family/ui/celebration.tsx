import * as Haptics from 'expo-haptics'
import { useEffect } from 'react'
import { Modal, Text, useWindowDimensions, View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import type { Company } from '@/features/market/api'
import { formatMoney } from '@/features/market/money'
import { Logo } from '@/features/market/ui'
import { Button, Figure } from '@/features/shell/ui/kit'
import type { Chore } from '../family'
import { COLOURS } from '../profile'
import { AVATAR_COLOURS } from './avatar'

const PIECES = 28

type CelebrationProps = {
  chores: Chore[]
  companies: Company[]
  currency: string
  rate: number
  onClose: () => void
}

/** Shown once, the first time a child opens the app after a payday. */
export function Celebration({ chores, companies, currency, onClose, rate }: CelebrationProps) {
  const insets = useSafeAreaInsets()
  const still = useReducedMotion()
  const totals = new Map<string, number>()
  for (const { companyId, slice } of chores) {
    if (companyId && slice) totals.set(companyId, (totals.get(companyId) ?? 0) + slice.usd)
  }
  const earned = [...totals.values()].reduce((sum, usd) => sum + usd, 0)

  useEffect(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  }, [])

  return (
    <Modal animationType="fade" navigationBarTranslucent onRequestClose={onClose} statusBarTranslucent visible>
      <View className="flex-1 bg-background" style={{ paddingBottom: insets.bottom + 16, paddingTop: insets.top }}>
        {still ? null : (
          <View aria-hidden className="absolute inset-0 overflow-hidden" pointerEvents="none">
            {Array.from({ length: PIECES }, (_, i) => (
              <Piece index={i} key={i} />
            ))}
          </View>
        )}
        <View className="w-full max-w-[560px] flex-1 items-center justify-center gap-8 self-center px-6">
          <View className="items-center gap-2">
            <Text accessibilityRole="header" className="font-semibold text-2xl text-foreground">
              Payday!
            </Text>
            <Figure>{formatMoney(earned * rate, currency)}</Figure>
          </View>
          <View className="flex-row flex-wrap justify-center gap-5">
            {[...totals].map(([companyId, usd], i) => {
              const company = companies.find((item) => item.id === companyId)
              return (
                <Animated.View
                  className="w-24 items-center gap-2"
                  entering={ZoomIn.springify()
                    .damping(15)
                    .delay(150 + i * 110)}
                  key={companyId}
                >
                  <Logo company={company} size={72} />
                  <Text className="text-center font-semibold text-base text-foreground" numberOfLines={1}>
                    {company?.name}
                  </Text>
                  <Text className="font-normal text-sm tabular-nums text-up">+{formatMoney(usd * rate, currency)}</Text>
                </Animated.View>
              )
            })}
          </View>
        </View>
        <View className="w-full max-w-[560px] self-center px-4">
          <Button onPress={onClose}>See my savings</Button>
        </View>
      </View>
    </Modal>
  )
}

/** One falling block. Its place comes from its number, so it never jumps when the screen redraws. */
function Piece({ index }: { index: number }) {
  const { height, width } = useWindowDimensions()
  const spread = (index * 0.618) % 1
  const size = 12 + (index % 4) * 5
  const fall = useSharedValue(0)

  useEffect(() => {
    fall.set(withDelay((index % 9) * 110, withTiming(1, { duration: 2200 + (index % 5) * 260, easing: Easing.linear })))
  }, [fall, index])

  const style = useAnimatedStyle(() => ({
    opacity: fall.value > 0.85 ? (1 - fall.value) / 0.15 : 1,
    transform: [
      { translateY: -40 + fall.value * (height + 80) },
      { translateX: Math.sin(fall.value * 6 + index) * 18 },
      { rotate: `${fall.value * 320 + index * 40}deg` },
    ],
  }))

  return (
    <Animated.View style={[{ height: size, left: spread * width, position: 'absolute', width: size }, style]}>
      <View className={`flex-1 rounded-md ${AVATAR_COLOURS[COLOURS[index % COLOURS.length]]}`} />
    </Animated.View>
  )
}
