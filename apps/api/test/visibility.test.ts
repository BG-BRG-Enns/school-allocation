// Whom the roster does not list, or lists no more (docs/data-sources.md §4,
// docs/identity-and-roles.md §4): an account nobody is bound to has no
// campaign access, a person missing from the roster in force takes part in
// nothing until a batch lists them again, and a campaign whose roster is
// frozen keeps the students it was frozen with. A role reads by what it
// grants, whatever the roster says.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Campaign } from '../lib/models/campaigns.ts'
import type { BatchDetail } from '../lib/models/roster.ts'
import { DB, get, me, send, signIn, type Harness } from './helpers/harness.ts'
import { ANNA, BERND, CARLA, SARA, TIM, type Person } from './helpers/personas.ts'
import { school, type Ready } from './helpers/school.ts'

type Jar = Ready['anna']

/** In the tenant, on no class list. */
const NOBODY: Person = { oid: 'f0000000-0000-4000-8000-00000000000f', name: 'Nora Xwelkmayr', email: 'nora.xwelkmayr@schule.example.org' }

/** What `jar` sees of the campaign: the list, and the status of every page that asks for the campaign alone. */
async function sees(h: Harness, jar: Jar, id: string): Promise<{ listed: boolean, pages: number[] }> {
  const list = await get<{ campaigns: Campaign[] }>(h, jar, '/api/campaigns')
  assert.equal(list.status, 200)
  const pages = []
  for (const page of ['', '/items', '/catalogue']) pages.push((await get(h, jar, `/api/campaigns/${id}${page}`)).status)
  return { listed: list.body.campaigns.some((c) => c.id === id), pages }
}

const SEEN = { listed: true, pages: [200, 200, 200] }
const HIDDEN = { listed: false, pages: [404, 404, 404] }

/** Commits a CSV roster of the year with these people alone, Sara always among them. */
async function commitWith(s: Ready, people: readonly string[]): Promise<void> {
  const csv = ['email;given_name;family_name;class;grade;kind', `${SARA.email};Sara;Pfnäxthuber;5A;9;student`, `${ANNA.email};Anna;Zwexmhofer;;;teacher`, `${BERND.email};Bernd;Pfnöxlhofer;;;teacher`, ...people].join('\n')
  const batch = await send<BatchDetail>(s, s.anna, 'POST', '/api/admin/roster/csv', { csv, schoolYear: '2026/27' })
  const committed = await send(s, s.anna, 'POST', `/api/admin/roster/batches/${batch.body.id}/commit`)
  assert.equal(committed.status, 200, JSON.stringify(committed.body))
}

test('an account without a roster entry sees no campaign; a role reads by what it grants', DB, async (t) => {
  const s = await school(t)
  const id = s.campaign.id
  const nobody = await signIn(s, NOBODY)
  const { person, id: nobodyId } = (await me(s, nobody)).body
  assert.equal(person, null)
  assert.deepEqual(await sees(s, nobody, id), HIDDEN)
  assert.equal((await get(s, nobody, `/api/items/${s.items.tanz}`)).status, 404, 'an item is its campaign\'s')
  assert.deepEqual(await sees(s, s.sara, id), SEEN, 'a student of a class taking part')
  assert.deepEqual(await sees(s, s.bernd, id), SEEN, 'a teacher of the roster')

  // An auditor or an organizer need not be on the class lists.
  const granted = await send<{ id: string }>(s, s.anna, 'POST', '/api/admin/roles', { userId: nobodyId, role: 'read_only_auditor', reason: 'Prüfung' })
  assert.equal(granted.status, 201)
  assert.deepEqual(await sees(s, nobody, id), SEEN)
  assert.equal((await send(s, s.anna, 'POST', `/api/admin/roles/${granted.body.id}/revoke`, { reason: 'Prüfung abgeschlossen' })).status, 204)
  assert.deepEqual(await sees(s, nobody, id), HIDDEN, 'and with the role goes the access')
})

test('a person missing from the roster in force sees no campaign that follows it, and is back with the batch that lists them again', DB, async (t) => {
  const s = await school(t)
  const id = s.campaign.id
  const carla = await signIn(s, CARLA)
  assert.deepEqual(await sees(s, s.tim, id), SEEN)
  assert.deepEqual(await sees(s, carla, id), SEEN)

  await commitWith(s, [])
  assert.equal((await me(s, s.tim)).body.person?.kind, null, 'bound still, listed no more')
  assert.deepEqual(await sees(s, s.tim, id), HIDDEN, 'a student who left')
  assert.deepEqual(await sees(s, carla, id), HIDDEN, 'a teacher who left')
  assert.deepEqual(await sees(s, s.sara, id), SEEN)

  await commitWith(s, [`${TIM.email};Tim;Gnöxwieser;5A;9;student`, `${CARLA.email};Carla;Knoxbrunner;;;teacher`])
  assert.deepEqual(await sees(s, s.tim, id), SEEN)
  assert.deepEqual(await sees(s, carla, id), SEEN)
})

test('a campaign whose roster is frozen keeps a student who left since', DB, async (t) => {
  const s = await school(t)
  const id = s.campaign.id
  for (const to of ['open', 'closed']) assert.equal((await send(s, s.anna, 'POST', `/api/admin/campaigns/${id}/transition`, { to })).status, 200)
  await commitWith(s, [])
  assert.equal((await me(s, s.tim)).body.person?.kind, null)
  assert.deepEqual(await sees(s, s.tim, id), SEEN, 'on the lists the campaign goes by')
})
