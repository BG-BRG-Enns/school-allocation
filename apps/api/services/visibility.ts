// Who sees a campaign: by role and state (lib/policies.ts canSee), and who
// holds no role and is no teacher of the roster in force only when a class
// of theirs takes part, judged against the roster the campaign goes by (the
// batch frozen at its close, else the one in force) through the shared
// roster selector, never against the class the caller has today: a class
// changes with the next school year, and a student who moved up or left
// must still read last year's result. An account the roster does not know
// is a student of no campaign, so it sees none.

import type { Caller } from '../lib/actor.ts'
import { campaignStudent, memberCampaignIds } from '../lib/dao/choices.ts'
import type { Queryable } from '../lib/db.ts'
import type { Campaign } from '../lib/models/campaigns.ts'
import { canSee, isTeacher } from '../lib/policies.ts'

/** Whether the membership decides for the caller: whoever holds no role and is no teacher of the roster in force, so a student, someone the roster lists no more, and an account without a person. Every role is granted in the app (an organizer, an administrator, an auditor) and reads by what it grants, never narrowed by the roster's kind. */
function byMembership(caller: Pick<Caller, 'roles' | 'person'>): boolean {
  return caller.roles.length === 0 && !isTeacher(caller)
}

/** Whether the caller sees the campaign. */
export async function mayView(db: Queryable, caller: Caller, campaign: Pick<Campaign, 'id' | 'state' | 'rosterBatchId'>): Promise<boolean> {
  if (!canSee(caller, campaign.state)) return false
  if (!byMembership(caller)) return true
  if (caller.person === null) return false
  return (await campaignStudent(db, campaign, caller.person.id)) !== undefined
}

/** The campaigns among `campaigns` the caller sees; where the membership decides, it is read in one query. */
export async function visibleAmong<C extends Pick<Campaign, 'id' | 'state'>>(db: Queryable, caller: Pick<Caller, 'roles' | 'person'>, campaigns: readonly C[]): Promise<C[]> {
  const byState = campaigns.filter((campaign) => canSee(caller, campaign.state))
  if (!byMembership(caller) || byState.length === 0) return byState
  if (caller.person === null) return []
  const member = new Set(await memberCampaignIds(db, caller.person.id, byState.map((campaign) => campaign.id)))
  return byState.filter((campaign) => member.has(campaign.id))
}
