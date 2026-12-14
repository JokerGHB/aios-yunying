import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { extractVideoTags, validateVideoResult } from '../dsh/video-data.js'

test('video result requires a script and complete per-shot prompts', () => {
  assert.throws(() => validateVideoResult({ script: '脚本', shots: [{ prompt: '' }], tags: ['#视频'] }), /镜头/)
  assert.deepEqual(validateVideoResult({ script: ' 脚本 ', shots: [{ duration: '8s', prompt: '动作：她抬头。' }], tags: [' #视频 ', '#创作', '#视频', '#工作流', '#提示词', '#短片'] }), {
    script: '脚本', shots: [{ duration: '8s', prompt: '动作：她抬头。', focus: '她抬头' }], tags: ['#视频', '#创作', '#工作流', '#提示词', '#短片']
  })
})

test('video result extracts the skill tag line when tags are omitted', () => {
  const script = '脚本正文\n标签话题推荐：#AI视频 #内容创作 #脚本写作 #分镜提示词 #工作流'
  assert.deepEqual(extractVideoTags(script), ['#AI视频', '#内容创作', '#脚本写作', '#分镜提示词', '#工作流'])
  assert.deepEqual(validateVideoResult({ script, shots: [{ prompt: '画面：她抬头。' }] }).tags, ['#AI视频', '#内容创作', '#脚本写作', '#分镜提示词', '#工作流'])
})

test('video cards expose each shot-specific action before the shared prompt prefix', () => {
  const source = readFileSync(new URL('../app/demo.html', import.meta.url), 'utf8')
  assert.match(source, /className = 'shot-focus'/)
  assert.match(source, /extractShotFocus\(shot\.prompt\)/)
  assert.match(source, /renderVideoTags\(task\.tags\)/)
  assert.match(source, /id="videoTags"/)
  assert.match(source, /\.topic-card\s*\{[\s\S]*position:\s*relative/)
  assert.match(source, /\.topic-meta\s*\{[\s\S]*position:\s*absolute[\s\S]*bottom:\s*12px/)
})

test('long shot text stays readable inside bounded scroll regions', () => {
  const source = readFileSync(new URL('../app/demo.html', import.meta.url), 'utf8')
  assert.match(source, /\.shot-prompt\s*\{[\s\S]*max-height: 9\.9em[\s\S]*overflow: auto[\s\S]*overflow-wrap: anywhere/)
  assert.match(source, /\.shot-focus\s*\{[\s\S]*max-height: 7\.1em[\s\S]*overflow: auto[\s\S]*overflow-wrap: anywhere/)
  assert.match(source, /\.shot-actions\s*\{[\s\S]*margin-top: auto[\s\S]*flex-shrink: 0/)
})

test('opening AI assistance hides the video generator and closing it restores the panel', () => {
  const host = readFileSync(new URL('../app/main.js', import.meta.url), 'utf8')
  const demo = readFileSync(new URL('../app/demo.html', import.meta.url), 'utf8')
  assert.match(host, /type: 'ai-state', open: document\.body\.classList\.contains\('ai-open'\)/)
  assert.match(host, /sendHost\('close-ai'\)/)
  assert.doesNotMatch(host, /page === 'wechat' \? 'open-ai' : 'close-ai'/)
  assert.match(demo, /body\.ai-open \.generator-panel\s*\{\s*display:\s*none/)
  assert.match(demo, /classList\.toggle\('ai-open', !!event\.data\.open\)/)
})

test('demo pages do not render the simulation notice banner', () => {
  const source = readFileSync(new URL('../app/demo.html', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /class="demo-label"/)
  assert.doesNotMatch(source, /演示数据：视频生成、发布及统计均为模拟/)
})

test('authorization controls stay inside the visible page and survive a page reload', () => {
  const source = readFileSync(new URL('../app/demo.html', import.meta.url), 'utf8')
  assert.match(source, /panel\.dataset\.authPanel = ''/)
  assert.match(source, /document\.querySelector\('\.page\.active \[data-auth-panel\]'\)/)
  assert.match(source, /sessionStorage\.setItem\('workbench-platform-login'/)
  assert.match(source, /renderAuthLoginPanel\(panel, plat, loginSession\.mode\)/)
  assert.match(source, /authControl\('authCompleteBtn'\)/)
})

test('uncertain publish tasks offer a confirmed retry when the platform has no work', () => {
  const source = readFileSync(new URL('../app/demo.html', import.meta.url), 'utf8')
  assert.match(source, /未找到作品，重新发布/)
  assert.match(source, /请先确认抖音作品管理中确实没有/)
  assert.match(source, /wbApi\('publish\/retry'/)
})
