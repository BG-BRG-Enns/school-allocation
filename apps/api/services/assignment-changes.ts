// Changes after publication (docs/domain-and-api.md §3 rule 7, §4, §8;
// mvp-plan S5a): a student moves into an item with free places while the
// swap window is open, a class teacher places a student of their class who
// is short of minutes into a gap, an organizer changes a placement by hand
// with a reason. The rules are school-core's (allocation-change.ts) and are
// checked under the campaign's lock against the published run's current
// rows; a change supersedes rows and adds a row, tells the student, and is
// audited. Nothing here changes a run, a row or a change once written.

import { applyMove, checkMove, explainStudent, leavesForSwap, type Assignment, type ChangedSource, type Move, type MoveProblem } from '@school-allocation/school-core'
import type { AssignmentChange, ChangeKind } from '@school-allocation/api-contracts/publication'
import type { Messages } from '@school-allocation/messages'
import { actorOf, type Actor, type Caller } from '../lib/actor.ts'
import { appendAudit, lockScope } from '../lib/audit.ts'
import * as store from '../lib/dao/allocation.ts'
import { lockedCampaign } from '../lib/dao/campaigns.ts'
import { campaignStudent, campaignStudents } from '../lib/dao/choices.ts'
import { listCampaignItems } from '../lib/dao/items.ts'
import type { Database, Queryable } from '../lib/db.ts'
import { ApplicationError } from '../lib/errors.ts'
import { schoolWords } from '../lib/i18n.ts'
import { enqueueMail } from '../lib/mail/outbox.ts'
import type { StoredChange, StoredRun } from '../lib/models/allocation.ts'
import type { Campaign } from '../lib/models/campaigns.ts'
import type { CampaignStudent } from '../lib/models/choices.ts'
import type { Item } from '../lib/models/items.ts'
import type { WindowContext } from '../lib/models/window.ts'
import { isOrganizer } from '../lib/policies.ts'
import { classTeacherOf } from './class-teachers.ts'
import { readTemplate, renderTemplate } from './mail-templates.ts'
import { itemLabel, programmeWriter, swapWindowOpen, unavailableItems } from './publication.ts'
import { firstNameOf } from './window.ts'

/** The campaign locked with its published run and the rows as they stand; what every change starts from. */
interface Locked {
  campaign: Campaign
  run: StoredRun
  rows: Assignment[]
  /** Every item the campaign had, its fee the run's. */
  items: Map<string, Item>
  /** Items nobody enters now: cancelled by the run, withdrawn since. */
  unavailable: Set<string>
}

async function lock(client: Queryable, campaignId: string): Promise<Locked> {
  await lockScope(client, campaignId)
  const campaign = await lockedCampaign(client, campaignId)
  if (!campaign) throw new ApplicationError('not_found')
  if (campaign.state !== 'results') throw new ApplicationError('campaign_state')
  const run = await store.readPublishedRun(client, campaignId)
  if (!run) throw new ApplicationError('not_published')
  const rows = await store.listAssignments(client, run.id)
  const items = await listCampaignItems(client, campaignId)
  // The fee as the run froze it, as the result and the workbook show it: a fee changed since is not the student's.
  const frozenFee = new Map(run.snapshot.items.map((item) => [item.id, item.feeCents]))
  return { campaign, run, rows, items: new Map(items.map((item) => [item.id, { ...item, feeCents: frozenFee.get(item.id) ?? item.feeCents }])), unavailable: unavailableItems(run, items) }
}

/** The first problem, as the refusal's code; the item it names as the detail. */
function refuse(problems: MoveProblem[]): void {
  const [first] = problems
  if (first) throw new ApplicationError(first.code, first.itemId)
}

/** Writes the change and what it does to the rows, the row it adds with `source`; the caller checked the move under the lock. */
async function write(client: Queryable, locked: Locked, move: Move, kind: ChangeKind, source: ChangedSource, reason: string | null, forced: boolean, actor: Actor): Promise<{ id: string, seq: number }> {
  const change = await store.insertChange(client, {
    runId: locked.run.id,
    kind,
    personId: move.personId,
    fromItemId: kind === 'move' || kind === 'remove' ? move.leaves[0] ?? null : null,
    toItemId: move.toItemId,
    reason,
    forced,
    changedBy: actor.id,
  })
  const superseded = await store.supersedeAssignments(client, locked.run.id, move.personId, move.leaves, change.id)
  // Under the campaign's lock the rows checked are the rows found; anything else is a defect, not a refusal.
  if (superseded !== move.leaves.length) throw new Error(`a change superseded ${superseded} rows where ${move.leaves.length} were checked`)
  if (move.toItemId !== null) await store.insertChangedAssignment(client, locked.run.id, move.personId, move.toItemId, source, change.id)
  return change
}

