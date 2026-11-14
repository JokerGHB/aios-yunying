import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (path) => readFileSync(join(root, path), 'utf8')
const manifest = JSON.parse(read('package.json'))
assert.equal(manifest.name, 'dsh-yunying-workbench')
assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
assert.equal(manifest.dsh.client.platform, 'web')
assert.ok(manifest.files.includes('skills'))
assert.match(read('cordis.patch.yml'), /dshHomePath\('yunying'\)/)
assert.match(read('dsh/index.js'), /\/api\/dsh-yunying-workbench/)
assert.match(read('lib/client.js'), /desktopWorkbenches\.register/)
assert.match(read('app/index.html'), /AI 协助/)
assert.match(read('app/calendar.js'), /待安排日期/)

const skillRoot = join(root, 'skills/create-wechat-article')
const skillFiles = []
function walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) walk(path)
    else if (!entry.name.endsWith('.pyc')) skillFiles.push(path)
  }
}
walk(skillRoot)
assert.ok(skillFiles.some((path) => path.endsWith('/SKILL.md')))
assert.ok(skillFiles.some((path) => path.endsWith('/scripts/build_article.py')))
assert.ok(skillFiles.some((path) => path.endsWith('/scripts/interaction.py')))
assert.ok(skillFiles.length >= 40, `Expected complete skill bundle, got ${skillFiles.length} files`)
assert.ok(statSync(join(root, 'app/demo.html')).size > 50_000)

console.log(`Verified DSH manifest, route, UI contract, and ${skillFiles.length} bundled skill files.`)
