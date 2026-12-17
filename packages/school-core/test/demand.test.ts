import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkFrame, dayWindow, DEFAULT_PLACE_HEADROOM_PERCENT, demandByDay, demandCells, framePeriods, placeTarget, poolPlaces, type ClassSize, type DemandCell, type DemandDay, type OfferedItem } from '../src/demand.ts'
import { DEFAULT_PERIODS } from '../src/periods.ts'

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
const MONDAY = '2027-06-21'
const TUESDAY = '2027-06-22'
/** Monday starts at instant 0, Tuesday a day later; a clock time of a day as an instant. */
const at = (date: string, time: string): number => (date === MONDAY ? 0 : DAY) + (Number(time.slice(0, 2)) * 60 + Number(time.slice(3))) * MINUTE
const whole = (date: string): DemandDay => ({ date, frame: null, cells: [{ period: null, startMs: at(date, '00:00'), endMs: at(date, '00:00') + DAY }] })
const framed = (date: string, from: number, to: number): DemandDay => ({ date, frame: { from, to }, cells: demandCells({ from, to }, DEFAULT_PERIODS, (time) => at(date, time), { startMs: at(date, '00:00'), endMs: at(date, '00:00') + DAY }) })
const DAYS = [whole(MONDAY), whole(TUESDAY)]
const classes: ClassSize[] = [
  { className: '1A', grade: 5, students: 20 },
  { className: '1B', grade: 5, students: 20 },
  { className: '2A', grade: 6, students: 30 },
]
/** A session over clock times of a day. */
const session = (date: string, from: string, to: string) => ({ startMs: at(date, from), endMs: at(date, to) })
const open = (places: number, sessions: OfferedItem['sessions'], rules: Partial<OfferedItem> = {}): OfferedItem => ({ fixedClasses: [], eligibleGrades: [], eligibleClasses: [], places, sessions, ...rules })
const onDay = (date: string) => [session(date, '08:30', '12:15')]
/** The one cell of a day counted whole, per grade. */
const cellsOf = (day: ReturnType<typeof demandByDay>[number] | undefined) => day?.grades.map((g) => g.cells[0])

test('without items every student needs a place and nothing is offered', () => {
  assert.deepEqual(demandByDay(DAYS, classes, []), [
    { date: MONDAY, frame: null, periods: [null], grades: [{ grade: 5, students: 40, cells: [{ period: null, fixed: 0, needing: 40, offered: 0 }] }, { grade: 6, students: 30, cells: [{ period: null, fixed: 0, needing: 30, offered: 0 }] }] },
    { date: TUESDAY, frame: null, periods: [null], grades: [{ grade: 5, students: 40, cells: [{ period: null, fixed: 0, needing: 40, offered: 0 }] }, { grade: 6, students: 30, cells: [{ period: null, fixed: 0, needing: 30, offered: 0 }] }] },
  ])
})

test('a class activity takes its class out of the day; its extra places count like any item', () => {
  const trip = open(10, onDay(MONDAY), { fixedClasses: ['1A'] })
  const [monday, tuesday] = demandByDay(DAYS, classes, [trip])
  assert.deepEqual(cellsOf(monday)?.[0], { period: null, fixed: 20, needing: 20, offered: 4 }, '10 places shared 20:30 between 1B and 2A, 1A is in it already')
  assert.deepEqual(cellsOf(monday)?.[1], { period: null, fixed: 0, needing: 30, offered: 6 })
  assert.equal(cellsOf(tuesday)?.[0]?.fixed, 0, 'the trip is Monday only')
})