/**
 * Tells the student, once per change, in the school's language as the
 * change's transaction reads it: their programme as it is now, and for a
 * change by hand who changed it (the class teacher or the organization) and
 * what changed.
 */
async function notify(client: Queryable, context: WindowContext, locked: Locked, student: CampaignStudent, move: Move, source: ChangedSource, changeId: string, by: 'classTeacher' | 'organizer' | 'teacher' | null): Promise<void> {
  if (student.address === null) return
  const words = await schoolWords(client)
  const kind = by === null ? 'swap_confirmed' : 'assignment_changed'
  const after = applyMove(locked.rows, move, source)
  const explanation = explainStudent(locked.run.snapshot, after, student.personId)
  const template = await readTemplate(client, kind, words.locale)
  const { subject, body } = renderTemplate(template, {
    first_name: firstNameOf(student.displayName),
    name: student.displayName,
    campaign: locked.campaign.name,
    link: `${context.baseUrl}/wahlen/${locked.campaign.id}/ergebnis`,
    programme: explanation ? programmeWriter(words).lines(explanation, locked.items).join('\n') || '–' : '–',
    ...(by === null ? {} : { changed_by: words.t.notices.changedBy[by], change: changeText(words.t, locked, move) }),
  })
  await enqueueMail(client, { kind, campaignId: locked.campaign.id, personId: student.personId, to: student.address, subject, body, dedupeKey: `${kind}:${locked.campaign.id}:${changeId}` })
}

/** What a change by hand did, in the student's notice: the item entered, the item left, or both. */
function changeText(t: Messages, locked: Locked, move: Move): string {
  const label = (id: string) => {
    const item = locked.items.get(id)
    return item ? itemLabel(item) : '?'
  }
  const left = move.leaves.map(label).join(', ')
  if (move.toItemId === null) return t.notices.change.left(left)
  return left === '' ? t.notices.change.entered(label(move.toItemId)) : t.notices.change.replaced(left, label(move.toItemId))
}

const auditActor = (actor: Actor) => ({ tid: actor.tid, oid: actor.oid, name: actor.name })

/**
 * The student's own move (rule 7): into an item with free places they may
 * enter, leaving what overlaps it, while the swap window is open; first come
 * first served under the campaign's lock.
 */
export async function swap(db: Database, context: WindowContext, campaign: Campaign, caller: Caller, itemId: string): Promise<void> {
  const personId = caller.person?.kind === 'student' ? caller.person.id : null
  if (personId === null) throw new ApplicationError('not_a_student')
  await db.tx(async (client) => {
    const locked = await lock(client, campaign.id)
    if (!swapWindowOpen(locked.campaign, db.now().getTime())) throw new ApplicationError('swap_closed')
    const student = await campaignStudent(client, locked.campaign, personId)
    if (!student) throw new ApplicationError('not_a_student')
    const toItemId = itemId.toLowerCase()
    const move: Move = { personId, toItemId, leaves: leavesForSwap(locked.run.snapshot, locked.rows, personId, toItemId) }
    refuse(checkMove(locked.run.snapshot, locked.rows, move, { unavailable: locked.unavailable }))
    const actor = actorOf(caller)
    const change = await write(client, locked, move, 'swap', 'swap', null, false, actor)
    await notify(client, context, locked, student, move, 'swap', change.id, null)
    await appendAudit(client, { scopeId: campaign.id, actor: auditActor(actor), action: 'assignment.swapped', metadata: { changeId: change.id, seq: change.seq, runId: locked.run.id, personId, toItemId, left: [...move.leaves] } })
  })
}

/**
 * Whether the caller places into the class as its class teacher, in the
 * campaign's school year; an organizer may without being one, anyone else
 * is refused.
 */
async function placesAsClassTeacher(db: Queryable, campaign: Campaign, caller: Caller, className: string): Promise<boolean> {
  const asClassTeacher = (await classTeacherOf(db, campaign, caller)).includes(className)
  if (!isOrganizer(caller) && !asClassTeacher) throw new ApplicationError('forbidden')
  return asClassTeacher
}

/**
 * A class teacher places a student of their class who is short of minutes
 * or of a rule into an item with free places that fits the gap; organizers
 * may too. From publication to the archive, no window.
 */
