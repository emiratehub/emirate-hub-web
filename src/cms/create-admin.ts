import type { Payload } from 'payload'

/** Makes an admin account. Every detail must be given: there are no defaults (REQ-055). */
export const createAdmin = async (
  payload: Payload,
  input: { email: string; password: string; name: string },
) => {
  const email = input.email.trim()
  const name = input.name.trim()
  if (!email || !name || !input.password) {
    throw new Error('An email, a full name and a password are all needed.')
  }
  await payload.create({
    collection: 'users',
    data: { email, name, password: input.password, role: 'admin' },
  })
}