test('places of an item open to several grades are shared by what each still needs, and go to the only grade left when the others are covered', () => {
  const course = open(18, onDay(MONDAY), { eligibleGrades: [5, 6] })
  const [day] = demandByDay(DAYS, classes, [course])
  // 18 places over 40 fifth graders and 30 sixth graders: 10.3 and 7.7, in whole places.
  assert.deepEqual(cellsOf(day)?.map((c) => c?.offered), [10, 8])
  const [covered] = demandByDay(DAYS, classes, [course, open(0, onDay(MONDAY), { fixedClasses: ['1A', '1B'] })])
  assert.deepEqual(cellsOf(covered)?.map((c) => [c?.needing, c?.offered]), [[0, 0], [30, 18]], 'the fifth grade is away, the sixth gets every place')
})

test('the places given add up to the places offered exactly, whatever the rounding would do', () => {
  // One place over two grades: rounding each half would make two.
  const [day] = demandByDay([whole(MONDAY)], classes, [open(1, onDay(MONDAY))])
  assert.equal(cellsOf(day)?.reduce((sum, c) => sum + (c?.offered ?? 0), 0), 1)
  // Seven places over three classes of 20, 20 and 30: 2, 2, 3, place by place.
  const [seven] = demandByDay([whole(MONDAY)], classes, [open(7, onDay(MONDAY))])
  assert.deepEqual(cellsOf(seven)?.map((c) => c?.offered), [4, 3])
})

test('eligibility by class narrows whom places go to, an item nobody can rank offers nothing, and a day without items is reported too', () => {
  const only1B = open(12, onDay(TUESDAY), { eligibleClasses: ['1B'] })
  const [, tuesday] = demandByDay(DAYS, classes, [only1B])
  assert.deepEqual(cellsOf(tuesday)?.[0]?.offered, 12)
  assert.deepEqual(cellsOf(tuesday)?.[1]?.offered, 0)
  const noPlaces = open(0, onDay(TUESDAY))
  assert.deepEqual(cellsOf(demandByDay([whole(TUESDAY)], classes, [noPlaces])[0])?.map((c) => c?.offered), [0, 0])
  assert.deepEqual(cellsOf(demandByDay([whole(MONDAY)], classes, [only1B])[0])?.map((c) => c?.offered), [0, 0])
})

test('the places of a cell are shared over all its activities at once: each counts where it is missing most', () => {
  // The fifth and sixth grade have a course of their own; the seventh shares a bigger one with them. Counted per activity,
  // the shared course would give the seventh a fifth of its places only (70 × 20/85 = 16), short of its target of 24, while
  // the fifth and the sixth have more than theirs. Shared at once, the own course covers the younger ones and the big
  // one gives the seventh what it misses: 110 places for 85 students, about 1.3 places each.
  const three: ClassSize[] = [{ className: '1A', grade: 5, students: 40 }, { className: '2A', grade: 6, students: 25 }, { className: '3A', grade: 7, students: 20 }]
  const own = open(40, onDay(MONDAY), { eligibleGrades: [5, 6] })
  const shared = open(70, onDay(MONDAY), { eligibleGrades: [5, 6, 7] })
  const offered = (items: OfferedItem[]) => cellsOf(demandByDay([whole(MONDAY)], three, items)[0])?.map((c) => c?.offered)
  assert.deepEqual(offered([own, shared]), [52, 32, 26])
  assert.deepEqual(offered([shared, own]), [52, 32, 26], 'the order of the activities changes nothing')
  assert.ok((offered([own, shared])?.[2] ?? 0) >= placeTarget(20, DEFAULT_PLACE_HEADROOM_PERCENT))
  // Seven small activities of three places each: rounded once for the cell, not seven times over (2 + 1 per activity).
  const small = Array.from({ length: 7 }, () => open(3, onDay(MONDAY)))
  assert.deepEqual(cellsOf(demandByDay([whole(MONDAY)], classes, small)[0])?.map((c) => c?.offered), [12, 9])
})

