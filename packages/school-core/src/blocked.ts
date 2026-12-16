// An activity a class activity keeps its classes from (the school's
// feedback of 2026-12-16): a class's students never rank an activity that
// overlaps one of their class activities (choices.ts offeredTo), so a
// rally for the 5th and 6th grades that runs into a final all their
// classes attend is offered to nobody, and nothing said so but the "helps
// with" line it lacked. Found here, pure, over the spans the caller
// computed: the check tells the form and the review page, and the
// organizer's list works it out from the activities it has. Whoever is out
// of the class activity may still rank it; the warning is about classes.

import { overlaps } from './catalogue.ts'
import type { ClassActivity } from './class-conflicts.ts'

/** An activity as the check reads it: its own classes, whom else it is open to, its places, its sessions. */
export interface BlockedShape extends ClassActivity {
  eligibleGrades: readonly number[]
  eligibleClasses: readonly string[]
  places: number
}

/** A class activity that keeps classes from the activity, with the first span the two share. */
export interface Blocker {
  itemId: string
  startMs: number
  endMs: number
}

/** Whom class activities keep from an activity. */
export interface Blocked {
  /** No class the activity is open to may rank it. */
  nobody: boolean
  /** The grades none of whose classes may rank it: every grade it is open to when nobody may, else those its lists name. */
  grades: number[]
  /** The class activities that keep those grades' classes from it, in the order of `others`. */
  by: Blocker[]
}

/**
 * Whom the class activities among `others` keep from `item`: a class is
 * kept from it when one of its class activities overlaps it, and a grade
 * when all its classes the activity is open to are. Said when nobody may
 * rank it, and else only for the grades its lists name: an activity open
 * to every grade on a day of class trips leaves out the classes away, as
 * it should, and that needs no word. Nothing for an activity without
 * places (a class activity's own, or its teachers' alone), which nobody
 * ranks anyway, nor for one open to no class. An extra is the caller's to
 * leave out: it is ranked by nobody, kept from it or not.
 */
export function blockedBy(item: BlockedShape, classes: readonly { className: string, grade: number }[], others: readonly ClassActivity[]): Blocked | null {
  if (item.places <= 0) return null
  const open = classes.filter((c) => !item.fixedClasses.includes(c.className) && (item.eligibleGrades.length === 0 || item.eligibleGrades.includes(c.grade)) && (item.eligibleClasses.length === 0 || item.eligibleClasses.includes(c.className)))
  if (open.length === 0) return null
  const overlapping = others.filter((other) => other.id !== item.id && other.fixedClasses.length > 0 && other.sessions.some((s) => item.sessions.some((t) => overlaps(s, t))))
  const keptBy = new Map(open.map((c) => [c.className, overlapping.filter((other) => other.fixedClasses.includes(c.className))]))
  const grades = [...new Set(open.map((c) => c.grade))].sort((a, b) => a - b)
  const kept = grades.filter((grade) => open.filter((c) => c.grade === grade).every((c) => (keptBy.get(c.className) ?? []).length > 0))
  const nobody = kept.length === grades.length
  const named = item.eligibleGrades.length > 0 || item.eligibleClasses.length > 0
  const reported = nobody || named ? kept : []
  if (reported.length === 0) return null
  const ids = new Set(open.filter((c) => reported.includes(c.grade)).flatMap((c) => (keptBy.get(c.className) ?? []).map((other) => other.id)))
  return { nobody, grades: reported, by: overlapping.filter((other) => ids.has(other.id)).map((other) => ({ itemId: other.id, ...sharedSpan(item, other) })) }
}

/** The first span two overlapping activities share, by the first's sessions, then the second's. */
function sharedSpan(a: ClassActivity, b: ClassActivity): { startMs: number, endMs: number } {
  for (const s of a.sessions) {
    for (const t of b.sessions) {
      if (overlaps(s, t)) return { startMs: Math.max(s.startMs, t.startMs), endMs: Math.min(s.endMs, t.endMs) }
    }
  }
  return { startMs: 0, endMs: 0 }
}
