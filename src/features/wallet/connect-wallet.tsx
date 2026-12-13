import { Button } from '@/features/shell/ui/kit'
import { SeekerConnectButton } from './seeker'
import { useWallet } from './use-wallet'
import { useWalletErrors } from './use-wallet-errors'

/** The one way to connect: Seeker's own button on a Seeker, ours on every other phone. */
export function ConnectWallet() {
  const { connect, isReady, isSeeker } = useWallet()
  const showError = useWalletErrors()
  const onPress = () => void connect().catch(showError)
  // A native view that cannot measure itself. 56 is the height it was designed at.
  if (isSeeker) return <SeekerConnectButton onPress={onPress} style={{ height: 56 }} />
  return (
    <Button loading={!isReady} onPress={onPress}>
      Connect wallet
    </Button>
  )
}
