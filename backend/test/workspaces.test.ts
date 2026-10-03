import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test, type TestContext } from 'node:test'
import sharp from 'sharp'
import { createAssetsService } from '../src/assets/assets-service.ts'
import { createDatabase } from '../src/db/database.ts'
import { createWorkspacesService } from '../src/workspaces/workspaces-service.ts'

const url = process.env.DATABASE_URL
if (!url || !new URL(url).pathname.endsWith('_test')) {
  throw new Error('Use a separate migrated database with a name ending in _test.')
}

const db = createDatabase(url)
const directory = await mkdtemp(join(tmpdir(), 'hirame-'))
const assets = createAssetsService(db, directory)
const boards = createWorkspacesService(db, assets)

after(async () => {
  await db.end()
  await rm(directory, { recursive: true, force: true, maxRetries: 3 })
})

async function createBoard(t: TestContext) {
  const owner = randomUUID()
  const username = 'test_' + owner.slice(0, 12)
  await db.execute('INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?)', [
    owner,
    username,
    'disabled',
  ])
  t.after(async () => {
    await db.execute('DELETE FROM workspaces WHERE owner_id = ?', [owner])
    await db.execute('DELETE FROM users WHERE id = ?', [owner])
  })
  const board = await boards.create(owner, 'Samples')
  return { owner, id: board.id }
}

test('renaming a workspace keeps its viewport', async (t) => {
  const { owner, id } = await createBoard(t)
  const viewport = { x: 450, y: 350, zoom: 1.5 }
  await boards.update(owner, id, { viewport })
  await boards.update(owner, id, { name: 'Print samples' })

  const saved = await boards.read(owner, id)
  assert.equal(saved.name, 'Print samples')
  assert.deepEqual(saved.viewport, viewport)
})

test('a second account cannot delete a workspace', async (t) => {
  const board = await createBoard(t)
  const other = await createBoard(t)

  await assert.rejects(boards.remove(other.owner, board.id), { code: 'missing_workspace' })

  const saved = await boards.read(board.owner, board.id)
  assert.equal(saved.name, 'Samples')
})

test('a private image opens as WebP only for its owner', async (t) => {
  const { owner, id } = await createBoard(t)
  const other = await createBoard(t)
  const input = await sharp({ create: { width: 4, height: 8, channels: 3, background: 'blue' } })
    .png()
    .toBuffer()
  const upload = await assets.upload(owner, id, input)

  const file = await assets.read(owner, upload.id)
  const bytes = await readFile(file.path)
  const image = await sharp(bytes).metadata()
  assert.equal(image.format, 'webp')
  await assert.rejects(assets.read(other.owner, upload.id), { code: 'missing_asset' })
})

test('an invalid image rolls back the entire batch', async (t) => {
  const { owner, id } = await createBoard(t)
  const frame = {
    x: 10,
    y: 20,
    width: 40,
    height: 60,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    zIndex: 1,
  } as const
  const note = {
    ...frame,
    id: randomUUID(),
    type: 'text' as const,
    data: { text: 'Sample', fontSize: 12, color: '#222222' },
  }
  const missing = { ...frame, id: randomUUID(), type: 'image' as const, data: { assetId: randomUUID() } }
  const batch = { upserts: [note, missing], deletes: [] }

  await assert.rejects(boards.save(owner, id, batch), { code: 'invalid_asset' })

  const saved = await boards.read(owner, id)
  assert.equal(saved.objects.length, 0)
})