test('an activity gives a class of whom only some may take it no more places than those some', () => {
  // 1A is on a trip in the 2nd period, without one of it; a course of 60 for the fifth and sixth grade over the 2nd to the
  // 5th period overlaps the trip, so of 1A only the one who stayed may take it, also in the 4th period when 1A is back.
  const trip = open(0, [session(MONDAY, '08:30', '09:20')], { fixedClasses: ['1A'], away: [{ className: '1A', personId: 'a' }] })
  const course = open(60, [session(MONDAY, '08:30', '12:15')], { eligibleGrades: [5, 6] })
  const [day] = demandByDay([framed(MONDAY, 2, 5)], classes, [trip, course])
  // 4th period: 1A needs 20 and may take one place; the other 59 go to 1B and 2A by their need, 24 and 35.
  assert.deepEqual(day?.grades.map((g) => [g.cells[2]?.needing, g.cells[2]?.offered]), [[40, 25], [30, 35]])
})

test('poolPlaces hands a place on when that makes room: the activity open to both gives way to the one open to one', () => {
  const needing = new Map([['A', 10], ['B', 10]])
  const both = { places: 10, for: [{ className: 'A', cap: Infinity }, { className: 'B', cap: Infinity }] }
  const onlyB = { places: 10, for: [{ className: 'B', cap: Infinity }] }
  assert.deepEqual([...poolPlaces(needing, [both, onlyB])], [['A', 10], ['B', 10]])
  assert.deepEqual([...poolPlaces(needing, [onlyB, both])], [['A', 10], ['B', 10]])
  // At most its cap to a class; the rest to whom it may go, and nothing to a class without need.
  assert.deepEqual([...poolPlaces(needing, [{ places: 10, for: [{ className: 'A', cap: 3 }, { className: 'B', cap: Infinity }] }])], [['A', 3], ['B', 7]])
  assert.deepEqual([...poolPlaces(new Map([['A', 0], ['B', 5]]), [both])], [['A', 0], ['B', 10]])
  // A tie goes to the class first by name, whatever order the need lists them in.
  assert.deepEqual([...poolPlaces(new Map([['B', 10], ['A', 10]]), [{ places: 1, for: both.for }])], [['A', 1], ['B', 0]])
})

test('poolPlaces gives every class the same in every order of the activities and of whom each is for', () => {
  const needing = new Map([['A', 6], ['B', 4], ['C', 5]])
  const offers = [
    { places: 5, for: [{ className: 'A', cap: Infinity }, { className: 'B', cap: Infinity }] },
    { places: 4, for: [{ className: 'B', cap: 2 }, { className: 'C', cap: Infinity }] },
    { places: 3, for: [{ className: 'A', cap: Infinity }, { className: 'C', cap: Infinity }] },
    { places: 2, for: [{ className: 'C', cap: Infinity }] },
  ]
  const orders = <T>(list: readonly T[]): T[][] => list.length <= 1
    ? [[...list]]
    : list.flatMap((first, k) => orders([...list.slice(0, k), ...list.slice(k + 1)]).map((rest) => [first, ...rest]))
  // All 14 places given, near the need's proportion (5.6, 3.7, 4.7), the cap on B's second activity kept.
  const expected = [['A', 5], ['B', 4], ['C', 5]]
  for (const order of orders(offers)) {
    assert.deepEqual([...poolPlaces(needing, order)], expected)
    assert.deepEqual([...poolPlaces(needing, order.map((offer) => ({ ...offer, for: [...offer.for].reverse() })))], expected)
  }
})

