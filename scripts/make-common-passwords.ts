/**
 * Makes src/cms/common-passwords.json from two lists in SecLists (MIT licence):
 * https://github.com/danielmiessler/SecLists/tree/master/Passwords/Common-Credentials
 *
 * npx tsx scripts/make-common-passwords.ts 10k-most-common.txt xato-net-10-million-passwords-1000000.txt
 *
 * Only short fingerprints are kept, because the lists are full of offensive words.
 */
import { readFileSync, writeFileSync } from 'node:fs'

import { fingerprint } from '../src/cms/password'

const [words, passwords] = process.argv.slice(2).map((file) =>
  readFileSync(file, 'utf8')
    .split('\n')
    .map((line) => line.trim().toLowerCase())
    .filter(Boolean),
)
const chosen = [
  ...words.filter((word) => word.length >= 4),
  ...passwords.filter((password) => password.length >= 12),
]
const fingerprints = [...new Set(chosen.map(fingerprint))].sort()
writeFileSync('src/cms/common-passwords.json', `{ "fingerprints": "${fingerprints.join('')}" }\n`)
console.log(`${fingerprints.length} fingerprints`)
