import test from 'node:test'
import assert from 'node:assert/strict'
import { validatePlan } from '../dsh/calendar-data.js'

test('all plan types validate and normalize their tasks', () => {
  for (const type of ['article', 'video', 'live', 'other', 'meeting']) {
    const plan = validatePlan({ title: '运营计划', type, tasks: [{ title: '  准备素材  ' }] })
    assert.equal(plan.tasks[0].title, '准备素材')
    assert.equal(plan.tasks[0].done, false)
    assert.ok(plan.tasks[0].id)
    assert.throws(() => validatePlan({ title: '运营计划', type, tasks: [{ title: ' ' }] }), /待办/)
  }
})

test('a plan needs only a title; date and other meeting details may be omitted', () => {
  const plan = validatePlan({ title: 'Easywork 运营会', type: 'meeting' })

  assert.equal(plan.title, 'Easywork 运营会')
  assert.equal(plan.date, '')
  assert.deepEqual(plan.tasks, [])
})

test('an optional date is validated when supplied', () => {
  assert.throws(() => validatePlan({ title: '运营会', type: 'meeting', date: '2026-02-30' }), /日期/)
})

test('a non-empty name remains required', () => {
  assert.throws(() => validatePlan({ title: '   ' }), /名称/)
})
