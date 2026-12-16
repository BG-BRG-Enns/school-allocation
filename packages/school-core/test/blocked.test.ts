import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blockedBy, type BlockedShape } from '../src/blocked.ts'
import type { ClassActivity } from '../src/class-conflicts.ts'

const MINUTE = 60_000
const at = (time: string): number => (Number(time.slice(0, 2)) * 60 + Number(time.slice(3))) * MINUTE
const session = (from: string, to: string) => ({ startMs: at(from), endMs: at(to) })
const activity = (id: string, places: number, sessions: BlockedShape['sessions'], rules: Partial<BlockedShape> = {}): BlockedShape => ({ id, fixedClasses: [], eligibleGrades: [], eligibleClasses: [], places, sessions, ...rules })
// Two classes in each of the 5th, 6th and 9th grade.
const classes = ['1A', '1B', '2A', '2B', '5A', '5B'].map((className) => ({ className, grade: Number(className[0]) + 4 }))
// The sports day's final: a class activity of the lower school from the 6th period.
const finale: ClassActivity = { id: 'finale', fixedClasses: ['1A', '1B', '2A', '2B'], sessions: [session('12:20', '13:10')] }

test('an activity that runs into a class activity of every class it is open to is offered to nobody, and says by what', () => {
  const rally = activity('rally', 25, [session('08:30', '13:10')], { eligibleGrades: [5, 6] })
  assert.deepEqual(blockedBy(rally, classes, [finale]), { nobody: true, grades: [5, 6], by: [{ itemId: 'finale', startMs: at('12:20'), endMs: at('13:10') }] })
  // Open to every grade, and every class it is open to is in the final: nobody either.
  assert.deepEqual(blockedBy(activity('all', 25, [session('08:30', '13:10')]), classes.slice(0, 4), [finale])?.nobody, true)
  // Ending when the final starts, it overlaps nothing.
  assert.equal(blockedBy(activity('rally', 25, [session('08:30', '12:20')], { eligibleGrades: [5, 6] }), classes, [finale]), null)
})

test('of the grades an activity names, those whose classes are all kept from it are said; an activity open to every grade says nothing of a part', () => {
  const esports = activity('esports', 20, [session('09:25', '13:10')], { eligibleGrades: [6, 9] })
  assert.deepEqual(blockedBy(esports, classes, [finale]), { nobody: false, grades: [6], by: [{ itemId: 'finale', startMs: at('12:20'), endMs: at('13:10') }] })
  // Named by class: the grades of the classes named.
  assert.deepEqual(blockedBy(activity('esports', 20, [session('09:25', '13:10')], { eligibleClasses: ['2A', '2B', '5A'] }), classes, [finale])?.grades, [6])
  // Open to every grade on the same day: the lower school away is no news.
  assert.equal(blockedBy(activity('walk', 25, [session('08:30', '13:10')]), classes, [finale]), null)
})

test('a grade with one class not kept from the activity may still rank it', () => {
  const trip: ClassActivity = { id: 'trip', fixedClasses: ['1A'], sessions: [session('07:35', '13:10')] }
  assert.equal(blockedBy(activity('painting', 20, [session('08:30', '12:15')], { eligibleGrades: [5] }), classes, [trip]), null)
  // Both classes of the grade kept, by two trips: both named, in the given order.
  const other: ClassActivity = { id: 'other', fixedClasses: ['1B'], sessions: [session('10:30', '16:50')] }
  assert.deepEqual(blockedBy(activity('painting', 20, [session('08:30', '12:15')], { eligibleGrades: [5] }), classes, [other, trip])?.by.map((b) => b.itemId), ['other', 'trip'])
})

test('an activity without places, or open to no class, says nothing; a class activity\'s own classes are not kept from it', () => {
  assert.equal(blockedBy(activity('duty', 0, [session('08:30', '13:10')], { eligibleGrades: [5] }), classes, [finale]), null)
  assert.equal(blockedBy(activity('rally', 25, [session('08:30', '13:10')], { eligibleGrades: [12] }), classes, [finale]), null)
  // A class activity of the 2nd grade with spare places for the 5th grade, which the final keeps away.
  const own: BlockedShape = { ...activity('own', 5, [session('08:30', '13:10')], { eligibleGrades: [5, 6] }), fixedClasses: ['2A', '2B'] }
  assert.deepEqual(blockedBy(own, classes, [finale, own]), { nobody: true, grades: [5], by: [{ itemId: 'finale', startMs: at('12:20'), endMs: at('13:10') }] })
})
