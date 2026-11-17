import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

function setup(session, bound = true) {
  const effects = [], listeners = {}, replies = []
  const frameWindow = { postMessage: message => replies.push(message) }
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    useState: initial => [initial, () => {}],
    useRef: () => ({ current: { contentWindow: frameWindow } }),
    useEffect: fn => effects.push(fn)
  }
  let factory, panel
  const window = { __ModuleLoader__: { load: value => { factory = value.factory } }, location: { origin: 'http://dsh' }, addEventListener: (name, fn) => { listeners[name] = fn }, removeEventListener: () => {} }
  const document = { querySelector: () => ({}), documentElement: {} }
  vm.runInNewContext(readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8'), { window, document })
  const plugin = factory(() => React)
  plugin.apply({ effect: fn => fn(), locale: { register() {} }, desktopWorkbenches: { register: (_value, component) => { panel = component } } })
  const service = { currentSession: () => 'session-1', state: { sessionBindings: { 'session-1': bound ? 'workbench' : 'other' } }, ctx: { sessions: { binding: () => ({ session }) } } }
  panel({ service, entry: { id: 'workbench' } })
  effects[1]()
  return { frameWindow, listeners, replies }
}

test('video request is submitted to the bound DSH session and acknowledges acceptance', async () => {
  let sent
  const session = { beginSubmission: input => { sent = { input }; return { requestId: 'request-1', abandon() {} } }, prompt: async (...args) => { sent.args = args; return { ok: true } } }
  const { frameWindow, listeners, replies } = setup(session)
  await listeners.message({ origin: 'http://dsh', source: frameWindow, data: { channel: 'dsh-yunying-workbench', type: 'video-prompt', requestId: 'task-1', text: '写脚本' } })
  assert.equal(sent.input.text, '写脚本')
  assert.equal(sent.args[0][0].text, '写脚本')
  assert.equal(sent.args[1], 'queue')
  assert.equal(sent.args[3], 'request-1')
  assert.equal(replies[0].error, '')
  assert.equal(replies[0].requestId, 'task-1')
})

test('video request reports missing workbench session without sending', async () => {
  const { frameWindow, listeners, replies } = setup(null, false)
  await listeners.message({ origin: 'http://dsh', source: frameWindow, data: { channel: 'dsh-yunying-workbench', type: 'video-prompt', requestId: 'task-2', text: '写脚本' } })
  assert.match(replies[0].error, /创建.*会话/)
})
