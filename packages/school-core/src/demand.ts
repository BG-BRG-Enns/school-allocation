// Places needed against places offered, per project day and grade (D-13):
// what the organizer watches while proposals come in, and what a teacher
// sees before proposing. A day is counted in cells: one per period of its
// attendance frame, when the organizer set one (everyone is at school from
// the 2nd to the 6th period, say), else the day's window: from the grid's
// first period to its last, so an evening activity offers no daytime place.
// An activity offers its places in every cell it touches. A class activity
// takes its classes out of every cell it touches, so a class back from a
// trip at eleven needs places again from the 5th period. The places of a
// cell are shared over the classes that need them all at once (poolPlaces):
// each place counts once, for the class that misses it most, so an
// activity open to several grades counts where the other activities of the
// cell leave places missing, and no grade is counted short while an
// activity open to it gives the others places beyond their need.
// Pure arithmetic over the roster's class sizes and the catalogue; instants
// are epoch milliseconds the caller computed in the school's zone. A
// class's students never rank an activity that overlaps one of their class
// activities (choices.ts offeredTo), so such an activity offers that class
// nothing, in any cell, even where the class is back from its trip. Nor
// does a student need a place in a free stretch of the day too short for
// any activity: every activity a student may be offered reaches the day's
// minimum length inside the window (catalogue.ts lengthStandings), so 2nd
// period free before a class trip from the 3rd, with a minimum of 100
// minutes, needs no place; unless an activity they may rank lies there
// already, accepted before the minimum was raised, which nothing re-checks.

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
  /** Places offered to the grade in this cell: what the activities touching it give its classes when their places are shared (poolPlaces), in whole places. */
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
 * class activity takes its classes out; the places of the cell are shared
 * over the classes that need them, poolPlaces), then summed per grade.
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

/** Per class of one cell: who still needs a place, and the places offered them by the items touching the cell, shared (poolPlaces). */
function cellDemand(cell: DemandCell, classes: readonly ClassSize[], inCell: readonly OfferedItem[], classActivities: ReadonlyMap<string, readonly OfferedItem[]>, catalogue: readonly OfferedItem[], gaps: Gaps): { period: number | null, needing: Map<string, number>, offered: Map<string, number> } {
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
  // The activities students are placed into, the only ones whose placements keep anyone from an item.
  const placing = catalogue.filter((other) => (other.placed ?? []).length > 0)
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
    const taken = new Set(placing.filter((other) => other !== item && overlapsFixed(item, other.sessions)).flatMap((other) => (other.placed ?? []).filter((p) => p.className === c.className).map((p) => p.personId)))
    const blocking = (classActivities.get(c.className) ?? []).filter((activity) => activity !== item && overlapsFixed(item, activity.sessions))
    if (blocking.length === 0) return Math.max(0, needs - [...taken].filter((personId) => !placed.has(personId) && !shortHere.has(personId)).length)
    const out = blocking.map((activity) => new Set((activity.away ?? []).filter((a) => a.className === c.className).map((a) => a.personId)))
    const free = [...(out[0] ?? [])].filter((personId) => out.every((set) => set.has(personId)) && !placed.has(personId) && !taken.has(personId) && !shortHere.has(personId))
    return Math.min(needs, free.length)
  }
  // Each item gives to the classes that may rank it and have someone it is for; to all of a class's need and more (the
  // target's headroom), but to a class of whom only some may take it, to those alone.
  const offers = inCell.filter((item) => item.places > 0).map((item) => ({
    places: item.places,
    for: classes.filter((c) => mayRank(c, item)).flatMap((c) => {
      const may = needOf(c, item)
      return may > 0 ? [{ className: c.className, cap: may < (needing.get(c.className) ?? 0) ? may : Infinity }] : []
    }),
  }))
  return { period: cell.period, needing, offered: poolPlaces(needing, offers) }
}

/** One activity's places in a cell, and the classes it may give them to, each at most `cap` places (Infinity: no limit but its places). */
export interface PoolOffer {
  places: number
  for: readonly { className: string, cap: number }[]
}

/**
 * The places of one cell shared over the classes that need them (`needing`,
 * per class), all activities at once: place by place, the next goes to the
 * class with the least offered for its need, the place and a half more
 * counted (Sainte-Laguë, so big and small classes round alike), as long as
 * an activity may still give it one, if need be by handing one of its
 * places on to another class that a third activity can give one instead.
 * A class no activity can give one more to that way gets no more. So each
 * place counts once, where it is missing most, and what a class gets
 * depends neither on the order of the activities nor of the classes (ties
 * go to the class first by name); a class without need gets nothing. Every
 * place is given while a class it may go to needs one, so the sum is what
 * the offers can reach. In whole places, rounded once for the cell.
 */
