// Places needed against places offered, per project day and grade (D-13):
// what the organizer watches while proposals come in, and what a teacher
// sees before proposing. A day is counted in cells: one per period of its
// attendance frame, when the organizer set one (everyone is at school from
// the 2nd to the 6th period, say), else the day's window: from the grid's
// first period to its last, so an evening activity offers no daytime place. A class activity
// takes its classes out of every cell it touches, so a class back from a
// trip at eleven needs places again from the 5th period; an activity open
// to several classes counts its places for each of them in proportion to
// what they still need in the cell, since the offer is assumed to draw
// every eligible class alike. Pure arithmetic over the roster's class
// sizes and the catalogue; instants are epoch milliseconds the caller
// computed in the school's zone. A class's students never rank an activity
// that overlaps one of their class activities (choices.ts offeredTo), so
// such an activity offers that class nothing, in any cell, even where the
// class is back from its trip. Nor does a student need a place in a free
// stretch of the day too short for any activity: every activity a student
// may be offered reaches the day's minimum length inside the window
// (catalogue.ts lengthStandings), so 2nd period free before a class trip
// from the 3rd, with a minimum of 100 minutes, needs no place; unless an
// activity they may rank lies there already, accepted before the minimum
// was raised, which nothing re-checks.

import { overlaps } from './catalogue.ts'
import type { Period } from './periods.ts'

export interface ClassSize {
  className: string
  grade: number
  students: number
}

/** An activity as the demand sees it: where it counts, for whom, how many places, when. */
export interface OfferedItem {
  fixedClasses: readonly string[]
  eligibleGrades: readonly number[]
  eligibleClasses: readonly string[]
  places: number
  /** Its sessions' spans. */
  sessions: readonly { startMs: number, endMs: number }[]
  /**
   * The students placed into it directly (placements.ts), each once: they
   * hold a place of their own and need none in the cells it touches.
   * `beside` marks a placement beside a class activity the student stays
   * in: counted with their class there. Left out: nobody.
   */
  placed?: readonly PlacedOf[]
  /** For a class activity, the students of its classes who are not in it: taken out by hand, or by a direct placement elsewhere. They need places like a class without it. Left out: nobody. */
  away?: readonly AwayOf[]
}

/** A student placed directly into an activity; the id tells one student from another, nothing more. */
export interface PlacedOf {
  className: string
  personId: string
  beside: boolean
}

/** A student of a class activity's class who is not in it. */
export interface AwayOf {
  className: string
  personId: string
}

/** The attendance frame of a project day: everyone is at school from period `from` to period `to` of the grid. */
export interface Frame {
  from: number
  to: number
}

/** One cell of a day: a period of its frame, or the whole day (`period` null), with its span. */
export interface DemandCell {
  period: number | null
  startMs: number
  endMs: number
}

/** A project day as the demand counts it. */
export interface DemandDay {
  date: string
  frame: Frame | null
  cells: readonly DemandCell[]
  /** The day's minimum length of an activity, in minutes (campaign_day.min_activity_minutes); left out or null: none. */
  minimumMinutes?: number | null
}

export interface CellDemand {
  period: number | null
  /** Students of the grade who need no place in this cell: in a class activity touching it, placed directly, or free there for less than the day's minimum length. */
  fixed: number
  /** students − fixed: who needs a place in this cell. */
  needing: number
  /** Places offered to the grade in this cell, shares of shared items included; rounded to a whole place. */
  offered: number
}

export interface GradeDemand {
  grade: number
  /** Students of the grade in the roster. */
  students: number
  /** One per cell of the day, in the day's order. */
  cells: CellDemand[]
}

export interface DayDemand {
  date: string
  frame: Frame | null
  /** The cells' periods, in order: the frame's, or `[null]` for a day counted whole. */
  periods: (number | null)[]
  grades: GradeDemand[]
}

/** The grid's periods a frame spans, in order; a period the grid no longer has is left out. */
export function framePeriods(frame: Frame, grid: readonly Period[]): Period[] {
  return grid.filter((p) => p.period >= frame.from && p.period <= frame.to).sort((a, b) => a.period - b.period)
}

