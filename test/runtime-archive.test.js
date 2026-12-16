import test from 'node:test'
import assert from 'node:assert/strict'
import { access, mkdtemp, mkdir, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildEnvironment, command, extractReleaseArchive, pythonPath } from '../scripts/runtime-common.mjs'

test('release archive extracts without system tar, preserving PAX paths and executable files', async (t) => {
  try { await access(pythonPath()) } catch {
    t.skip('requires the bundled Python runtime (npm run bootstrap:runtime)')
    return
  }
  const root = await mkdtemp(join(tmpdir(), 'easywork-archive-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const archive = join(root, 'release.tgz.partial')
  const destination = join(root, 'relocated space 中文')
  const member = `package/${'long-directory-'.repeat(12)}/中文 tool`
  await mkdir(destination)
  await command(pythonPath(), ['-I', '-c', [
    'import io, sys, tarfile',
    'data = bytes(range(256)) * 1024',
    'with tarfile.open(sys.argv[1], "w:gz", format=tarfile.PAX_FORMAT) as archive:',
    '    for name in ["package", sys.argv[2].rsplit("/", 1)[0]]:',
    '        directory = tarfile.TarInfo(name)',
    '        directory.type = tarfile.DIRTYPE',
    '        directory.mode = 0o755',
    '        archive.addfile(directory)',
    '    entry = tarfile.TarInfo(sys.argv[2])',
    '    entry.size = len(data)',
    '    entry.mode = 0o755',
    '    archive.addfile(entry, io.BytesIO(data))',
  ].join('\n'), archive, member], { env: buildEnvironment() })

  await extractReleaseArchive(archive, destination, {
    run(file, args, options) {
      if (file === 'tar') throw new Error('tar 执行失败 (3221225477)')
      return command(file, args, options)
    },
  })
  const extracted = join(destination, member)
  const expected = Buffer.from(Array.from({ length: 256 * 1024 }, (_, index) => index % 256))
  assert.deepEqual(await readFile(extracted), expected)
  if (process.platform !== 'win32') assert.equal((await stat(extracted)).mode & 0o777, 0o755)
})
