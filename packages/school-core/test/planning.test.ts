import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CAMPAIGN_STATES } from '../src/lifecycle.ts'
import { compareBySurname, mayTakePlace, surnameOf } from '../src/planning.ts'

test('an activity counts while it may still take place: approved always, a proposal until the catalogue is out, a draft while proposals are taken', () => {
  const counted = (state: Parameters<typeof mayTakePlace>[0]) => CAMPAIGN_STATES.filter((campaignState) => mayTakePlace(state, campaignState))
  assert.deepEqual(counted('approved'), CAMPAIGN_STATES)
  assert.deepEqual(counted('proposed'), ['catalogue', 'published'])
  assert.deepEqual(counted('draft'), ['catalogue'])
  assert.deepEqual(counted('withdrawn'), [])
})

test('a teacher is listed under the last word of the name, then by the whole name', () => {
  assert.equal(surnameOf('  Anna  Maria Zwexmhofer '), 'Zwexmhofer')
  assert.equal(surnameOf('Bernd'), 'Bernd')
  const teacher = (displayName: string, personId = displayName) => ({ displayName, personId })
  const list = [teacher('Zoe Auer'), teacher('Bernd Öller'), teacher('Anna Auer'), teacher('Carla Maier', 'b'), teacher('Carla Maier', 'a'), teacher('Dora Ortner')]
  assert.deepEqual([...list].sort(compareBySurname).map((t) => `${t.displayName} ${t.personId}`), [
    'Anna Auer Anna Auer',
    'Zoe Auer Zoe Auer',
    'Carla Maier a',
    'Carla Maier b',
    'Bernd Öller Bernd Öller',
    'Dora Ortner Dora Ortner',
  ])
})
