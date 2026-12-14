import { xchacha20poly1305 } from '@noble/ciphers/chacha.js'
import { ed25519 } from '@noble/curves/ed25519.js'
import { hkdf } from '@noble/hashes/hkdf.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, concatBytes, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js'
import { getBase58Encoder, getBase64Decoder, getBase64Encoder, getUtf8Decoder } from '@solana/kit'

/**
 * Turns one wallet signature into a place to save and a key to lock with. A wallet signs the same
 * words the same way every time, so the same wallet opens the same copy on any phone.
 *
 * Changing a single letter here locks every family out of its saved copy.
 */
export const MESSAGE = [
  'Open my Stax Kids family.',
  '',
  'This is free and moves no money. Only sign it inside the Stax Kids app.',
].join('\n')

const SIGNATURE_LENGTH = 64
const NONCE_LENGTH = 24

export type Keys = { id: string; key: string }

/** `signed` is what the wallet returned: the signature alone, or the message followed by it. */
export function openVault(wallet: string, signed: Uint8Array): Keys {
  const signature = signed.slice(-SIGNATURE_LENGTH)
  const before = signed.slice(0, -SIGNATURE_LENGTH)
  const message = before.length ? before : utf8ToBytes(MESSAGE)
  const owner = new Uint8Array(getBase58Encoder().encode(wallet))
  if (signature.length !== SIGNATURE_LENGTH || !ed25519.verify(signature, message, owner)) {
    throw new Error('This wallet cannot save your family.')
  }
  const derive = (use: string) => bytesToHex(hkdf(sha256, signature, undefined, utf8ToBytes(`stax-kids/${use}`), 32))
  return { id: derive('id'), key: derive('key') }
}

export function lock(text: string, key: string, random: (count: number) => Uint8Array): string {
  const nonce = random(NONCE_LENGTH)
  const locked = xchacha20poly1305(hexToBytes(key), nonce).encrypt(utf8ToBytes(text))
  return getBase64Decoder().decode(concatBytes(nonce, locked))
}

/** Throws when the data was changed by anyone without the key. */
export function unlock(data: string, key: string): string {
  const bytes = new Uint8Array(getBase64Encoder().encode(data))
  const text = xchacha20poly1305(hexToBytes(key), bytes.slice(0, NONCE_LENGTH)).decrypt(bytes.slice(NONCE_LENGTH))
  return getUtf8Decoder().decode(text)
}

export const digestOf = (text: string) => bytesToHex(sha256(utf8ToBytes(text)))
