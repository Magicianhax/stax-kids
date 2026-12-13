import {
  type Address,
  getBase58Decoder,
  getBase64Decoder,
  getBase64Encoder,
  getTransactionDecoder,
  type ReadonlyUint8Array,
} from '@solana/kit'

/** The purchase as bytes, once it is certain that the family wallet is asked to sign it. */
export function readPurchase(base64: string, wallet: string): Uint8Array {
  const bytes = new Uint8Array(getBase64Encoder().encode(base64))
  if (!(wallet in getTransactionDecoder().decode(bytes).signatures)) {
    throw new Error('This purchase was not made for your wallet.')
  }
  return bytes
}

/**
 * The family wallet's own signature. Jupiter signs first when it pays the fee, so this is not always
 * the transaction id, but it is known before the purchase is sent and can always be looked up.
 */
export function readOwnSignature(signed: ReadonlyUint8Array, wallet: string): string {
  const signature = getTransactionDecoder().decode(signed).signatures[wallet as Address]
  if (!signature) throw new Error('The wallet did not sign this payday.')
  return getBase58Decoder().decode(signature)
}

export function toBase64(bytes: ReadonlyUint8Array): string {
  return getBase64Decoder().decode(bytes)
}