test('a framed day is counted per period: an activity counts in every period it touches, a part of one included', () => {
  // The document's table: 100 students, frame 2–6, the finale for all in the 6th; courses of 140, 125, 90, 60 places over the periods.
  const lower: ClassSize[] = [{ className: '1A', grade: 5, students: 50 }, { className: '1B', grade: 5, students: 50 }]
  const finale = open(0, [session(MONDAY, '12:20', '13:10')], { fixedClasses: ['1A', '1B'] })
  const items = [
    finale,
    open(140, [session(MONDAY, '08:30', '09:20')]),
    open(125, [session(MONDAY, '09:25', '10:15')]),
    open(90, [session(MONDAY, '10:30', '11:20')]),
    // Ends at 11:00: touches the 4th period (10:30–11:20) too, so it counts there.
    open(60, [session(MONDAY, '10:30', '12:15')]),
  ]
  const [day] = demandByDay([framed(MONDAY, 2, 6)], lower, items)
  assert.deepEqual(day?.periods, [2, 3, 4, 5, 6])
  assert.deepEqual(day?.frame, { from: 2, to: 6 })
  assert.deepEqual(day?.grades[0]?.cells.map((c) => [c.needing, c.offered]), [[100, 140], [100, 125], [100, 150], [100, 60], [0, 0]])
  // A trip until 11:00 takes its class out of the 2nd to the 4th period and gives it back from the 5th.
  const trip = open(0, [session(MONDAY, '08:00', '11:00')], { fixedClasses: ['1A'] })
  const [withTrip] = demandByDay([framed(MONDAY, 2, 6)], lower, [trip])
  assert.deepEqual(withTrip?.grades[0]?.cells.map((c) => [c.fixed, c.needing]), [[50, 50], [50, 50], [50, 50], [0, 100], [0, 100]])
})

test('a stretch of the frame too short for the day\'s minimum length needs no place: no activity fits there', () => {
  // Frame 2–6, a minimum of 100 minutes; 1A is on a trip from the 3rd to the 5th period: the 2nd (08:30–09:25) and the 6th (12:15–13:10) leave it 55 minutes.
  const day: DemandDay = { ...framed(MONDAY, 2, 6), minimumMinutes: 100 }
  const trip = open(0, [session(MONDAY, '09:25', '12:15')], { fixedClasses: ['1A'] })
  const grade5 = (items: OfferedItem[], days = [day]) => demandByDay(days, classes, items)[0]?.grades[0]?.cells.map((c) => [c.fixed, c.needing])
  assert.deepEqual(grade5([trip]), [[20, 20], [20, 20], [20, 20], [20, 20], [20, 20]], '1A needs nothing on the day, 1B everywhere')
  assert.deepEqual(grade5([trip], [framed(MONDAY, 2, 6)]), [[0, 40], [20, 20], [20, 20], [20, 20], [0, 40]], 'without a minimum the 2nd and the 6th still count')
  assert.deepEqual(grade5([{ ...trip, sessions: [session(MONDAY, '10:30', '12:15')] }]), [[0, 40], [0, 40], [20, 20], [20, 20], [20, 20]], 'from the 4th, 08:30–10:30 is long enough')
  // Who is out of the trip needs places the whole day, as the rest of 1B.
  const away = { ...trip, away: [{ className: '1A', personId: 'a' }] }
  assert.deepEqual(grade5([away]), [[19, 21], [19, 21], [19, 21], [19, 21], [19, 21]])
  // A student of 1B placed into a course over the 2nd to the 5th period is free in the 6th for 55 minutes; one placed into the 2nd to the 4th for 110.
  const course = open(10, [session(MONDAY, '08:30', '12:15')], { eligibleClasses: ['1B'], placed: [{ className: '1B', personId: 'b', beside: false }] })
  assert.deepEqual(grade5([trip, course])?.at(-1), [21, 19])
  assert.deepEqual(grade5([trip, { ...course, sessions: [session(MONDAY, '08:30', '11:20')] }])?.at(-1), [20, 20])
  // A course in the 6th period, accepted before the minimum was raised, stays and 1A may rank it: with it there the 6th counts for 1A again, the 2nd still does not.
  const sixth = open(10, [session(MONDAY, '12:20', '13:10')], { eligibleGrades: [5] })
  assert.deepEqual(demandByDay([day], classes, [trip, sixth])[0]?.grades[0]?.cells.map((c) => [c.needing, c.offered]), [[20, 0], [20, 0], [20, 0], [20, 0], [40, 10]])
  // One 1A may not rank changes nothing for 1A, nor does one without places, nor one that overlaps the trip.
  for (const other of [{ ...sixth, eligibleGrades: [], eligibleClasses: ['1B'] }, { ...sixth, places: 0 }, { ...sixth, sessions: [session(MONDAY, '11:25', '13:10')] }]) {
    assert.equal(demandByDay([day], classes, [trip, other])[0]?.grades[0]?.cells.at(-1)?.needing, 20)
  }
})

