import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const server = await readFile(new URL('../services/shortvideo-engine/server.mjs', import.meta.url), 'utf8')
const resolver = server.slice(server.indexOf('async function resolveCreatorHubAccountId'), server.indexOf('\nasync function syncKuaishouAccount'))

test('a reused upstream ID on another platform never authorizes the old Kuaishou account', async () => {
  const account = { id: 'kuaishou-1', engineAccountId: 1, name: 'Old', platform: 'kuaishou', ready: true }
  const context = vm.createContext({
    creatorHubFetch: async () => [{ id: 1, platform: 'xhs', nickname: 'Old' }],
    normalizePlatform: value => value === 'xhs' ? 'xiaohongshu' : value,
    FILES: { accounts: '' }, load: async () => [account], save: async () => {},
  })
  const resolve = vm.runInContext(`${resolver}; resolveCreatorHubAccountId`, context)
  await assert.rejects(resolve(account, 'kuaishou'), { code: 'NO_ENGINE_ACCOUNT' })
  assert.equal(account.ready, false)
  assert.equal(account.status, 'invalid')
})

test('a stable platform user ID can recover a changed database row ID', async () => {
  const account = { id: 'kuaishou-1', engineAccountId: 1, engineUid: '3x123', name: 'Old' }
  const context = vm.createContext({
    creatorHubFetch: async () => [{ id: 8, platform: 'kuaishou', sec_uid: '3x123', nickname: 'Renamed' }],
    normalizePlatform: value => value, FILES: { accounts: '' }, load: async () => [account], save: async () => {},
  })
  const resolve = vm.runInContext(`${resolver}; resolveCreatorHubAccountId`, context)
  assert.equal(await resolve(account, 'kuaishou'), '8')
  assert.equal(account.ready, true)
})

test('legacy SQLite migration preserves WAL rows and never overwrites stable data', () => {
  const script = fileURLToPath(new URL('../services/shortvideo-engine/migrate_creatorhub.py', import.meta.url))
  const result = spawnSync('python', ['-c', `
import importlib.util, pathlib, sqlite3, tempfile
from contextlib import closing
spec = importlib.util.spec_from_file_location('migration', ${JSON.stringify(script)})
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
with tempfile.TemporaryDirectory() as root:
    source = pathlib.Path(root) / 'old.db'
    target = pathlib.Path(root) / 'stable' / 'new.db'
    old = sqlite3.connect(source)
    old.execute('PRAGMA journal_mode=WAL')
    old.execute('CREATE TABLE accounts(id INTEGER)')
    old.execute('INSERT INTO accounts VALUES (7)')
    old.commit()
    module.migrate(source, target)
    with closing(sqlite3.connect(target)) as saved:
        assert saved.execute('SELECT id FROM accounts').fetchall() == [(7,)]
    old.execute('INSERT INTO accounts VALUES (8)')
    old.commit()
    module.migrate(source, target)
    with closing(sqlite3.connect(target)) as saved:
        assert saved.execute('SELECT id FROM accounts').fetchall() == [(7,)]
    old.close()
`], { encoding: 'utf8', windowsHide: true })
  assert.equal(result.status, 0, result.stderr)
})