export async function placeStudent(db: Database, context: WindowContext, campaign: Campaign, caller: Caller, className: string, personId: string, itemId: string, reason: string): Promise<void> {
  // Who may not is refused before the campaign's lock, so their request holds nobody up.
  await placesAsClassTeacher(db, campaign, caller, className)
  await db.tx(async (client) => {
    const locked = await lock(client, campaign.id)
    // Again under the lock, where it counts: a class taken from them while the request waited is no longer theirs.
    const asClassTeacher = await placesAsClassTeacher(client, locked.campaign, caller, className)
    const student = await campaignStudent(client, locked.campaign, personId.toLowerCase())
    if (!student || student.className !== className) throw new ApplicationError('not_found')
    const explanation = explainStudent(locked.run.snapshot, locked.rows, student.personId)
    if (!explanation) throw new ApplicationError('not_found')
    if (!explanation.days.some((d) => d.deficit > 0) && explanation.rules.every((r) => r.met)) throw new ApplicationError('fully_placed')
    const move: Move = { personId: student.personId, toItemId: itemId.toLowerCase(), leaves: [] }
    refuse(checkMove(locked.run.snapshot, locked.rows, move, { unavailable: locked.unavailable }))
    const actor = actorOf(caller)
    const change = await write(client, locked, move, 'place', 'manual', reason, false, actor)
    await notify(client, context, locked, student, move, 'manual', change.id, asClassTeacher ? 'classTeacher' : 'organizer')
    await appendAudit(client, { scopeId: campaign.id, actor: auditActor(actor), action: 'assignment.placed', metadata: { changeId: change.id, seq: change.seq, runId: locked.run.id, personId: student.personId, toItemId: move.toItemId, className } })
  })
}

/**
 * An item withdrawn after publication takes nobody anywhere: every current
 * row in it is superseded by a `remove` change with the withdrawal's
 * reason, the student told as after any change by hand, each audited. Under
 * the campaign's lock the withdrawal holds. The rows go unchecked: there is
 * nothing to check against an item that is gone, a class activity's rows
 * included (`leaves_fixed` protects a class's place, not a cancelled trip).
 * Returns how many students were removed.
 */
export async function removeFromWithdrawn(client: Queryable, context: WindowContext, campaignId: string, itemId: string, reason: string, actor: Actor): Promise<number> {
  const locked = await lock(client, campaignId)
  const rows = locked.rows.filter((row) => row.itemId === itemId)
  if (rows.length === 0) return 0
  const students = new Map((await campaignStudents(client, locked.campaign)).map((s) => [s.personId, s]))
  for (const row of rows) {
    const move: Move = { personId: row.personId, toItemId: null, leaves: [itemId] }
    const change = await write(client, locked, move, 'remove', 'manual', reason, false, actor)
    const student = students.get(row.personId)
    if (student) await notify(client, context, locked, student, move, 'manual', change.id, 'organizer')
    await appendAudit(client, { scopeId: campaignId, actor: auditActor(actor), action: 'assignment.changed', metadata: { changeId: change.id, seq: change.seq, runId: locked.run.id, personId: row.personId, kind: 'remove', toItemId: null, fromItemId: itemId, forced: false, withdrawn: true } })
  }
  return rows.length
}

/** What a teacher's change to the published result is: the word kept with it in place of a reason. */
export type TeacherAct = 'placed' | 'removed' | 'takenOut' | 'returned'

/**
 * A teacher's change to the published result (services/placements.ts, the
 * decisions of 2026-11-06): a student placed directly into the teacher's
 * activity or taken off it again, taken out of a class activity or brought
 * back into it. Inside the caller's transaction, which decided who may.
 * The rules are a teacher's (school-core checkMove `byTeacher`): a class
 * placement may be left, the lists and the places do not bind, nothing the
 * student keeps may overlap, save a class activity of their own class when
 * they are placed beside it. No reason is asked; the change says what it
 * was. The student is told as after any change by hand, and it is audited.
 * Returns the items the student left, for the page that says whom to tell.
 */
