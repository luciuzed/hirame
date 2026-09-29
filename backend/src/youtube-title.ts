import { z } from 'zod'

const metadata = z.object({ title: z.string().min(1).max(512) })

export async function readVideoTitle(id: string): Promise<string | undefined> {
  const url = new URL('https://www.youtube.com/oembed')
  url.searchParams.set('url', 'https://www.youtube.com/watch?v=' + id)
  url.searchParams.set('format', 'json')
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(3500), redirect: 'error' })
    if (!response.ok) return undefined
    const parsed = metadata.safeParse(await response.json())
    return parsed.success ? parsed.data.title : undefined
  } catch {
    return undefined
  }
}
