import type { Address } from '@solana/kit'
import { useState } from 'react'
import { Linking } from 'react-native'

import { BackupSection } from '@/features/backup/backup-section'
import { family, useFamily } from '@/features/family/family-store'
import { Avatar } from '@/features/family/ui/avatar'
import { NameField } from '@/features/family/ui/fields'
import { askForRealMoney } from '@/features/payday/real-money'
import { setAppearance, useAppearance } from '@/features/shell/data-access/appearance'
import { Body, Button, List, Row, Screen, Section, Segmented } from '@/features/shell/ui/kit'
import { useGetPrimarySkrDomain } from '@/features/wallet/data-access/use-get-primary-skr-domain'
import { useHasSeekerGenesisToken } from '@/features/wallet/data-access/use-has-seeker-genesis-token'
import { ConnectWallet } from '@/features/wallet/connect-wallet'
import { useWallet } from '@/features/wallet/use-wallet'
import { useWalletErrors } from '@/features/wallet/use-wallet-errors'
import { ellipsify } from '@/features/wallet/util/ellipsify'

const SITE = 'https://kids.stax.best'

export default function SettingsScreen() {
  const { children, practice, purchases } = useFamily()
  const { address, disconnect } = useWallet()
  const appearance = useAppearance()
  const showError = useWalletErrors()
  const [name, setName] = useState('')

  async function changeMode(next: string) {
    if (next === 'practice') family.setPractice(true)
    else if (await askForRealMoney()) family.setPractice(false)
  }

  function addChild() {
    family.addChild(name.trim())
    setName('')
  }

  return (
    <Screen title="Settings">
      <Section title="Paydays">
        {purchases.length ? (
          <Body className="text-muted">You can change this when the last payday is finished.</Body>
        ) : (
          <Segmented
            onChange={(next) => void changeMode(next)}
            options={[
              { label: 'Practice', value: 'practice' },
              { label: 'Real money', value: 'real' },
            ]}
            value={practice ? 'practice' : 'real'}
          />
        )}
      </Section>

      <Section title="Wallet">
        {address ? (
          <>
            <WalletName address={address} />
            <Button onPress={() => void disconnect().catch(showError)} variant="quiet">
              Disconnect
            </Button>
          </>
        ) : (
          <ConnectWallet />
        )}
      </Section>

      <BackupSection />

      <Section title="Children">
        <List>
          {children.map((child) => (
            <Row key={child.id} leading={<Avatar child={child} />} title={child.name} />
          ))}
        </List>
      </Section>

      <Section title="Add a child">
        <NameField onChange={setName} value={name} />
        <Button disabled={!name.trim()} onPress={addChild} variant="quiet">
          Add child
        </Button>
      </Section>

      <Section title="Appearance">
        <Segmented
          onChange={setAppearance}
          options={[
            { label: 'Light', value: 'light' },
            { label: 'Dark', value: 'dark' },
          ]}
          value={appearance}
        />
      </Section>

      <Section title="About">
        <List>
          <Row onPress={() => void Linking.openURL(`${SITE}/privacy`)} role="link" title="Privacy" />
          <Row onPress={() => void Linking.openURL(`${SITE}/terms`)} role="link" title="Terms" />
        </List>
      </Section>
    </Screen>
  )
}

function WalletName({ address }: { address: Address }) {
  const domain = useGetPrimarySkrDomain(address)
  const seeker = useHasSeekerGenesisToken(address)
  return (
    <Body className="px-1">
      {typeof domain.data === 'string' ? domain.data : ellipsify(address)}
      {seeker.data ? ', on Seeker' : ''}
    </Body>
  )
}
