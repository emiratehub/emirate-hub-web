/** REQ-051 and ADR-0023 P1: the password rule. */
const MIN_LENGTH = 12
const MIN_DIFFERENT_CHARACTERS = 5

/** Words that make up most common passwords. A password of only these, digits and symbols is refused. */
const COMMON_WORDS =
  /password|passwort|qwertyuiop|qwerty|asdfghjkl|asdfgh|zxcvbnm|abcdefghijkl|abcdef|administrator|admin|welcome|letmein|iloveyou|changeme|default|secret|login|user|test|hello|monkey|dragon|football|sunshine|princess|dubai|abc/g

const onlyLettersAndDigits = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')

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

  const lettersLeft = plain.replace(COMMON_WORDS, '').replace(/\p{N}/gu, '')
  if (!lettersLeft || new Set(plain).size < MIN_DIFFERENT_CHARACTERS) {
    return 'This password is too common or easy to guess. A few unrelated words work well.'
  }
  return true
}