/**
 * The window of a project day, as clock times: from the start of the first
 * period of its attendance frame to the end of its last; without a frame,
 * or with one none of whose periods the grid still has, from the start of
 * the grid's first period to the end of its last. What a session credits on
 * the day is the time it shares with the window (catalogue.ts creditsOf),
 * and the demand counts nothing outside it. Null only for a grid without
 * periods, which the grid's own check refuses.
 */
export function dayWindow(frame: Frame | null, grid: readonly Period[]): { starts: string, ends: string } | null {
  const framed = frame === null ? [] : framePeriods(frame, grid)
  const periods = framed.length > 0 ? framed : [...grid].sort((a, b) => a.period - b.period)
  const first = periods[0]
  const last = periods.at(-1)
  return first === undefined || last === undefined ? null : { starts: first.starts, ends: last.ends }
}

/**
 * The cells of a project day: with a frame one per period of it, spanned
 * by the period's clock times on that date (`toMs` turns a time of the day
 * into an instant), else one for the day's window (dayWindow), so an
 * evening activity offers no place for the day. A frame none of whose
 * periods the grid has counts the window whole, so a changed grid loses no
 * day; `day` stands in only for a grid without periods.
 */
export function demandCells(frame: Frame | null, grid: readonly Period[], toMs: (time: string) => number, day: { startMs: number, endMs: number }): DemandCell[] {
  const periods = frame === null ? [] : framePeriods(frame, grid)
  if (periods.length > 0) return periods.map((p) => ({ period: p.period, startMs: toMs(p.starts), endMs: toMs(p.ends) }))
  const window = dayWindow(null, grid)
  return [window === null ? { period: null, startMs: day.startMs, endMs: day.endMs } : { period: null, startMs: toMs(window.starts), endMs: toMs(window.ends) }]
}

export const FRAME_PROBLEM_CODES = ['frame_order', 'frame_period_unknown'] as const
export type FrameProblemCode = typeof FRAME_PROBLEM_CODES[number]

/** What is wrong with a frame against the grid: it ends before it starts, or names a period the grid does not have. */
export function checkFrame(frame: Frame, grid: readonly Period[]): FrameProblemCode | undefined {
  if (!Number.isInteger(frame.from) || !Number.isInteger(frame.to) || frame.to < frame.from) return 'frame_order'
  const periods = new Set(grid.map((p) => p.period))
  if (!periods.has(frame.from) || !periods.has(frame.to)) return 'frame_period_unknown'
  return undefined
}

/** Whether an activity touches a cell: a session of it shares an instant with the cell's span. */
function touches(item: OfferedItem, cell: DemandCell): boolean {
  return item.sessions.some((s) => overlaps(s, cell))
}

/**
 * The demand of every project day, cell by cell: per grade, the students,
 * the ones a class activity takes in the cell, the rest who need a place,
 * and the places the items offer them. Items are counted per class first (a
 * class activity takes its classes out; an item's places split over its
 * eligible classes by their remaining need), then summed per grade.
 */
export function demandByDay(days: readonly DemandDay[], classes: readonly ClassSize[], items: readonly OfferedItem[]): DayDemand[] {
  const grades = [...new Set(classes.map((c) => c.grade))].sort((a, b) => a - b)
  const classActivities = classActivitiesOf(classes, items)
  return days.map((day) => {
    const cells = day.cells.map((cell) => cellDemand(cell, classes, items.filter((item) => touches(item, cell)), classActivities, items, gapsOf(day)))
    return {
      date: day.date,
      frame: day.frame,
      periods: day.cells.map((cell) => cell.period),
      grades: grades.map((grade) => {
        const own = classes.filter((c) => c.grade === grade)
        const students = own.reduce((sum, c) => sum + c.students, 0)
        return {
          grade,
          students,
          cells: cells.map(({ period, needing, offered }) => {
            const stillNeeding = own.reduce((sum, c) => sum + (needing.get(c.className) ?? 0), 0)
            return { period, fixed: students - stillNeeding, needing: stillNeeding, offered: own.reduce((sum, c) => sum + (offered.get(c.className) ?? 0), 0) }
          }),
        }
      }),
    }
  })
}