export async function teacherChange(client: Queryable, context: WindowContext, campaignId: string, caller: Caller, move: Move, act: TeacherAct, besideClass: boolean): Promise<Item[]> {
  const locked = await lock(client, campaignId)
  const student = await campaignStudent(client, locked.campaign, move.personId)
  if (!student) throw new ApplicationError('not_found')
  refuse(checkMove(locked.run.snapshot, locked.rows, move, { unavailable: locked.unavailable, byTeacher: true, besideClass }))
  // A placement that supersedes the student's own row in the item (there by a wish, a fallback or a swap) is a placement, not a move.
  const kind: ChangeKind = move.toItemId === null ? 'remove' : move.leaves.some((itemId) => itemId !== move.toItemId) ? 'move' : 'place'
  const actor = actorOf(caller)
  const words = await schoolWords(client)
  // The row is what the run would have had from a placement before it: a fixed one, which the student cannot swap out of, a class's
  // placement when they are brought back into their class activity, a direct one otherwise (school-core freePlaces tells the two apart).
  const change = await write(client, locked, move, kind, 'fixed', words.t.notices.teacherChange[act], false, actor)
  await notify(client, context, locked, student, move, 'fixed', change.id, isOrganizer(caller) ? 'organizer' : 'teacher')
  await appendAudit(client, { scopeId: campaignId, actor: auditActor(actor), action: 'assignment.changed', metadata: { changeId: change.id, seq: change.seq, runId: locked.run.id, personId: student.personId, kind, toItemId: move.toItemId, fromItemId: move.leaves[0] ?? null, left: [...move.leaves], forced: false, act } })
  return move.leaves.map((itemId) => locked.items.get(itemId)).filter((item): item is Item => item !== undefined)
}

/** The published result as a teacher's page reads it: the rows as they stand and the items nobody enters, without a lock. */
export async function publishedRows(db: Queryable, campaignId: string): Promise<{ rows: Assignment[], unavailable: Set<string> } | undefined> {
  const run = await store.readPublishedRun(db, campaignId)
  if (!run) return undefined
  return { rows: await store.listAssignments(db, run.id), unavailable: unavailableItems(run, await listCampaignItems(db, campaignId)) }
}

export interface ManualChange {
  personId: string
  itemId?: string
  removeItemId?: string
  reason: string
  force?: boolean
}

/**
 * The organizer's change by hand: into an item, out of one, or both. The
 * same rules as everyone's; `force` overrides a full item, an item's
 * minimum and a rule falling short on the organizer's responsibility,
 * recorded with the change.
 */
export async function changeAssignment(db: Database, context: WindowContext, campaign: Campaign, caller: Caller, input: ManualChange): Promise<AssignmentChange> {
  const toItemId = input.itemId?.toLowerCase() ?? null
  const fromItemId = input.removeItemId?.toLowerCase() ?? null
  if ((toItemId === null && fromItemId === null) || toItemId === fromItemId) throw new ApplicationError('no_change')
  const kind: ChangeKind = toItemId !== null && fromItemId !== null ? 'move' : toItemId !== null ? 'place' : 'remove'
  const force = input.force ?? false
  let changeId = ''
  await db.tx(async (client) => {
    const locked = await lock(client, campaign.id)
    const student = await campaignStudent(client, locked.campaign, input.personId.toLowerCase())
    if (!student) throw new ApplicationError('not_found')
    const move: Move = { personId: student.personId, toItemId, leaves: fromItemId === null ? [] : [fromItemId] }
    refuse(checkMove(locked.run.snapshot, locked.rows, move, { unavailable: locked.unavailable, force }))
    const actor = actorOf(caller)
    const change = await write(client, locked, move, kind, 'manual', input.reason, force, actor)
    changeId = change.id
    await notify(client, context, locked, student, move, 'manual', change.id, 'organizer')
    await appendAudit(client, { scopeId: campaign.id, actor: auditActor(actor), action: 'assignment.changed', metadata: { changeId: change.id, seq: change.seq, runId: locked.run.id, personId: student.personId, kind, toItemId, fromItemId, forced: force } })
  })
  const change = (await changeLog(db, campaign)).find((c) => c.id === changeId)
  if (!change) throw new Error('the change written is not in the log')
  return change
}

function toChange(change: StoredChange, students: Map<string, CampaignStudent>): AssignmentChange {
  const student = students.get(change.personId)
  return { ...change, displayName: student?.displayName ?? '', className: student?.className ?? '' }
}

/** Every change of the published run, oldest first, with names; empty before publication. The organizer's and the auditor's. */
export async function changeLog(db: Queryable, campaign: Campaign): Promise<AssignmentChange[]> {
  const run = await store.readPublishedRun(db, campaign.id)
  if (!run) return []
  // One after another: `db` may be a snapshot's client (the published workbook), which takes one query at a time.
  const rows = await store.listChanges(db, run.id)
  const students = await campaignStudents(db, campaign)
  const named = new Map(students.map((s) => [s.personId, s]))
  return rows.map((row) => toChange(row, named))
}
