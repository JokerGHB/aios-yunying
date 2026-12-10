import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const skill = `${root}/skills/create-wechat-article/scripts`

function renderPreview(article) {
  return spawnSync('python3', [`${skill}/preview_article.py`, '--json', '-'], {
    cwd: skill,
    encoding: 'utf8',
    input: JSON.stringify(article),
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1' },
  })
}

test('stream preview uses the final theme renderer and safely renders completed sections', () => {
  const result = renderPreview({
    user_theme: '非遗',
    title: '让非遗走进年轻人的生活',
    subtitle: '从传承到日常',
    summary: '非遗不只属于过去，也可以进入今天的生活。',
    theme: 'theme-cinnabar-paper',
    sections: [{
      heading: '从一门手艺开始',
      paragraphs: [{ kind: 'paragraph', text: '手艺在真实的生活中才能延续。<script>alert(1)</script>' }],
    }],
  })

  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /让非遗走进年轻人的生活/)
  assert.match(result.stdout, /theme-cinnabar-paper/)
  assert.match(result.stdout, /#9E2B25/)
  assert.match(result.stdout, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
  assert.doesNotMatch(result.stdout, /<script>alert\(1\)<\/script>/)
})

test('stream preview shows image placeholders until the article has a validated image asset', () => {
  const result = renderPreview({
    user_theme: '非遗',
    title: '一件作品的传承故事',
    summary: '从材料、技艺与传承人三个角度认识一件非遗作品。',
    theme: 'theme-cinnabar-paper',
    figures: [{ id: 'figure-1', type: 'generated', prompt_cn: '传统木作工坊' }],
    sections: [{
      heading: '走进工坊',
      paragraphs: [{ kind: 'paragraph', text: '木屑落下，一件作品逐渐成形。', figure_after: 'figure-1' }],
    }],
  })

  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /图一/)
  assert.doesNotMatch(result.stdout, /传统木作工坊/)
})

test('stream preview renders a registered theme component instead of a generic paragraph', () => {
  const result = renderPreview({
    user_theme: '非遗',
    title: '一门手艺的当代表达',
    summary: '传统技艺进入日常生活的路径。',
    theme: 'theme-cinnabar-paper',
    opening_components: [{
      kind: 'component',
      component: 'theme-cinnabar-paper-002',
      fields: { slots: ['非遗观察', '一门手艺', '如何走向日常', '传统与当代', '专题'], urls: {}, sources: {} },
    }],
    sections: [{ heading: '从工艺理解传承', paragraphs: [{ kind: 'paragraph', text: '传承发生在具体的人与生活里。' }] }],
  })

  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /一门手艺/)
  assert.match(result.stdout, /border-top:3px double #9E2B25/)
  assert.match(result.stdout, /WECHAT ARTICLE/)
})

test('stream preview keeps prior article content when an optional block list is incomplete', () => {
  const result = renderPreview({
    user_theme: '非遗',
    title: '从一门手艺开始',
    summary: '观察传统手艺在生活中的延续。',
    theme: 'theme-cinnabar-paper',
    opening_components: null,
    figures: null,
    sections: [{ heading: '走进工坊', paragraphs: null }],
  })

  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /从一门手艺开始/)
  assert.match(result.stdout, /走进工坊/)
})

test('generation preview is rendered in a sandboxed iframe from the generated document', () => {
  const source = readFileSync(`${root}/app/wechat.js`, 'utf8')
  assert.match(source, /generation-frame/)
  assert.match(source, /setAttribute\('sandbox',\s*'allow-same-origin'\)/)
  assert.match(source, /\.srcdoc\s*=/)
  assert.match(source, /draft\.html|current\.html|parsed\.documentElement/)
})

test('DSH exposes the skill-rendered article preview tool to the workbench agent', () => {
  const source = readFileSync(`${root}/dsh/index.js`, 'utf8')
  assert.match(source, /name: 'yunying_wechat_preview'/)
  assert.match(source, /scripts\/preview_article\.py/)
  assert.match(source, /Fallback only when the workbench reports that streamed generation arguments are unavailable/)
  assert.match(source, /tool-call-delta/)
  assert.match(source, /chunk\.name === 'yunying_wechat_generate'/)
  assert.doesNotMatch(source, /chunk\.type === 'tool-call-start'/)
  assert.match(source, /new ArticleArgumentStream\(live\.id\)/)
  assert.match(source, /do not write article\.json or run build_article\.py separately/)
  assert.match(source, /current\.html\s*=\s*stdout/)
  assert.match(source, /streamMode: live\.streamMode || 'pending'/)
  assert.match(source, /revision: live\.previewRevision \|\| 0/)
  assert.match(source, /previewRevision \|\| 0\) < 2/)
  assert.match(source, /activeLive\.streamMode = 'unavailable'/)
  assert.match(source, /checkpointStages\.has\('metadata'\)/)
  assert.match(source, /不需要阶段预览/)
})

test('generation preview updates by revision and exposes the stream fallback state', () => {
  const source = readFileSync(`${root}/app/wechat.js`, 'utf8')
  assert.match(source, /displayedRevision = -1/)
  assert.match(source, /current\.revision !== displayedRevision/)
  assert.match(source, /current\.streamMode === 'unavailable'/)
  assert.match(source, /current\.message \|\|/)
})

test('generation preview exposes image prompt metadata separately from article HTML', () => {
  const backend = readFileSync(`${root}/dsh/index.js`, 'utf8')
  const frontend = readFileSync(`${root}/app/wechat.js`, 'utf8')
  assert.match(backend, /imagePrompts/)
  assert.match(backend, /background_prompt_cn/)
  assert.match(backend, /negative_prompt_cn/)
  assert.match(frontend, /generation-images/)
  assert.match(frontend, /current\.imagePrompts/)
  assert.match(frontend, /图片提示词尚未生成|配图提示词/)
})

test('fast article workflow asks for compact choices and optional parallel research', () => {
  const source = readFileSync(`${root}/dsh/index.js`, 'utf8')
  const skill = readFileSync(`${root}/skills/create-wechat-article/SKILL.md`, 'utf8')
  assert.match(source, /MUST call ask_user_question/)
  assert.match(source, /yunying_wechat_ingest_image/)
  assert.match(skill, /一次收集三项选择/)
  assert.match(skill, /ask_user_question/)
  assert.match(skill, /事实研究 agent|并行准备/)
})

test('generation rejects enabled image plans without complete prompts', () => {
  const source = readFileSync(`${root}/skills/create-wechat-article/scripts/build_article.py`, 'utf8')
  assert.match(source, /ai_image_prompts/)
  assert.match(source, /len\(covers\) == 2/)
  assert.match(source, /prompt_cn/)
  assert.match(source, /background_prompt_cn/)
})