/** What one item offers one class in one cell. */
export interface ItemShare {
  item: OfferedItem
  grade: number
  date: string
  period: number | null
  places: number
}

/**
 * Per item, what it offers each grade in each cell: the shares the demand
 * sums, so a page can say where an activity's places go and what a cell
 * offers without it. Items without places offer nothing.
 */
export function itemShares(days: readonly DemandDay[], classes: readonly ClassSize[], items: readonly OfferedItem[]): ItemShare[] {
  const classActivities = classActivitiesOf(classes, items)
  const shares: ItemShare[] = []
  for (const day of days) {
    for (const cell of day.cells) {
      const { byItem } = cellDemand(cell, classes, items.filter((item) => touches(item, cell)), classActivities, items, gapsOf(day))
      for (const [item, perClass] of byItem) {
        for (const grade of [...new Set(classes.map((c) => c.grade))].sort((a, b) => a - b)) {
          const places = classes.filter((c) => c.grade === grade).reduce((sum, c) => sum + (perClass.get(c.className) ?? 0), 0)
          if (places > 0) shares.push({ item, grade, date: day.date, period: cell.period, places })
        }
      }
    }
  }
  return shares
}

/** The class activities of each class: an item overlapping one of them is not for that class, only for those of it who are out of the class activity. */
function classActivitiesOf(classes: readonly ClassSize[], items: readonly OfferedItem[]): Map<string, OfferedItem[]> {
  return new Map(classes.map((c) => [c.className, items.filter((item) => item.fixedClasses.includes(c.className))]))
}

/** A day's window, its cells from the first's start to the last's end, and its minimum length, both in epoch milliseconds. */
interface Gaps {
  startMs: number
  endMs: number
  minimumMs: number
}

function gapsOf(day: DemandDay): Gaps {
  const first = day.cells[0]
  const last = day.cells.at(-1)
  return { startMs: first?.startMs ?? 0, endMs: last?.endMs ?? 0, minimumMs: Math.max(0, day.minimumMinutes ?? 0) * 60_000 }
}

/**
 * Whether a cell lies in a free stretch too short for any activity, for a
 * student held by `busy` (the sessions of the class activities they are in
 * and the activities they are placed into): from the end of what holds them
 * before the cell, or the window's start, to the start of what holds them
 * after it, or the window's end. Never for a cell they are held in, and
 * never where one of `open`, the activities with places in the cell that
 * their class may rank, keeps clear of what holds them: an activity
 * accepted before the minimum was raised stays, and they may take it. Each
 * stretch is judged alone: an activity in two sessions, one in each of two
 * short stretches, could reach the minimum together (lengthStandings sums a
 * day's sessions) and is reckoned with only once it is there.
 */
function tooShort(cell: DemandCell, busy: readonly { startMs: number, endMs: number }[], gaps: Gaps, open: readonly OfferedItem[]): boolean {
  if (gaps.minimumMs === 0 || busy.some((span) => overlaps(span, cell))) return false
  if (open.some((item) => !overlapsFixed(item, busy))) return false
  const startMs = Math.max(gaps.startMs, ...busy.filter((span) => span.endMs <= cell.startMs).map((span) => span.endMs))
  const endMs = Math.min(gaps.endMs, ...busy.filter((span) => span.startMs >= cell.endMs).map((span) => span.startMs))
  return endMs - startMs < gaps.minimumMs
}

/**
 * Of one class, who is free in the cell for less than the day's minimum
 * length: the students named nowhere (`bulk`, held by every class activity
 * of the class) as one, and by id those out of one of its class activities
 * or placed directly, each held by what they are in.
 */
