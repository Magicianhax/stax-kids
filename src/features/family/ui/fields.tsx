import { Text, TextInput, type TextInputProps, View } from 'react-native'

import { useTheme } from '@/features/shell/data-access/use-theme'

type FieldProps = Pick<TextInputProps, 'autoFocus' | 'keyboardType' | 'maxLength'> & {
  label: string
  value: string
  onChange: (value: string) => void
  onSubmit?: () => void
}

export function Field({ label, onChange, onSubmit, ...props }: FieldProps) {
  const { accent } = useTheme()
  return (
    <View className="gap-3">
      <Text className="font-display text-xl text-foreground">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        className="min-h-14 rounded-2xl bg-surface px-4 font-semibold text-lg text-foreground"
        cursorColor={accent}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        returnKeyType="done"
        selectionColor={accent}
        {...props}
      />
    </View>
  )
}

/** A first name or nickname is all the app ever asks about a child. */
export function NameField(props: Omit<FieldProps, 'label'>) {
  return <Field label="Child's nickname" maxLength={20} {...props} />
}
