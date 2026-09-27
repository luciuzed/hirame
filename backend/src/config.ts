import { config as loadEnv } from 'dotenv'
import { resolve } from 'node:path'
import { z } from 'zod'

const source = import.meta.filename.endsWith('.ts')
const root = resolve(import.meta.dirname, source ? '../..' : '../../../..')
loadEnv({ path: resolve(root, '.env'), quiet: true })

const environment = z.object({
  DATABASE_URL: z.url({ protocol: /^mysql$/ }),
})

const settings = environment.safeParse(process.env)
if (!settings.success) {
  const invalid = settings.error.issues.map((issue) => issue.path.join('.'))
  throw new Error('Check these settings in the root .env file: ' + invalid.join(', '))
}

export const config = settings.data