function shortOf(c: ClassSize, cell: DemandCell, inCell: readonly OfferedItem[], classActivities: readonly OfferedItem[], catalogue: readonly OfferedItem[], gaps: Gaps): { bulk: boolean, named: number, ids: Set<string> } {
  if (gaps.minimumMs === 0) return { bulk: false, named: 0, ids: new Set() }
  const open = inCell.filter((item) => item.places > 0 && mayRank(c, item))
  const away = classActivities.flatMap((activity) => (activity.away ?? []).filter((a) => a.className === c.className).map((a) => a.personId))
  const placed = catalogue.flatMap((item) => (item.placed ?? []).filter((p) => p.className === c.className).map((p) => p.personId))
  const named = new Set([...away, ...placed])
  const ids = new Set([...named].filter((personId) => tooShort(cell, [
    ...classActivities.filter((activity) => !(activity.away ?? []).some((a) => a.personId === personId)).flatMap((activity) => activity.sessions),
    ...catalogue.filter((item) => (item.placed ?? []).some((p) => p.personId === personId)).flatMap((item) => item.sessions),
  ], gaps, open)))
  return { bulk: tooShort(cell, classActivities.flatMap((activity) => activity.sessions), gaps, open), named: named.size, ids }
}

/** Per class of one cell: who still needs a place, and the places offered them, over the items touching the cell; and per item its share per class. */
function cellDemand(cell: DemandCell, classes: readonly ClassSize[], inCell: readonly OfferedItem[], classActivities: ReadonlyMap<string, readonly OfferedItem[]>, catalogue: readonly OfferedItem[], gaps: Gaps): { period: number | null, needing: Map<string, number>, offered: Map<string, number>, byItem: Map<OfferedItem, Map<string, number>> } {
  const fixedClasses = new Set(inCell.flatMap((item) => item.fixedClasses))
  // Who is free here for less than the day's minimum length needs no place here: no activity fits.
  const short = new Map(classes.map((c) => [c.className, shortOf(c, cell, inCell, classActivities.get(c.className) ?? [], catalogue, gaps)]))
  // Of a class in a class activity here, only those not in it need a place; of any class, whoever is placed directly
  // into an activity here needs none (beside a class activity they are counted with their class already).
  // Each student once, however many activities of the cell name them: a day counted whole has a morning and an afternoon.
  const awayOf = (className: string) => new Set(inCell.filter((item) => item.fixedClasses.includes(className)).flatMap((item) => (item.away ?? []).filter((a) => a.className === className).map((a) => a.personId)))
  const placedOf = (className: string, fixed: boolean) => new Set(inCell.flatMap((item) => (item.placed ?? []).filter((p) => p.className === className && !(fixed && p.beside)).map((p) => p.personId)))
  const needing = new Map(classes.map((c) => {
    const fixed = fixedClasses.has(c.className)
    const placed = placedOf(c.className, fixed)
    const { bulk, named, ids } = short.get(c.className) ?? { bulk: false, named: 0, ids: new Set<string>() }
    const unplacedShort = [...ids].filter((personId) => !placed.has(personId)).length
    if (!fixed) return [c.className, Math.max(0, c.students - placed.size - unplacedShort - (bulk ? Math.max(0, c.students - named) : 0))]
    // Of a class in a class activity here, only those out of it can need a place, and of them those not placed.
    const away = awayOf(c.className)
    return [c.className, Math.min(c.students, [...away].filter((personId) => !placed.has(personId) && !ids.has(personId)).length)]
  }))
  const offered = new Map(classes.map((c) => [c.className, 0]))
  const byItem = new Map<OfferedItem, Map<string, number>>()
  /**
   * How many of a class an item is for in this cell: all of it who need a
   * place; but of a class with a class activity the item overlaps, anywhere
   * on its sessions, only those who are out of every such activity (they
   * may rank it, the rest of the class never does), and are not placed
   * here. So a class back from a trip at eleven is offered nothing by an
   * item that started during the trip, except those who did not go.
   */
  const needOf = (c: ClassSize, item: OfferedItem): number => {
    const needs = needing.get(c.className) ?? 0
    const placed = placedOf(c.className, fixedClasses.has(c.className))
    const shortHere = short.get(c.className)?.ids ?? new Set<string>()
    // Whoever is placed into another activity that overlaps the item, in whatever period, never ranks the item: of those
    // who need a place here, they are not whom it is for.
    const taken = new Set(catalogue.filter((other) => other !== item && overlapsFixed(item, other.sessions)).flatMap((other) => (other.placed ?? []).filter((p) => p.className === c.className).map((p) => p.personId)))
    const blocking = (classActivities.get(c.className) ?? []).filter((activity) => activity !== item && overlapsFixed(item, activity.sessions))
    if (blocking.length === 0) return Math.max(0, needs - [...taken].filter((personId) => !placed.has(personId) && !shortHere.has(personId)).length)
    const out = blocking.map((activity) => new Set((activity.away ?? []).filter((a) => a.className === c.className).map((a) => a.personId)))
    const free = [...(out[0] ?? [])].filter((personId) => out.every((set) => set.has(personId)) && !placed.has(personId) && !taken.has(personId) && !shortHere.has(personId))
    return Math.min(needs, free.length)
  }
  for (const item of inCell) {
    if (item.places <= 0) continue
    const needs = new Map(classes.filter((c) => mayRank(c, item)).map((c) => [c.className, needOf(c, item)]))
    // A class the item is not for (its class activity overlaps it, and nobody of it is out) is not among those it splits over.
    const eligible = classes.filter((c) => needs.has(c.className) && ((needs.get(c.className) ?? 0) > 0 || !(classActivities.get(c.className) ?? []).some((activity) => activity !== item && overlapsFixed(item, activity.sessions))))
    const need = eligible.reduce((sum, c) => sum + (needs.get(c.className) ?? 0), 0)
    // Nobody left to place in any eligible class: the places go nowhere.
    if (need === 0) continue
    const mine = new Map<string, number>()
    for (const [className, share] of splitWhole(item.places, eligible.map((c) => [c.className, (needs.get(c.className) ?? 0) / need]))) {
      offered.set(className, (offered.get(className) ?? 0) + share)
      mine.set(className, share)
    }
    byItem.set(item, mine)
  }
  return { period: cell.period, needing, offered, byItem }
}

