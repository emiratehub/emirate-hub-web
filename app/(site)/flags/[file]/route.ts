import { readFile } from 'node:fs/promises'
import path from 'node:path'

/**
 * #199 (ADR-0029 Q85, Q86): the enquiry form's phone-code flags. They are part of the form, like its
 * icons, so they are kept with the code (assets/flags) and served from our own address: no outside
 * site sees the visitor. They never change, so browsers may keep them a year.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  if (!/^[a-z]{2}\.png$/.test(file)) return new Response(null, { status: 404 })
  try {
    const bytes = await readFile(path.join(process.cwd(), 'assets/flags', file))
    return new Response(new Uint8Array(bytes), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=31536000, immutable' } })
  } catch {
    return new Response(null, { status: 404 })
  }
}
