import test from 'node:test'
import assert from 'node:assert/strict'
import { validatePlan } from '../dsh/calendar-data.js'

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
