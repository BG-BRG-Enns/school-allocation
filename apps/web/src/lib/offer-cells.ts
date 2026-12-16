// The cells of the demand as the pages say them (school-core
// offer-gate.ts): where an activity's places go, in words ("5.
// Schulstufe, 4.–5. EH"), what a submitted activity brings, why the gate
// refuses, and whom class activities keep from an activity.

import type { BlockedView, Item, ItemBrings } from '@school-allocation/api-contracts'
import { blockedBy, describeCells, gateRefused, isExtra, type DayDemand, type DescribedCells, type GateCell, type OfferedItem, type ServedCell } from '@school-allocation/school-core'
import { formatDay, localDateOf, localTimeOf } from './format.ts'
import { t } from './i18n.ts'

/** An activity as the demand sees it, from the item a page holds. */
export function offerOf(item: { places: number, fixedClasses: readonly string[], eligibleGrades: readonly number[], eligibleClasses: readonly string[], sessions: readonly { startsAt: string, endsAt: string }[] }): OfferedItem {
  return { places: item.places, fixedClasses: item.fixedClasses, eligibleGrades: item.eligibleGrades, eligibleClasses: item.eligibleClasses, sessions: item.sessions.map((s) => ({ startMs: Date.parse(s.startsAt), endMs: Date.parse(s.endsAt) })) }
}

/** Described cells in words: per day, the grades with their periods, "Mo., 21.06.: 5. Schulstufe, 4.–5. EH; 9. Schulstufe" and days joined with " · ". */
export function cellsText(described: readonly DescribedCells[], spoken = false): string {
  const days = [...new Set(described.map((d) => d.date))]
  return days.map((date) => {
    const grades = described.filter((d) => d.date === date).map((d) => {
      const grade = t.common.gradeOrdinal(d.grade)
      return d.periods === null ? grade : `${grade}, ${d.periods.map((run) => (spoken ? t.format.periodsSpoken(run.from, run.to) : t.format.periods(run.from, run.to))).join(' + ')}`
    })
    return `${formatDay(date)}: ${grades.join('; ')}`
  }).join(' · ')
}

/**
 * What a submitted activity brings, as the organizer's table says it, from
 * the demand's `brings` (the cells it serves that the demand with it offers
 * more in than without it, judged without it): those of them short of the
 * target; enough places when none is; null when it adds places to no cell
 * it serves (a grade a class activity keeps from it, one the other
 * activities already give all they can).
 */
export function bringsText(brings: ItemBrings | undefined, demand: readonly DayDemand[]): string | null {
  if (brings === undefined || brings.cells.length === 0) return null
  const under = brings.cells.filter((cell) => !cell.reached)
  return under.length === 0 ? t.campaign.items.bringsNothing : t.campaign.items.brings(cellsText(describeCells(under, demand)))
}

/** The sentence of the form and the review page for whom class activities keep from an activity (the check's `blocked`). */
export function blockedSentence(blocked: BlockedView): string {
  const by = blocked.by.map((b) => t.item.blocked.by(b.title, formatDay(localDateOf(b.startsAt)), localTimeOf(b.startsAt), localTimeOf(b.endsAt))).join('; ')
  return blocked.nobody ? t.item.blocked.nobody(by) : t.item.blocked.grades(blocked.grades, by)
}

/**
 * The organizer's list's line for an activity that class activities keep
 * classes from (school-core blockedBy, as the check finds it), worked out
 * from the activities the list has: the submitted and approved class
 * activities keep, a withdrawn activity and an extra say nothing; '' when
 * there is nothing to say.
 */
export function blockedLine(item: Item, items: readonly Item[], classes: readonly { className: string, grade: number }[]): string {
  if (item.state === 'withdrawn' || isExtra(item.sessions)) return ''
  const others = items.filter((other) => (other.state === 'proposed' || other.state === 'approved') && other.fixedClasses.length > 0).map((other) => ({ id: other.id, ...offerOf(other) }))
  const found = blockedBy({ id: item.id, ...offerOf(item) }, classes, others)
  if (found === null) return ''
  const titles = found.by.map((b) => items.find((other) => other.id === b.itemId)?.title ?? '')
  const named = t.campaign.items.blockedTitles(titles)
  return found.nobody ? t.campaign.items.blockedNobody(named, titles.length) : t.campaign.items.blockedGrades(found.grades, named, titles.length)
}

/** The refusal's sentences, one per day, from the cells the gate judged: the document's "Am Mo., 21.06. hat jede Schulstufe … in der 2. und 3. EH ihr Ziel erreicht." */
export function refusalText(cells: readonly GateCell[], demand: readonly Pick<DayDemand, 'date' | 'periods'>[]): string[] {
  const dates = [...new Set(cells.map((c) => c.date))]
  return dates.map((date) => {
    const described = describeCells(cells.filter((c) => c.date === date), demand)
    const runs = [...new Map(described.flatMap((d) => (d.periods ?? []).map((run) => [`${run.from}-${run.to}`, run] as const))).values()]
    return t.item.gate.refused(formatDay(date), runs.length === 0 ? null : runs.map((run) => t.format.periodsSpoken(run.from, run.to)).join(', '))
  })
}

export { gateRefused }
export type { ServedCell }
