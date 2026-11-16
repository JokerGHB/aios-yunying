import test from 'node:test'
import assert from 'node:assert/strict'
import { ArticleArgumentStream } from '../dsh/article-stream.js'

function feedInChunks(stream, raw, size = 13) {
  const snapshots = []
  for (let offset = 0; offset < raw.length; offset += size) {
    const snapshot = stream.push(raw.slice(offset, offset + size))
    if (snapshot) snapshots.push(snapshot)
  }
  return snapshots
}

test('incremental article arguments expose only completed metadata and sections', () => {
  const article = {
    user_theme: '非遗',
    title: '手艺的\"日常\"',
    summary: '让手艺回到生活。',
    theme: 'theme-cinnabar-paper',
    rendering: { auto_cover: true, auto_toc: true, auto_chapter_headings: true },
    sections: [
      { heading: '第一章', paragraphs: [{ kind: 'paragraph', text: '完整段落。' }] },
      { heading: '第二章', paragraphs: [{ kind: 'paragraph', text: '第二个完整段落。' }] },
    ],
  }
  const raw = JSON.stringify({ taskId: 'task-1', article: JSON.stringify(article) })
  const stream = new ArticleArgumentStream('task-1')
  const snapshots = feedInChunks(stream, raw)

  assert.ok(snapshots.length >= 2)
  assert.ok(snapshots.some(snapshot => snapshot.title === article.title && !snapshot.sections))
  assert.ok(snapshots.some(snapshot => snapshot.sections?.length === 1 && snapshot.sections[0].heading === '第一章'))
  assert.deepEqual(stream.snapshot, article)
})

test('incremental article argument parser ignores incomplete JSON and duplicate snapshots', () => {
  const article = {
    user_theme: '非遗',
    title: '木作传承',
    summary: '完整摘要。',
    theme: 'theme-cinnabar-paper',
    sections: [{ heading: '工坊', paragraphs: [{ kind: 'paragraph', text: '有引号的“手艺”和\n换行。' }] }],
  }
  const raw = JSON.stringify({ taskId: 'task-2', article: JSON.stringify(article) })
  const stream = new ArticleArgumentStream('task-2')
  const partial = raw.slice(0, raw.indexOf('paragraphs'))
  for (let offset = 0; offset < partial.length; offset += 7) stream.push(partial.slice(offset, offset + 7))
  assert.equal(stream.snapshot.sections, undefined)

  const rest = raw.slice(partial.length)
  const snapshots = feedInChunks(stream, rest, 9)
  assert.ok(snapshots.some(snapshot => snapshot.sections.length === 1))
  assert.equal(stream.push(''), null)
  assert.deepEqual(stream.snapshot, article)
})

test('article argument parser rejects mismatched task ids', () => {
  const raw = JSON.stringify({ taskId: 'other-task', article: JSON.stringify({ title: '不属于当前任务' }) })
  const stream = new ArticleArgumentStream('task-3')
  assert.equal(stream.push(raw), null)
  assert.equal(stream.snapshot, null)
})
