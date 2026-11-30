import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULTS, project } from './model.js'

const risks = [{ likelihood: 4, impact: 5 }, { likelihood: 3, impact: 4 }]

test('zero budget prevents any improvement across horizons', () => {
  const rows = project(risks, 'Expected', { ...DEFAULTS, budget: 0 })
  assert.deepEqual(rows.map(row => row['No action']), [64, 70, 78])
  assert.deepEqual(rows.map(row => row['With action']), [64, 70, 78])
})

test('full implementation reduces raw stress before the display cap', () => {
  const rows = project([{ likelihood: 5, impact: 5 }], 'Worst', { budget: 100, resources: 100, effectiveness: 100 })
  assert.deepEqual(rows.map(row => row['No action']), [100, 100, 100])
  assert.deepEqual(rows.map(row => row['With action']), [34, 37, 41])
})