test('an activity overlapping a class\'s class activity offers that class nothing, in any cell: its students never rank it', () => {
  // 1A is on a trip in the 2nd period; a course over the 2nd to the 5th period overlaps it, so 1A is never offered it, back from the trip or not.
  const trip = open(0, [session(MONDAY, '08:30', '09:20')], { fixedClasses: ['1A'] })
  const course = open(20, [session(MONDAY, '08:30', '12:15')], { eligibleGrades: [5] })
  const [day] = demandByDay([framed(MONDAY, 2, 5)], classes, [trip, course])
  assert.deepEqual(day?.grades[0]?.cells.map((c) => [c.fixed, c.needing, c.offered]), [[20, 20, 20], [0, 40, 20], [0, 40, 20], [0, 40, 20]], 'every place goes to 1B, in every period')
  // A course after the trip is for both classes again.
  const later = open(20, [session(MONDAY, '10:30', '12:15')], { eligibleGrades: [5] })
  const [afterwards] = demandByDay([framed(MONDAY, 2, 5)], classes, [trip, later])
  assert.deepEqual(afterwards?.grades[0]?.cells.map((c) => c.offered), [0, 0, 20, 20])
})

test('a multi-grade item is shared per cell by the need left there; a session over midnight touches both days\' cells', () => {
  const course = open(20, [session(MONDAY, '08:30', '10:15')], { eligibleGrades: [5, 6] })
  const away = open(0, [session(MONDAY, '08:30', '09:20')], { fixedClasses: ['1A', '1B'] })
  const [day] = demandByDay([framed(MONDAY, 2, 3)], classes, [course, away])
  // The fifth grade is away in the 2nd period and the course overlaps that, so its students never rank it: every place is the sixth grade's, in both periods.
  assert.deepEqual(day?.grades.map((g) => g.cells.map((c) => c.offered)), [[0, 0], [20, 20]])
  // A course after the fifth grade is back is shared in the 3rd period per class: 5.7 + 5.7 + 8.6, in whole places 6 + 6 + 8.
  const [later] = demandByDay([framed(MONDAY, 2, 3)], classes, [open(20, [session(MONDAY, '09:25', '10:15')], { eligibleGrades: [5, 6] }), away])
  assert.deepEqual(later?.grades.map((g) => g.cells.map((c) => c.offered)), [[0, 12], [0, 8]], 'nothing in the 2nd period, which the course does not touch')
  const overnight = open(10, [{ startMs: at(MONDAY, '20:00'), endMs: at(TUESDAY, '09:00') }])
  const [monday, tuesday] = demandByDay([framed(MONDAY, 2, 6), framed(TUESDAY, 2, 6)], classes, [overnight])
  assert.deepEqual(monday?.grades[0]?.cells.map((c) => c.offered), [0, 0, 0, 0, 0], 'Monday evening is outside the frame')
  assert.deepEqual(tuesday?.grades[0]?.cells.map((c) => c.offered), [6, 0, 0, 0, 0], 'Tuesday\'s 2nd period is touched until nine')
})

