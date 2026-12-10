import test from 'node:test'
import assert from 'node:assert/strict'
import { formatSyncError } from '../app/meeting-hub.js'

test('formats MCP quota exhaustion as a short Chinese message', () => {
  const raw = '{"ok":false,"error":{"code":"provider_error","message":"{\\"error_info\\":{\\"error_code\\":500246,\\"message\\":\\"当前 MCP/CLI 使用次数已达上限，购买后可获得更多使用次数\\"}}"}}'
  assert.match(formatSyncError(Error(raw)), /今日腾讯会议 MCP 调用次数已用完/)
  assert.doesNotMatch(formatSyncError(Error(raw)), /\{/)
})

test('keeps short plain connector messages', () => {
  assert.equal(formatSyncError(Error('连接器暂不可用')), '连接器暂不可用')
})

test('falls back for opaque provider payloads', () => {
  assert.equal(formatSyncError(Error('{"ok":false,"error":{"code":"provider_error","message":"{\\"nested\\":true}"}}')), '腾讯会议同步失败，请稍后重试')
})
