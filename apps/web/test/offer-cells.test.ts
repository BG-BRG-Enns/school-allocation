import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { DayDemand, GateCell } from '@school-allocation/school-core'
import { bringsText, cellsText, refusalText } from '../src/lib/offer-cells.ts'

const MONDAY = '2027-06-21'
const framed: DayDemand = { date: MONDAY, frame: { from: 2, to: 6 }, periods: [2, 3, 4, 5, 6], grades: [] }

test('cells are said per day: the grades with their runs of periods, a day counted whole without them', () => {
  const described = [{ date: MONDAY, grade: 5, periods: [{ from: 2, to: 3 }, { from: 5, to: 5 }] }, { date: MONDAY, grade: 9, periods: null }]
  assert.equal(cellsText(described), 'Mo., 21.06.2027: 5. Schulstufe, 2.–3. EH + 5. EH; 9. Schulstufe')
  assert.equal(cellsText(described, true), 'Mo., 21.06.2027: 5. Schulstufe, 2. und 3. EH + 5. EH; 9. Schulstufe')
})

test('what a submitted activity brings: the cells it adds places to that are short of the target; enough places when none is; nothing to say when it adds to none', () => {
  const cell = (period: number, offered: number, reached: boolean): GateCell => ({ date: MONDAY, period, grade: 5, needing: 100, target: 120, offered, reached })
  // Without it the 2nd period offers 110 of 120, the 3rd 130.
  assert.equal(bringsText({ itemId: 'small', cells: [cell(2, 110, false), cell(3, 130, true)] }, [framed]), 'hilft bei: Mo., 21.06.2027: 5. Schulstufe, 2. EH')
  assert.equal(bringsText({ itemId: 'third', cells: [cell(2, 130, true)] }, [framed]), 'genug Plätze')
  assert.equal(bringsText({ itemId: 'late', cells: [] }, [framed]), null, 'it adds places to no cell it serves')
  assert.equal(bringsText(undefined, [framed]), null)
})

test('the refusal says, per day, the periods every grade of the activity has reached its target in, spoken; a day counted whole without them', () => {
  const cells: GateCell[] = [
    { date: MONDAY, period: 2, grade: 5, needing: 100, target: 120, offered: 140, reached: true },
    { date: MONDAY, period: 3, grade: 5, needing: 100, target: 120, offered: 125, reached: true },
    { date: MONDAY, period: 2, grade: 9, needing: 30, target: 36, offered: 40, reached: true },
    { date: MONDAY, period: 3, grade: 9, needing: 30, target: 36, offered: 40, reached: true },
  ]
  assert.deepEqual(refusalText(cells, [framed]), ['Am Mo., 21.06.2027 gibt es in der 2. und 3. EH für alle Schulstufen dieser Aktivität schon genug Plätze.'])
  assert.deepEqual(refusalText([{ date: MONDAY, period: null, grade: 5, needing: 100, target: 120, offered: 140, reached: true }], [{ date: MONDAY, periods: [null] }]), ['Am Mo., 21.06.2027 gibt es für alle Schulstufen dieser Aktivität schon genug Plätze.'])
})