test('the cells of a day follow the grid; without a frame, or with one the grid lost, the day counts its window whole; a frame is checked against the grid', () => {
  const toMs = (time: string) => at(MONDAY, time)
  const day = { startMs: 0, endMs: DAY }
  // The window of a day without a frame: the grid's first period to its last, 07:35 to 16:50, not the calendar day.
  assert.deepEqual(demandCells(null, DEFAULT_PERIODS, toMs, day), [{ period: null, startMs: at(MONDAY, '07:35'), endMs: at(MONDAY, '16:50') }])
  assert.deepEqual(demandCells({ from: 2, to: 3 }, DEFAULT_PERIODS, toMs, day) satisfies DemandCell[], [{ period: 2, startMs: at(MONDAY, '08:30'), endMs: at(MONDAY, '09:20') }, { period: 3, startMs: at(MONDAY, '09:25'), endMs: at(MONDAY, '10:15') }])
  assert.deepEqual(demandCells({ from: 12, to: 14 }, DEFAULT_PERIODS, toMs, day), [{ period: null, startMs: at(MONDAY, '07:35'), endMs: at(MONDAY, '16:50') }])
  // Only a grid without periods, which its own check refuses, leaves the calendar day.
  assert.deepEqual(demandCells(null, [], toMs, day), [{ period: null, startMs: 0, endMs: DAY }])
  assert.deepEqual(framePeriods({ from: 9, to: 12 }, DEFAULT_PERIODS).map((p) => p.period), [9, 10])
  // The window: the frame's first period to its last, else the grid's day.
  assert.deepEqual(dayWindow({ from: 2, to: 5 }, DEFAULT_PERIODS), { starts: '08:30', ends: '12:15' })
  assert.deepEqual(dayWindow(null, DEFAULT_PERIODS), { starts: '07:35', ends: '16:50' })
  assert.deepEqual(dayWindow({ from: 12, to: 14 }, DEFAULT_PERIODS), { starts: '07:35', ends: '16:50' })
  assert.equal(dayWindow(null, []), null)
  assert.equal(checkFrame({ from: 2, to: 6 }, DEFAULT_PERIODS), undefined)
  assert.equal(checkFrame({ from: 6, to: 2 }, DEFAULT_PERIODS), 'frame_order')
  assert.equal(checkFrame({ from: 2, to: 11 }, DEFAULT_PERIODS), 'frame_period_unknown')
  assert.equal(checkFrame({ from: 1.5, to: 3 }, DEFAULT_PERIODS), 'frame_order')
})

test('the target is the need and the headroom on top, rounded up to a whole place', () => {
  assert.equal(DEFAULT_PLACE_HEADROOM_PERCENT, 20)
  assert.equal(placeTarget(100, 20), 120)
  assert.equal(placeTarget(41, 20), 50, '49.2 places are 50')
  assert.equal(placeTarget(0, 20), 0)
  assert.equal(placeTarget(37, 0), 37)
})