/**
 * `total` whole places over the keys by their fractions (which sum to 1),
 * largest remainder first, so the shares add up to `total` exactly and no
 * item is counted for more places than it has.
 */
function splitWhole(total: number, fractions: readonly [string, number][]): [string, number][] {
  const floors = fractions.map(([key, fraction]) => ({ key, exact: total * fraction, share: Math.floor(total * fraction) }))
  let remainder = total - floors.reduce((sum, f) => sum + f.share, 0)
  for (const f of [...floors].sort((a, b) => (b.exact - b.share) - (a.exact - a.share) || a.key.localeCompare(b.key, 'en'))) {
    if (remainder <= 0) break
    f.share += 1
    remainder -= 1
  }
  return floors.map((f) => [f.key, f.share])
}

/** Whether the item overlaps one of the spans a class is fixed into: its students are never offered it then. */
function overlapsFixed(item: OfferedItem, fixed: readonly { startMs: number, endMs: number }[]): boolean {
  return item.sessions.some((s) => fixed.some((f) => overlaps(s, f)))
}

/** Whether students of the class may rank the item: not fixed into it, and within its grade and class rules. */
function mayRank(c: ClassSize, item: OfferedItem): boolean {
  if (item.fixedClasses.includes(c.className)) return false
  if (item.eligibleGrades.length > 0 && !item.eligibleGrades.includes(c.grade)) return false
  if (item.eligibleClasses.length > 0 && !item.eligibleClasses.includes(c.className)) return false
  return true
}

/** How many places more than the need a registration aims for, unless it says otherwise: a fifth. */
export const DEFAULT_PLACE_HEADROOM_PERCENT = 20

/**
 * The places a cell should offer a grade whose `needing` students need one:
 * the need and `percent` more, rounded up, so the wishes have room. A grade
 * offered fewer is short of the target, though not of places.
 */
export function placeTarget(needing: number, percent: number): number {
  return Math.ceil((needing * (100 + percent)) / 100)
}
