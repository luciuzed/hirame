import { config as loadEnv } from 'dotenv'
import { resolve } from 'node:path'
import { z } from 'zod'

const source = import.meta.filename.endsWith('.ts')
const root = resolve(import.meta.dirname, source ? '../..' : '../../../..')
loadEnv({ path: resolve(root, '.env'), quiet: true })

const environment = z.object({
  DATABASE_URL: z.url({ protocol: /^mysql$/ }),
  HOST: z.string().trim().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  UPLOAD_DIR: z.string().min(1).default('./uploads'),
  MAX_UPLOAD_MB: z.coerce.number().positive().max(50).default(15),
  CLIENT_ORIGIN: z
    .url({ protocol: /^https?$/ })
    .transform((url) => new URL(url).origin)
    .optional(),
  TRUST_PROXY: z.string().trim().min(1).optional(),
})

const settings = environment.safeParse(process.env)
if (!settings.success) {
  const invalid = settings.error.issues.map((issue) => issue.path.join('.'))
  throw new Error('Check these settings in the root .env file: ' + invalid.join(', '))
}

export const config = settings.data

export const frontendDirectory = resolve(root, 'frontend/dist')