test('students out of a class activity need places like a class without it; whoever is placed directly needs none where their activity is; each student counts once', () => {
  const away = (...ids: string[]) => ids.map((personId) => ({ className: '1A', personId }))
  const placedOf = (className: string, beside: boolean, ...ids: string[]) => ids.map((personId) => ({ className, personId, beside }))
  // 1A (20) is on a trip on Monday; three of them do not go. 1B needs its 20 places as ever.
  const trip = open(0, onDay(MONDAY), { fixedClasses: ['1A'], away: away('a', 'b', 'c') })
  const grade5 = (items: OfferedItem[]) => cellsOf(demandByDay(DAYS, classes, items)[0])?.[0]
  assert.deepEqual(grade5([trip]), { period: null, fixed: 17, needing: 23, offered: 0 })
  // A course for the 5th grade in the trip's hours is for 1B and for the three of 1A.
  assert.deepEqual(grade5([trip, open(10, onDay(MONDAY), { eligibleGrades: [5] })]), { period: null, fixed: 17, needing: 23, offered: 10 })
  // Two of the three are placed directly into a workshop: one of 1A is left, and 1B's 20.
  const workshop = open(3, onDay(MONDAY), { eligibleGrades: [5], placed: placedOf('1A', false, 'a', 'b') })
  assert.deepEqual(grade5([trip, workshop]), { period: null, fixed: 19, needing: 21, offered: 3 })
  // Placed in the morning and in the afternoon of a day counted whole, a student is still one student.
  const afternoon = open(0, [session(MONDAY, '13:15', '15:00')], { placed: placedOf('1A', false, 'a') })
  assert.deepEqual(grade5([trip, workshop, afternoon]), { period: null, fixed: 19, needing: 21, offered: 3 })
  assert.deepEqual(grade5([open(0, onDay(MONDAY), { placed: placedOf('1B', false, 'x') }), open(0, [session(MONDAY, '13:15', '15:00')], { placed: placedOf('1B', false, 'x') })]), { period: null, fixed: 1, needing: 39, offered: 0 })
  // Placed beside the trip, a student of 1A is counted with their class: nothing changes. Of a class without a class activity, they need no place.
  assert.deepEqual(grade5([open(0, onDay(MONDAY), { fixedClasses: ['1A'] }), open(0, onDay(MONDAY), { placed: [...placedOf('1A', true, 'a'), ...placedOf('1B', true, 'w', 'x', 'y', 'z')] })]), { period: null, fixed: 24, needing: 16, offered: 0 })
  // Away from two class activities of one day, a student needs one place, not two; never more than the class.
  const morningTrip = open(0, [session(MONDAY, '08:30', '10:15')], { fixedClasses: ['1A'], away: away('a') })
  const afternoonTrip = open(0, [session(MONDAY, '13:15', '15:00')], { fixedClasses: ['1A'], away: away('a', 'b') })
  assert.deepEqual(grade5([morningTrip, afternoonTrip]), { period: null, fixed: 18, needing: 22, offered: 0 })
})

test('an activity that overlaps a class activity is for those of the class who are out of it, in every period it touches, also after the class is back', () => {
  // Monday framed from the 2nd to the 5th period. 1A is away in the 2nd and 3rd; a course for 1A alone runs from the 2nd to the 5th.
  const day = [framed(MONDAY, 2, 5)]
  const course = open(10, [session(MONDAY, '08:30', '12:15')], { eligibleClasses: ['1A'] })
  const offered = (items: OfferedItem[]) => demandByDay(day, classes, items)[0]?.grades[0]?.cells.map((cell) => cell.offered)
  // Everyone on the trip: the course starts during it, so nobody of 1A ranks it, in the afternoon either.
  assert.deepEqual(offered([open(0, [session(MONDAY, '08:30', '10:15')], { fixedClasses: ['1A'] }), course]), [0, 0, 0, 0])
  // One of 1A does not go: the course is theirs, in all four periods; while the class is away its places are their
  // choice, once it is back it is one place among the twenty the class needs, since the other nineteen never rank it.
  const trip = open(0, [session(MONDAY, '08:30', '10:15')], { fixedClasses: ['1A'], away: [{ className: '1A', personId: 'a' }] })
  assert.deepEqual(offered([trip, course]), [10, 10, 1, 1])
  // Placed into something else in the 4th period, the course overlaps their placement: they never rank it, in any period.
  const rehearsal = open(0, [session(MONDAY, '10:30', '11:20')], { placed: [{ className: '1A', personId: 'a', beside: false }] })
  assert.deepEqual(offered([trip, course, rehearsal]), [0, 0, 0, 0])
  // The same without a class activity: of 1B's twenty, the one placed in the 2nd period is not whom a course over the 2nd and 3rd is for.
  const early = open(0, [session(MONDAY, '08:30', '09:20')], { placed: [{ className: '1B', personId: 'x', beside: false }] })
  const long = open(30, [session(MONDAY, '08:30', '10:15')], { eligibleClasses: ['1B'] })
  const cells = demandByDay(day, classes, [early, long])[0]?.grades[0]?.cells.map((cell) => [cell.needing, cell.offered])
  assert.deepEqual(cells, [[39, 30], [40, 19], [40, 0], [40, 0]], 'he needs a place again in the 3rd period, and the course is not it: there it counts for the other nineteen, one place each')
})
