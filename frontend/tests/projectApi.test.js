import assert from 'node:assert/strict'
import { test } from 'node:test'
import { projectFetch } from '../src/projectApi.js'

test('project requests use a persistent identifier unique to each browser storage', async () => {
  const requests = []
  globalThis.fetch = async (url, options) => {
    requests.push({ url, ...options })
    return { ok: true }
  }

  const makeStorage = () => {
    const values = new Map()
    return {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    }
  }

  const firstBrowser = makeStorage()
  globalThis.localStorage = firstBrowser
  await projectFetch('/api/projects', { headers: { 'Content-Type': 'application/json' } })
  await projectFetch('/api/projects')

  globalThis.localStorage = makeStorage()
  await projectFetch('/api/projects')

  const firstId = requests[0].headers.get('X-Device-Id')
  assert.match(firstId, /^[0-9a-f]{32}$/)
  assert.equal(requests[1].headers.get('X-Device-Id'), firstId)
  assert.notEqual(requests[2].headers.get('X-Device-Id'), firstId)
  assert.equal(requests[0].headers.get('Content-Type'), 'application/json')
})