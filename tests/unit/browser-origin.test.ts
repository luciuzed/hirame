import assert from 'node:assert/strict'
import { test } from 'node:test'
import { browserOrigin } from '../../backend/src/auth/browser-origin.ts'

const publicUrl = 'https://canvas.example.com'

test('a public same-origin browser request works after a proxy rewrites the host and scheme', () => {
  const source = browserOrigin({
    origin: publicUrl,
    fetchSite: 'same-origin',
    host: 'hirame:4000',
    protocol: 'http',
  })
  assert.ok(source)
  assert.equal(source.origin, publicUrl)
})

test('an older browser can use a matching public host or a same-origin referrer', () => {
  const target = { host: 'canvas.example.com', protocol: 'https' }
  assert.ok(browserOrigin({ ...target, origin: publicUrl }))
  assert.ok(browserOrigin({ ...target, referer: publicUrl + '/register' }))
  assert.equal(browserOrigin({ ...target, origin: 'https://canvas.example.com:8443' }), false)
  assert.equal(browserOrigin({ ...target, origin: 'http://canvas.example.com' }), false)
})

test('other origins and opaque origins cannot submit requests', () => {
  const target = { host: 'canvas.example.com', protocol: 'https' }
  assert.equal(
    browserOrigin({ ...target, fetchSite: 'same-site', origin: 'https://other.example.com' }),
    false,
  )
  assert.equal(browserOrigin({ ...target, fetchSite: 'cross-site' }), false)
  assert.equal(browserOrigin({ ...target, fetchSite: 'same-origin', origin: 'null' }), false)
  assert.equal(browserOrigin({ ...target, origin: publicUrl + '/register' }), false)
})

test('a configured frontend works across origins while direct clients can omit browser headers', () => {
  const proxy = { host: 'hirame:4000', protocol: 'http' }
  assert.ok(browserOrigin({ ...proxy, origin: publicUrl, fetchSite: 'cross-site' }, publicUrl))
  assert.equal(browserOrigin(proxy), undefined)
})
