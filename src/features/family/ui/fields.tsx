import { Text, TextInput, type TextInputProps, View } from 'react-native'

import { useTheme } from '@/features/shell/data-access/use-theme'
import { Section } from '@/features/shell/ui/kit'

type FieldProps = Pick<TextInputProps, 'maxLength'> & {
  label: string
  value: string
  onChange: (value: string) => void
  onSubmit?: () => void
}

export function Field({ label, maxLength, onChange, onSubmit, value }: FieldProps) {
  const { accent } = useTheme()
  return (
    <Section title={label}>
      <TextInput
        accessibilityLabel={label}
        className="h-14 rounded-2xl border-2 border-transparent bg-surface px-4 font-semibold text-base text-foreground focus:border-accent"
        cursorColor={accent}
        maxLength={maxLength}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        returnKeyType="done"
        selectionColor={accent}
        value={value}
      />
    </Section>
  )
}

/** The amount is the first thing on the screen, as large as a balance. */
export function AmountField(props: {
  currency: string
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const { accent, muted } = useTheme()
  return (
    <View className="items-center gap-1 pt-2">
      <TextInput
        accessibilityLabel={`${props.label}, ${props.currency.toUpperCase()}`}
        autoFocus
        className="w-full text-center font-semibold text-6xl tabular-nums tracking-tight text-foreground"
        cursorColor={accent}
        keyboardType="decimal-pad"
        maxLength={9}
        onChangeText={props.onChange}
        placeholder="0"
        placeholderTextColor={muted}
        selectionColor={accent}
        value={props.value}
      />
      <Text className="font-semibold text-base text-muted">{props.currency.toUpperCase()}</Text>
    </View>
  )
}

/** A first name or nickname is all the app ever asks about a child. */
export function NameField(props: Omit<FieldProps, 'label'>) {
  return <Field label="Child's nickname" maxLength={20} {...props} />
}
