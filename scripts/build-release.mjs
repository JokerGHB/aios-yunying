import { cp, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises'
import { join, resolve, relative, sep } from 'node:path'
import { validateRuntimeManifest, sha256File } from '../services/shortvideo-engine/runtime-manifest.mjs'
import { ROOT, runtimeRoot, target, assertTarget, command, packageInfo, pythonPath, buildEnvironment } from './runtime-common.mjs'

assertTarget()
try {
  await validateRuntimeManifest(runtimeRoot, { verifyHashes: true })
} catch {
  await command(process.execPath, [join(ROOT, 'scripts', 'bootstrap-runtime.mjs')])
}
const info = await packageInfo()
const stagingParent = join(ROOT, 'build', 'staging')
await mkdir(stagingParent, { recursive: true })
const staging = await mkdtemp(join(stagingParent, `${target}-`))
const packageRoot = join(staging, 'package')
await mkdir(packageRoot)
const output = resolve(process.env.EASYWORK_PACKAGE_DIR || process.env.DSH_PACKAGE_DIR
  || (process.platform === 'win32' ? 'C:\\dsh-workbench' : join(ROOT, 'build', 'packages')))
await mkdir(output, { recursive: true })
const filename = `${info.name}-${info.version}-${target}.tgz`
const archive = join(output, filename)
const pending = `${archive}.partial`

try {
  // Materialize symlinks before archiving: npm pack otherwise omits macOS Python
  // and Chromium framework links. Keep all runtime resources, including node_modules.
  for (const entry of [...info.files, 'README.md']) {
    await cp(join(ROOT, entry), join(packageRoot, entry), {
      recursive: true, dereference: true,
      filter: (path) => {
        const rel = relative(ROOT, path).split(sep).join('/')
        return !/(^|\/)(__pycache__|\.venv|data|\.git)(\/|$)|\.py[co]$/.test(rel)
          && !/^services\/shortvideo-engine\/upstream\/config\.(json|yaml)$/.test(rel)
      },
    })
  }
  // Build commands belong to the source checkout, not the customer's installed plugin.
  await writeFile(join(packageRoot, 'package.json'), JSON.stringify({ ...info, scripts: {} }, null, 2) + '\n')
  const service = join(packageRoot, 'services', 'shortvideo-engine')
  await cp(runtimeRoot, service, { recursive: true, dereference: true,
    filter: path => !/(^|[\\/])__pycache__([\\/]|$)|\.py[co]$/.test(path) })
  await validateRuntimeManifest(service, { verifyHashes: true })
  // Windows' system tar can crash while compressing large Chromium bundles.
  // Use the verified bundled interpreter's standard library on every platform.
  await command(pythonPath(), ['-I', '-c',
    'import sys, tarfile; archive = tarfile.open(sys.argv[1], "w:gz", compresslevel=6); archive.add(sys.argv[2], arcname="package"); archive.close()',
    pending, packageRoot], { env: buildEnvironment() })
  // Verify the archive after relocation, before making it available to installers.
  await command(process.execPath, [join(ROOT, 'scripts', 'test-release.mjs'), pending])
  await rename(pending, archive)
  await writeFile(`${archive}.sha256`, `${await sha256File(archive)}  ${filename}\n`)
  console.log(`安装包已验证：${archive}`)
} finally {
  // The directory comes from mkdtemp inside the fixed build workspace.
  const rel = relative(stagingParent, staging)
  if (rel && !rel.startsWith('..') && !resolve(staging).includes(`${sep}..${sep}`)) {
    await rm(staging, { recursive: true, force: true })
  }
}
