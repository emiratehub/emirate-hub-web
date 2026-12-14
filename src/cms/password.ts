import { createHash } from 'node:crypto'

import common from './common-passwords.json'

/** REQ-051 and ADR-0023 P1: the password rule. */
const MIN_LENGTH = 12
const MIN_DIFFERENT_CHARACTERS = 5
const FINGERPRINT_LENGTH = 8

export const fingerprint = (text: string) =>
  createHash('sha256').update(text).digest('base64').slice(0, FINGERPRINT_LENGTH)

/** Made by scripts/make-common-passwords.ts. */
const COMMON = new Set(common.fingerprints.match(new RegExp(`.{${FINGERPRINT_LENGTH}}`, 'g')))

/** Words often joined together, such as "adminadmin" or "welcome-login". */
const COMMON_WORDS =
  /password|passwort|qwertyuiop|qwerty|asdfghjkl|asdfgh|zxcvbnm|abcdefghijkl|abcdef|administrator|admin|welcome|letmein|iloveyou|changeme|default|secret|login|user|test|hello|monkey|dragon|football|sunshine|princess|dubai|abc/g

const SWAPS: Record<string, string> = { '@': 'a', '4': 'a', '3': 'e', '!': 'i', '0': 'o', $: 's', '5': 's', '7': 't' }
const undoSwaps = (text: string, one: string) =>
  text.replace(/[@43!0$57]/g, (c) => SWAPS[c]).replace(/1/g, one)

const onlyLettersAndDigits = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

const isCommon = (password: string) => {
  const lower = password.toLowerCase()
  const core = lower.replace(/^[^\p{L}]+/u, '').replace(/[^\p{L}]+$/u, '') // "P@ssw0rd1234" → "p@ssw0rd"
  const versions = [lower, core].flatMap((v) => [v, undoSwaps(v, 'i'), undoSwaps(v, 'l')])
  return versions.some((version) => {
    const plain = onlyLettersAndDigits(version)
    const once = plain.replace(/^(.+?)\1+$/u, '$1') // "michaelmichael" → "michael"
    const lettersLeft = plain.replace(COMMON_WORDS, '').replace(/\p{N}/gu, '')
    return !lettersLeft || [version, plain, once].some((text) => COMMON.has(fingerprint(text)))
  })
}

/** Returns true, or the message to show. */
export const checkPassword = (password: unknown, email?: string): string | true => {
  if (typeof password !== 'string' || [...password].length < MIN_LENGTH) {
    return `Use at least ${MIN_LENGTH} characters. A few unrelated words work well.`
  }
  const plain = onlyLettersAndDigits(password)
  if (plain.includes('emirate')) return 'Don\'t use "emirate" in your password.'

  // Very short email names, such as "ed", appear inside too many ordinary words to refuse.
  const emailName = onlyLettersAndDigits(email?.split('@')[0] ?? '')
  if (emailName.length >= 4 && plain.includes(emailName)) {
    return "Don't use your email name in your password."
  }
  if (isCommon(password) || new Set(plain).size < MIN_DIFFERENT_CHARACTERS) {
    return 'This password is too common or easy to guess. A few unrelated words work well.'
  }
  return true
}