export function poolPlaces(needing: ReadonlyMap<string, number>, offers: readonly PoolOffer[]): Map<string, number> {
  const names = [...needing.keys()].sort((a, b) => a.localeCompare(b, 'en'))
  const index = new Map(names.map((name, k) => [name, k]))
  const need = names.map((name) => needing.get(name) ?? 0)
  const got = names.map(() => 0)
  const left = offers.map((offer) => offer.places)
  // Per offer the classes it may give to, with what it gives each; per class where it is in those lists.
  const edges = offers.map((offer) => offer.for.flatMap(({ className, cap }) => {
    const k = index.get(className)
    return k === undefined || cap <= 0 ? [] : [{ k, cap, given: 0 }]
  }))
  const reachedBy: { offer: number, edge: number }[][] = names.map(() => [])
  edges.forEach((list, offer) => list.forEach(({ k }, edge) => reachedBy[k]?.push({ offer, edge })))
  const done = need.map((n, k) => n <= 0 || (reachedBy[k] ?? []).length === 0)
  const none = { k: -1, cap: 0, given: 0 }
  const edgeAt = (offer: number, edge: number) => edges[offer]?.[edge] ?? none
  // One search after the other, each marking what it reached with its number, so nothing is cleared between them:
  // per offer the edge it gives one more along, per class the offer and edge that take one back from it.
  let search = 0
  const offerSeen = new Int32Array(offers.length)
  const givesBy = new Int32Array(offers.length)
  const classSeen = new Int32Array(names.length)
  const takenBy = new Int32Array(names.length)
  const takenAt = new Int32Array(names.length)
  const queue = new Int32Array(offers.length)
  for (;;) {
    // The neediest class not done: the least (got + ½) / need, compared without dividing; the first by name on a tie.
    let c = -1
    for (let k = 0; k < names.length; k++) {
      if (done[k] === true) continue
      if (c === -1 || (2 * (got[k] ?? 0) + 1) * (need[c] ?? 0) < (2 * (got[c] ?? 0) + 1) * (need[k] ?? 0)) c = k
    }
    if (c === -1) break
    // Most places come straight from an offer to c that has one left.
    const direct = (reachedBy[c] ?? []).find((at) => (left[at.offer] ?? 0) > 0 && edgeAt(at.offer, at.edge).given < edgeAt(at.offer, at.edge).cap)
    if (direct !== undefined) {
      left[direct.offer] = (left[direct.offer] ?? 0) - 1
      edgeAt(direct.offer, direct.edge).given += 1
      got[c] = (got[c] ?? 0) + 1
      continue
    }
    // Else backwards from c: a full offer may give c one if it takes one back from a class it gives to, and another
    // offer gives that class one more, and so on, until an offer with a place left.
    search += 1
    let tail = 0
    const reach = (k: number) => {
      for (const at of reachedBy[k] ?? []) {
        const e = edgeAt(at.offer, at.edge)
        if (offerSeen[at.offer] === search || e.given >= e.cap) continue
        offerSeen[at.offer] = search
        givesBy[at.offer] = at.edge
        queue[tail++] = at.offer
      }
    }
    classSeen[c] = search
    reach(c)
    let found = -1
    for (let head = 0; head < tail && found === -1; head++) {
      const offer = queue[head] ?? -1
      if ((left[offer] ?? 0) > 0) {
        found = offer
        break
      }
      const list = edges[offer] ?? []
      for (let edge = 0; edge < list.length; edge++) {
        const e = edgeAt(offer, edge)
        if (e.given === 0 || classSeen[e.k] === search) continue
        classSeen[e.k] = search
        takenBy[e.k] = offer
        takenAt[e.k] = edge
        reach(e.k)
      }
    }
    if (found === -1) {
      done[c] = true
      continue
    }
    left[found] = (left[found] ?? 0) - 1
    for (let offer = found; ;) {
      const e = edgeAt(offer, givesBy[offer] ?? -1)
      e.given += 1
      if (e.k === c || e.k === -1) break
      offer = takenBy[e.k] ?? -1
      edgeAt(offer, takenAt[e.k] ?? -1).given -= 1
    }
    got[c] = (got[c] ?? 0) + 1
  }
  return new Map(names.map((name, k) => [name, got[k] ?? 0]))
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
