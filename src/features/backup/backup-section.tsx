import { Alert } from 'react-native'

import { Body, Button, List, Row, Section } from '@/features/shell/ui/kit'
import { useWallet } from '@/features/wallet/use-wallet'
import { useBackupProblem, useVault } from './backup'
import { useBackup } from './use-backup'

/** In Settings: is the family saved, and what to do when it is not. */
export function BackupSection() {
  const { address } = useWallet()
  const vault = useVault()
  const problem = useBackupProblem()
  const { forget, resolve, start } = useBackup()
  if (!address && !vault) return null

  function askToForget() {
    Alert.alert('Delete the saved copy?', 'Your family stays on this phone, but a new phone cannot bring it back.', [
      { style: 'cancel', text: 'Keep it' },
      { onPress: () => forget.mutate(), style: 'destructive', text: 'Delete' },
    ])
  }

  const isOtherWallet = Boolean(address && vault && address !== vault.wallet)
  return (
    <Section title="Saved copy">
      {vault ? (
        <List>
          <Row title={problem === 'conflict' ? 'Changed on another phone' : 'Family'} value={statusOf(problem)} />
        </List>
      ) : null}
      {problem === 'conflict' ? (
        <Button loading={resolve.isPending} onPress={() => resolve.mutate()}>
          Choose which to keep
        </Button>
      ) : null}
      {!vault || isOtherWallet ? (
        <Button loading={start.isPending} onPress={() => start.mutate()} variant={vault ? 'quiet' : 'primary'}>
          {vault ? 'Move it to this wallet' : 'Save my family'}
        </Button>
      ) : null}
      {vault ? (
        <Button loading={forget.isPending} onPress={askToForget} variant="quiet">
          Delete saved copy
        </Button>
      ) : (
        <Body className="px-1 text-muted">Photos stay on this phone.</Body>
      )}
    </Section>
  )
}

function statusOf(problem: ReturnType<typeof useBackupProblem>) {
  if (problem === 'conflict') return undefined
  return problem === 'offline' ? 'Waiting for internet' : 'Saved'
}
