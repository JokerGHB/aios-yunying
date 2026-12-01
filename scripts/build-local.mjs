import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFile, mkdir, readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const output = process.env.DSH_PACKAGE_DIR || 'C:\\dsh-workbench'
assert.match(output, /^[\x00-\x7f]+$/, 'Package output path must contain ASCII characters only')
await mkdir(output, { recursive: true })

const result = spawnSync('cmd.exe', ['/d', '/s', '/c', 'npm.cmd pack'], {
  cwd: root,
  encoding: 'utf8',
  windowsHide: true,
})
if (result.stdout) process.stdout.write(result.stdout)
if (result.stderr) process.stderr.write(result.stderr)
assert.equal(result.status, 0, `npm pack failed${result.error ? `: ${result.error.message}` : ''}`)

const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
const filename = `${manifest.name}-${manifest.version}.tgz`
const archive = join(output, filename)
await copyFile(join(root, filename), archive)
const info = await stat(archive)
assert.ok(info.size > 100_000, `Package looks incomplete: ${info.size} bytes`)
console.log(`Local package ready: ${archive}`)
