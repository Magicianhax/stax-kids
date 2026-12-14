import { Alert } from 'react-native'

import { api, ApiError } from '@/features/market/api'

/** Asks a parent before any money can move. False when they stay in practice, or cannot buy where they are. */
export async function askForRealMoney(): Promise<boolean> {
  try {
    const { canBuy } = await api.region()
    if (!canBuy) {
      Alert.alert(
        'Not available in your country',
        'These stocks cannot be bought where you are. Practice works everywhere.',
      )
      return false
    }
  } catch (error) {
    Alert.alert('Try again', error instanceof ApiError ? error.message : 'Something went wrong.')
    return false
  }
  return new Promise((resolve) => {
    Alert.alert(
      'Use real money?',
      'Paydays will spend USDC from your wallet on tokenized stocks. Their price can go down, and you can lose money. You must be an adult who is allowed to buy them where you live.',
      [
        { onPress: () => resolve(false), style: 'cancel', text: 'Stay in practice' },
        { onPress: () => resolve(true), text: 'I agree' },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    )
  })
}
