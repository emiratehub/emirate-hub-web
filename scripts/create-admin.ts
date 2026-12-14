/**
 * `npm run create-admin` (ADR-0023 P4). Asks for the details and makes an admin account.
 * Works whether or not other accounts exist, so it also helps if every admin is locked out.
 */
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'

import { loadEnvConfig } from '@next/env'
import { getPayload } from 'payload'

import { createAdmin } from '../src/cms/create-admin'

const main = async () => {
  if (!process.stdin.isTTY) throw new Error('Run this in a terminal, so you can type the password.')
  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== 'production')
  const { default: config } = await import('../payload.config')

  let hidden = false
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!hidden) process.stdout.write(chunk, encoding)
      done()
    },
  })
  const ask = createInterface({ input: process.stdin, output, terminal: true })
  const askHidden = async (question: string) => {
    process.stdout.write(question)
    hidden = true
    const answer = await ask.question('')
    hidden = false
    process.stdout.write('\n')
    return answer
  }

  const name = await ask.question('Full name: ')
  const email = await ask.question('Email: ')
  const password = await askHidden('Password (not shown as you type): ')
  const again = await askHidden('Password again: ')
  ask.close()
  if (password !== again) throw new Error("The two passwords don't match.")

  const payload = await getPayload({ config })
  await createAdmin(payload, { email, name, password })
  console.log(`Done. ${email.trim()} can now sign in at /admin.`)
}

main().then(
  () => process.exit(0),
  (error: Error & { data?: { errors?: { message: string }[] } }) => {
    const details = error.data?.errors?.map((e) => e.message).join(' ')
    console.error(`No account was made. ${details || error.message}`)
    process.exit(1)
  },
)
