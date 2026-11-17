export function extractVideoShotFocus(prompt) {
  const text = String(prompt || '').trim()
  return text.match(/动作[：:]\s*([^。]+)/)?.[1] || text.match(/画面[：:]\s*([^。]+)/)?.[1] || text.slice(0, 90)
}

function normalizeVideoTags(values) {
  const source = Array.isArray(values) ? values : String(values || '').split(/[\s,，、]+/)
  return [...new Set(source.map(value => String(value || '').trim()).filter(Boolean).map(value => value.startsWith('#') ? value : `#${value}`))].slice(0, 30)
}

export function extractVideoTags(value) {
  if (Array.isArray(value?.tags)) return normalizeVideoTags(value.tags)
  const script = typeof value === 'string' ? value : value?.script
  const line = String(script || '').match(/(?:^|\n)\s*标签话题推荐\s*[：:]\s*(.+)\s*$/m)?.[1]
  return normalizeVideoTags(line)
}

export function validateVideoResult(value) {
  const script = typeof value?.script === 'string' ? value.script.trim() : ''
  if (!script || script.length > 100000) throw Error('脚本内容无效')
  if (!Array.isArray(value.shots) || !value.shots.length || value.shots.length > 100) throw Error('请提供分镜头提示词')
  const shots = value.shots.map((shot) => {
    const prompt = typeof shot?.prompt === 'string' ? shot.prompt.trim() : ''
    if (!prompt || prompt.length > 20000) throw Error('镜头提示词无效')
    return { duration: String(shot.duration || '').slice(0, 100), prompt, focus: extractVideoShotFocus(prompt) }
  })
  const tags = extractVideoTags({ ...value, script })
  if (tags.length < 5) throw Error('请提供至少 5 个标签话题')
  return { script, shots, tags }
}
