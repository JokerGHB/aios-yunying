import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (path) => readFileSync(join(root, path), 'utf8')
const manifest = JSON.parse(read('package.json'))
assert.equal(manifest.name, 'dsh-yunying-workbench')
assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
assert.equal(manifest.dsh.client.platform, 'web')
assert.ok(manifest.files.includes('vendor'))
assert.match(read('dsh/index.js'), /\.\.\/vendor\/schemastery\/lib\/index\.cjs/)
assert.match(read('dsh/index.js'), /from '\.\/tool\.js'/)
assert.ok(manifest.files.includes('skills'))
assert.ok(manifest.files.includes('services'))
assert.ok(!manifest.files.includes('teacher'))
assert.match(read('cordis.patch.yml'), /dshHomePath\('yunying'\)/)
assert.match(read('dsh/index.js'), /\/api\/dsh-yunying-workbench/)
assert.match(read('dsh/index.js'), /createRuntimeManager/)
assert.match(read('dsh/index.js'), /\['runtime', 'ensure'\]/)
assert.match(read('lib/client.js'), /desktopWorkbenches\.register/)
assert.match(read('lib/client.js'), /inject: \['desktopWorkbenches', 'locale'\]/)
assert.match(read('lib/client.js'), /desktopWorkbenches\.add/)
assert.match(read('lib/client.js'), /aios\/dsh-yunying-workbench/)
assert.match(read('lib/client.js'), /typeof document !== 'undefined'/)
assert.match(read('app/index.html'), /AI 协助/)
assert.match(read('app/calendar.js'), /待安排日期/)
assert.ok(statSync(join(root, 'services/gzh-analytics/server.js')).isFile())
assert.ok(statSync(join(root, 'services/shortvideo-engine/server.mjs')).isFile())
assert.ok(statSync(join(root, 'services/shortvideo-engine/dashboard-data.mjs')).isFile())
assert.ok(statSync(join(root, 'services/shortvideo-engine/upstream/app')).isDirectory())
assert.ok(statSync(join(root, 'scripts/prepare-runtime.mjs')).isFile())
assert.ok(statSync(join(root, 'scripts/build-release.mjs')).isFile())
assert.ok(statSync(join(root, 'scripts/test-release.mjs')).isFile())
assert.equal(manifest.scripts.prepack, 'node scripts/prepack.mjs')
assert.match(read('services/shortvideo-engine/server.mjs'), /YUNYI_RELEASE_RUNTIME/)
assert.match(read('services/shortvideo-engine/python-runtime.mjs'), /bundledPython/)
assert.match(read('services/shortvideo-engine/python-runtime.mjs'), /bundledBrowserPath/)
assert.match(read('services/shortvideo-engine/python-runtime.mjs'), /内置 Python 环境不完整/)
assert.match(read('.npmignore'), /^teacher\/$/m)

const skillRoot = join(root, 'skills/create-wechat-article')
const skillFiles = []
function walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) walk(path)
    else if (!entry.name.endsWith('.pyc')) skillFiles.push(relative(root, path).split(sep).join('/'))
  }
}
walk(skillRoot)
assert.ok(skillFiles.some((path) => path.endsWith('/SKILL.md')))
assert.ok(skillFiles.some((path) => path.endsWith('/scripts/build_article.py')))
assert.ok(skillFiles.some((path) => path.endsWith('/scripts/interaction.py')))
assert.ok(skillFiles.length >= 40, `Expected complete skill bundle, got ${skillFiles.length} files`)
assert.ok(statSync(join(root, 'app/demo.html')).size > 50_000)
const demo = read('app/demo.html')
for (const selector of ['#publishRoot .vp-form-grid', '#publishRoot .vp-plats', '#publishRoot .vp-preview-card', '#publishRoot .vp-stats', '#dashRoot .dash-platforms', '#dashRoot .dash-data-top', '#dashRoot .dash-kpis', '.dash-monitor-row,.dash-record-row', '@media(max-width:600px)']) {
  assert.ok(demo.includes(selector), `Missing publish/dashboard layout rule: ${selector}`)
}
assert.match(demo, /id="pfFile" type="file"/)
assert.match(demo, /function vpHandleFiles\(fileList\)/)
assert.match(demo, /ondrop="vpDropFiles\(event\)"/)
assert.match(demo, /runtime\/ensure/)
assert.ok(statSync(join(root, 'app/four-platform-dashboard.html')).isFile())
assert.ok(statSync(join(root, 'app/four-platform-dashboard.js')).isFile())
assert.match(read('app/main.js'), /four-platform-dashboard\.html/)
assert.match(read('dsh/index.js'), /four-platform-data/)
assert.match(read('services/shortvideo-engine/server.mjs'), /\/api\/dashboard\/data/)
assert.ok(!/\bbilibili\b/.test(demo), 'Bilibili should be removed from publish/dashboard platforms')

console.log(`Verified DSH manifest, route, UI contract, services isolation, and ${skillFiles.length} bundled skill files.`)
