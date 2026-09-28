import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const keyLength = 64
const saltLength = 16
const options = { N: 2 ** 16, r: 8, p: 1, maxmem: 96 * 1024 * 1024 }
const dummySalt = randomBytes(saltLength)

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, options, (error, key) => {
      if (error) reject(error)
      else resolve(key)
    })
  })
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(saltLength)
  const hash = await derive(password, salt)
  return salt.toString('hex') + ':' + hash.toString('hex')
}

export async function verifyPassword(password: string, stored?: string): Promise<boolean> {
  const [salt, hash] = stored?.split(':') ?? []
  const expected = Buffer.from(hash ?? '', 'hex')
  const actual = await derive(password, salt ? Buffer.from(salt, 'hex') : dummySalt)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}
