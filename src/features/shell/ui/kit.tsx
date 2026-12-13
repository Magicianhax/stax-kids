import Ionicons from '@expo/vector-icons/Ionicons'
import { router } from 'expo-router'
import { cn } from 'heroui-native/utils'
import type { ComponentProps, PropsWithChildren, ReactNode } from 'react'
import { ActivityIndicator, Pressable, ScrollView, Text, type TextProps, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useTheme } from '@/features/shell/data-access/use-theme'

export type IconName = ComponentProps<typeof Ionicons>['name']

type ScreenProps = PropsWithChildren<{
  title?: string
  back?: boolean
  right?: ReactNode
  /** Stays in reach at the bottom while the content scrolls. */
  footer?: ReactNode
}>

export function Screen({ back, children, footer, right, title }: ScreenProps) {
  const insets = useSafeAreaInsets()
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      {title || back || right ? (
        <View className="min-h-14 flex-row items-center gap-2 px-5">
          {back ? <IconButton className="-ml-3" icon="arrow-back" label="Back" onPress={() => router.back()} /> : null}
          <Text accessibilityRole="header" className="flex-1 font-display text-2xl text-foreground" numberOfLines={1}>
            {title}
          </Text>
          {right}
        </View>
      ) : null}
      <ScrollView
        contentContainerClassName="gap-6 px-5 pt-2"
        contentContainerStyle={{ paddingBottom: footer ? 24 : insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {footer ? (
        <View className="gap-3 px-5 pt-3" style={{ paddingBottom: insets.bottom + 16 }}>
          {footer}
        </View>
      ) : null}
    </View>
  )
}

export function Heading({ children, className }: PropsWithChildren<{ className?: string }>) {
  return (
    <Text accessibilityRole="header" className={cn('font-display text-xl text-foreground', className)}>
      {children}
    </Text>
  )
}

export function Body({ className, ...props }: TextProps) {
  return <Text className={cn('font-normal text-base text-foreground', className)} {...props} />
}

type ButtonProps = {
  children: string
  onPress: () => void
  disabled?: boolean
  icon?: IconName
  loading?: boolean
  variant?: 'primary' | 'quiet'
}

export function Button({ children, disabled, icon, loading, onPress, variant = 'primary' }: ButtonProps) {
  const { foreground, onAccent } = useTheme()
  const color = variant === 'quiet' ? foreground : onAccent
  const isDisabled = disabled || loading
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: isDisabled }}
      className={cn(
        'min-h-14 flex-row items-center justify-center gap-2 rounded-2xl px-5 active:opacity-80',
        variant === 'primary' ? 'bg-accent' : 'bg-default',
        isDisabled && !loading && 'opacity-40',
      )}
      disabled={isDisabled}
      onPress={onPress}
    >
      {loading ? <ActivityIndicator color={color} /> : icon ? <Ionicons color={color} name={icon} size={20} /> : null}
      <Text className="font-semibold text-lg" style={{ color }}>
        {children}
      </Text>
    </Pressable>
  )
}

export function IconButton(props: { icon: IconName; label: string; onPress: () => void; className?: string }) {
  const { foreground } = useTheme()
  return (
    <Pressable
      accessibilityLabel={props.label}
      accessibilityRole="button"
      className={cn('size-12 items-center justify-center rounded-full active:bg-default', props.className)}
      onPress={props.onPress}
    >
      <Ionicons color={foreground} name={props.icon} size={24} />
    </Pressable>
  )
}

/** Pick one of a few values. */
export function Choice<T extends string | number>(props: {
  options: { label: string; value: T }[]
  value: T | undefined
  onChange: (value: T) => void
}) {
  return (
    <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
      {props.options.map((option) => {
        const selected = option.value === props.value
        return (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            className={cn(
              'min-h-12 justify-center rounded-full px-4 active:opacity-80',
              selected ? 'bg-accent' : 'bg-default',
            )}
            key={option.value}
            onPress={() => props.onChange(option.value)}
          >
            <Text className={cn('font-semibold text-base', selected ? 'text-accent-foreground' : 'text-foreground')}>
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export function Card({ children, className }: PropsWithChildren<{ className?: string }>) {
  return <View className={cn('gap-4 rounded-3xl bg-surface p-4', className)}>{children}</View>
}
