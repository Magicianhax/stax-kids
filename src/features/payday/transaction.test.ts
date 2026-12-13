import {
  type Address,
  appendTransactionMessageInstruction,
  blockhash,
  compileTransaction,
  createTransactionMessage,
  generateKeyPairSigner,
  getBase58Decoder,
  getTransactionEncoder,
  type KeyPairSigner,
  partiallySignTransaction,
  pipe,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
} from '@solana/kit'
import { getAddMemoInstruction } from '@solana-program/memo'
import { describe, expect, it } from 'vitest'

import { inBatches } from '../wallet/in-batches'
import { readOwnSignature, readPurchase, toBase64 } from './transaction'

const bytes = (transaction: Parameters<ReturnType<typeof getTransactionEncoder>['encode']>[0]) =>
  new Uint8Array(getTransactionEncoder().encode(transaction))

/** A transaction the family signs and `feePayer` pays for. */
function build(feePayer: Address, family: KeyPairSigner) {
  return compileTransaction(
    pipe(
      createTransactionMessage({ version: 0 }),
      (message) => setTransactionMessageFeePayer(feePayer, message),
      (message) =>
        setTransactionMessageLifetimeUsingBlockhash(
          { blockhash: blockhash('11111111111111111111111111111111'), lastValidBlockHeight: 1n },
          message,
        ),
      (message) =>
        appendTransactionMessageInstruction(getAddMemoInstruction({ memo: 'payday', signers: [family] }), message),
    ),
  )
}

describe('reading a purchase', () => {
  it('finds the family signature when the family pays the fee', async () => {
    const family = await generateKeyPairSigner()
    const transaction = build(family.address, family)
    const signed = await partiallySignTransaction([family.keyPair], transaction)

    expect(readPurchase(toBase64(bytes(transaction)), family.address)).toEqual(bytes(transaction))
    expect(readOwnSignature(bytes(signed), family.address)).toBe(
      getBase58Decoder().decode(signed.signatures[family.address]!),
    )
  })

  it('finds the family signature when someone else pays the fee and signs first', async () => {
    const [jupiter, family] = [await generateKeyPairSigner(), await generateKeyPairSigner()]
    const signed = await partiallySignTransaction([family.keyPair], build(jupiter.address, family))

    expect(Object.keys(signed.signatures)[0]).toBe(jupiter.address)
    expect(readOwnSignature(bytes(signed), family.address)).toBe(
      getBase58Decoder().decode(signed.signatures[family.address]!),
    )
  })

  it('refuses a purchase made for another wallet, or one that was not signed', async () => {
    const [family, stranger] = [await generateKeyPairSigner(), await generateKeyPairSigner()]
    const unsigned = bytes(build(family.address, family))
    expect(() => readPurchase(toBase64(unsigned), stranger.address)).toThrow('not made for your wallet')
    expect(() => readOwnSignature(unsigned, family.address)).toThrow('did not sign')
  })
})

describe('signing in batches', () => {
  it('keeps the order and respects the limit', async () => {
    const sizes: number[] = []
    const result = await inBatches([1, 2, 3, 4, 5], 2, async (batch) => {
      sizes.push(batch.length)
      return batch.map((item) => item * 10)
    })
    expect(result).toEqual([10, 20, 30, 40, 50])
    expect(sizes).toEqual([2, 2, 1])
  })

  it('stops if the wallet leaves one out', async () => {
    await expect(inBatches([1, 2], 10, async () => [1])).rejects.toThrow('did not sign every purchase')
  })
})
