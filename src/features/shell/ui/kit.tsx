import { router } from 'expo-router'
import { Select } from 'heroui-native/select'
import { cn } from 'heroui-native/utils'
import { Children, Fragment, type PropsWithChildren, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  type TextProps,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useTheme } from '@/features/shell/data-access/use-theme'
import { Icon, type IconName } from './icon'
import { Press } from './press'

type ScreenProps = PropsWithChildren<{
  /** Replaces the title bar. */
  header?: ReactNode
  title?: string
  /** Small, beside the title. */
  titleIcon?: ReactNode
  right?: ReactNode
  /** Stays in reach at the bottom while the content scrolls. */
  footer?: ReactNode
}>

export function Screen({ children, footer, header, right, title, titleIcon }: ScreenProps) {
  const insets = useSafeAreaInsets()
  return (
    // The app draws behind the keyboard, so without this it would cover the footer.
    <KeyboardAvoidingView behavior="padding" className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      {header ?? (
        <View className="h-14 flex-row items-center px-2">
          <IconButton icon="chevron-left" label="Back" onPress={() => router.back()} />
          <View className="flex-1 flex-row items-center justify-center gap-2">
            {titleIcon}
            <Text accessibilityRole="header" className="shrink font-semibold text-lg text-foreground" numberOfLines={1}>
              {title}
            </Text>
          </View>
          {right ?? <View className="size-12" />}
        </View>
      )}
      <ScrollView
        contentContainerClassName="w-full max-w-[560px] gap-7 self-center px-4 pt-2"
        contentContainerStyle={{ paddingBottom: footer ? 24 : insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {footer ? (
        <View className="w-full max-w-[560px] self-center px-4 pt-3" style={{ paddingBottom: insets.bottom + 16 }}>
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  )
}

/** A heading with what belongs to it. */
export function Section({ children, title }: PropsWithChildren<{ title: string }>) {
  return (
    <View className="gap-3">
      <Text accessibilityRole="header" className="px-1 font-semibold text-xl text-foreground">
        {title}
      </Text>
      {children}
    </View>
  )
}

export function Body({ className, ...props }: TextProps) {
  return <Text className={cn('font-normal text-base text-foreground', className)} {...props} />
}

/** The one large number on a screen. */
export function Figure({ children, className }: { children: string; className?: string }) {
  return (
    <Text
      adjustsFontSizeToFit
      className={cn('font-bold text-6xl tabular-nums tracking-tight text-foreground', className)}
      numberOfLines={1}
    >
      {children}
    </Text>
  )
}

/** Rows on one surface, with a line between them. */
export function List({ children }: PropsWithChildren) {
  return (
    <View className="overflow-hidden rounded-3xl bg-surface">
      {Children.toArray(children).map((row, i) => (
        <Fragment key={i}>
          {i ? <View className="ml-4 h-px bg-border" /> : null}
          {row}
        </Fragment>
      ))}
    </View>
  )
}

type RowProps = {
  title: string
  leading?: ReactNode
  note?: string
  onPress?: () => void
  role?: 'button' | 'link'
  trailing?: ReactNode
  value?: string
  valueNote?: ReactNode
}

export function Row({ leading, note, onPress, role = 'button', title, trailing, value, valueNote }: RowProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? role : undefined}
      className={cn('min-h-16 flex-row items-center gap-3 px-4 py-3', onPress && 'active:bg-default')}
      disabled={!onPress}
      onPress={onPress}
    >
      {leading}
      <View className="flex-1 gap-0.5">
        <Text className="font-semibold text-base text-foreground" numberOfLines={1}>
          {title}
        </Text>
        {note ? (
          <Text className="font-normal text-sm text-muted" numberOfLines={2}>
            {note}
          </Text>
        ) : null}
      </View>
      {value || valueNote ? (
        <View className="items-end gap-0.5">
          {value ? <Text className="font-semibold text-base tabular-nums text-foreground">{value}</Text> : null}
          {valueNote}
        </View>
      ) : null}
      {trailing}
    </Pressable>
  )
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
    <Press
      // Without a label of its own, Android keeps reading out "busy" after the loading ends.
      accessibilityLabel={children}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: isDisabled }}
      className={cn(
        'h-14 flex-row items-center justify-center gap-2 rounded-full px-5',
        variant === 'primary' ? 'bg-accent' : 'bg-default',
        isDisabled && !loading && 'opacity-40',
      )}
      disabled={isDisabled}
      onPress={onPress}
    >
      {loading ? <ActivityIndicator color={color} /> : icon ? <Icon color={color} name={icon} size={20} /> : null}
      <Text
        className={cn('font-semibold text-base', variant === 'quiet' ? 'text-foreground' : 'text-accent-foreground')}
      >
        {children}
      </Text>
    </Press>
  )
}

type IconButtonProps = { filled?: boolean; icon: IconName; label: string; onPress: () => void }

export function IconButton(props: IconButtonProps) {
  return (
    <Pressable
      accessibilityLabel={props.label}
      accessibilityRole="button"
      className={cn(
        'size-12 items-center justify-center rounded-full',
        props.filled ? 'bg-default active:opacity-80' : 'active:bg-default',
      )}
      onPress={props.onPress}
    >
      <Icon className="text-foreground" name={props.icon} size={24} />
    </Pressable>
  )
}

type PickerProps<T> = { options: { label: string; value: T }[]; value: T | undefined; onChange: (value: T) => void }

/** Pick one of a long list. */
export function Dropdown({ label, onChange, options, value }: PickerProps<string> & { label: string }) {
  const selected = options.find((option) => option.value === value)
  return (
    <Select onValueChange={(option) => option && onChange(option.value)} value={selected}>
      <Select.Trigger
        accessibilityLabel={`${label}, ${selected?.label ?? ''}`}
        className="h-14 flex-row items-center justify-between rounded-2xl bg-surface px-4 active:opacity-80"
        variant="unstyled"
      >
        <Text className="font-semibold text-base text-foreground">{selected?.label}</Text>
        <Icon className="text-muted" name="chevron-down" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Overlay />
        <Select.Content align="start" placement="bottom" presentation="popover" width="trigger">
          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 320 }}>
            {options.map((option) => (
              <Select.Item className="min-h-12" key={option.value} label={option.label} value={option.value} />
            ))}
          </ScrollView>
        </Select.Content>
      </Select.Portal>
    </Select>
  )
}

/** Pick one of a few values. */
export function Choice<T extends string | number>({ onChange, options, value }: PickerProps<T>) {
  return (
    <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
      {options.map((option) => {
        const selected = option.value === value
        return (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            className={cn(
              'h-11 justify-center rounded-full px-4 active:opacity-80',
              selected ? 'bg-accent' : 'bg-default',
            )}
            key={option.value}
            onPress={() => {
              Keyboard.dismiss()
              onChange(option.value)
            }}
          >
            <Text className={cn('font-semibold text-sm', selected ? 'text-accent-foreground' : 'text-foreground')}>
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

/** Switch between two or three views. */
export function Segmented<T extends string | number>({ onChange, options, value }: PickerProps<T>) {
  return (
    <View accessibilityRole="radiogroup" className="h-12 flex-row rounded-full bg-default p-1">
      {options.map((option) => {
        const selected = option.value === value
        return (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            className={cn('flex-1 items-center justify-center rounded-full', selected && 'bg-accent')}
            key={option.value}
            onPress={() => onChange(option.value)}
          >
            <Text className={cn('font-semibold text-sm', selected ? 'text-accent-foreground' : 'text-muted')}>
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
