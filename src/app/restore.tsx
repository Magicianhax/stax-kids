import { router } from 'expo-router'
import { useToast } from 'heroui-native/toast'
import { View } from 'react-native'

import { useBackup } from '@/features/backup/use-backup'
import { Icon } from '@/features/shell/ui/icon'
import { Body, Button, Screen } from '@/features/shell/ui/kit'
import { ConnectWallet } from '@/features/wallet/connect-wallet'
import { useWallet } from '@/features/wallet/use-wallet'
import { ellipsify } from '@/features/wallet/util/ellipsify'

/** On a new phone: the same wallet brings the family back. */
export default function RestoreScreen() {
  const { address, disconnect } = useWallet()
  const { restore } = useBackup()
  const { toast } = useToast()

  async function bringBack() {
    const found = await restore.mutateAsync().catch(() => undefined)
    if (found) router.dismissTo('/')
    else if (found === false) toast.show({ label: 'Nothing is saved with this wallet', variant: 'danger' })
  }

  return (
    <Screen
      footer={
        address ? (
          <View className="gap-2">
            <Button loading={restore.isPending} onPress={() => void bringBack()}>
              Bring back my family
            </Button>
            <Button onPress={() => void disconnect()} variant="quiet">
              Use another wallet
            </Button>
          </View>
        ) : (
          <ConnectWallet />
        )
      }
      title="Saved family"
    >
      <View className="items-center gap-5 pt-16">
        <View className="size-28 items-center justify-center rounded-full bg-look-2">
          <Icon className="text-look-foreground" name="account-group" size={64} />
        </View>
        <Body className="text-center">
          {address ? ellipsify(address) : 'Connect the wallet you saved your family with.'}
        </Body>
      </View>
    </Screen>
  )
}
