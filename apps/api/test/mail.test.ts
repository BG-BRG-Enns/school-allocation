// Mail: the templates an organizer edits, checked against the subset and
// their kind's placeholders, the catalogue's defaults until then and again
// after a reset; the test mail through the real outbox and an
// SMTP stand-in with authentication; the sender's states, on a clock the
// test moves: sent on the server's acceptance, retried on a transient
// reply, failed on a permanent one or after the last attempt, and
// interrupted work failed at start. The pace is mail-pacing.test.ts's.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadConfig } from '../config.ts'
import { readAudit, SCHOOL_SCOPE } from '../lib/audit.ts'
import { createDatabase } from '../lib/db.ts'
import { recoverInterruptedMails, spacingOf } from '../lib/mail/outbox.ts'
import { Sender } from '../lib/mail/sender.ts'
import { createMailTransport } from '../lib/mail/transport.ts'
import { MAIL_KINDS } from '@school-allocation/api-contracts/mail'
import { LOCALES, messagesFor } from '@school-allocation/messages'
import { checkTemplate, defaultTemplates, PLACEHOLDER_NAMES, PLACEHOLDERS, renderTemplate, sampleData } from '../services/mail-templates.ts'
import { ControlledClock } from './helpers/clock.ts'
import { ORIGIN, secretFile, SERVER_ENV } from './helpers/env.ts'
import { bodyOf, decodeHeader, headerOf, startFakeSmtp, type FakeSmtp } from './helpers/fake-smtp.ts'
import { DB, get, harness, send, signIn } from './helpers/harness.ts'
import { ANNA, BERND } from './helpers/personas.ts'

const ADMIN = { BOOTSTRAP_ADMINS: ANNA.email ?? '' }

/** The mail settings for a stand-in on `smtp`: plain, authenticated, no TLS, as a test server on a private network. */
function mailEnv(smtp: FakeSmtp): Record<string, string> {
  return {
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: String(smtp.port),
    SMTP_SECURE: 'false',
    SMTP_REQUIRE_TLS: 'false',
    SMTP_USER: 'wahl',
    SMTP_PASSWORD_FILE: secretFile('smtp-password', 'test-password\n'),
    MAIL_FROM: 'SchulWahl <wahl@schule.example.org>',
    MAIL_REPLY_TO: 'sekretariat@schule.example.org',
  }
}

test('every catalogue has a default for every kind that passes its own check, and a meaning and a sample for every placeholder', () => {
  assert.deepEqual([...new Set(Object.values(PLACEHOLDERS).flat())].sort(), [...PLACEHOLDER_NAMES].sort(), 'every placeholder is some kind\'s')
  for (const locale of LOCALES) {
    const t = messagesFor(locale)
    assert.deepEqual(Object.keys(t.mail).sort(), [...MAIL_KINDS].sort(), locale)
    for (const kind of MAIL_KINDS) {
      const { subject, body } = defaultTemplates(locale)[kind]
      assert.deepEqual(checkTemplate(kind, subject, body), [], `${locale} ${kind}`)
    }
    assert.deepEqual(Object.keys(t.mailTemplates.placeholder).sort(), [...PLACEHOLDER_NAMES].sort(), locale)
    assert.deepEqual(Object.keys(sampleData(locale)).sort(), [...PLACEHOLDER_NAMES].sort(), locale)
  }
})

test('a template is the catalogue\'s default until saved; a save is checked against the subset and its kind\'s placeholders, stored in the school\'s language and audited; a reset brings the default back; the test mail needs mail to be set up', DB, async (t) => {
  const h = await harness(t, ADMIN)
  const anna = await signIn(h, ANNA)
  type Template = { kind: string, subject: string, body: string, placeholders: string[], custom: boolean, locale: string | null, updatedAt: string | null, updatedBy: string | null }
  const list = await get<{ templates: Template[], mailEnabled: boolean }>(h, anna, '/api/admin/mail-templates')
  assert.equal(list.status, 200)
  assert.deepEqual(list.body.templates.map((tpl) => tpl.kind), [...MAIL_KINDS], 'every kind, in the order a campaign sends them')
  assert.deepEqual(list.body.templates.find((tpl) => tpl.kind === 'class_missing')?.placeholders, ['first_name', 'name', 'campaign', 'link', 'class_name', 'window', 'list'])
  const defaults = messagesFor('de').mail
  assert.deepEqual(list.body.templates.find((tpl) => tpl.kind === 'choice_reminder'), {
    kind: 'choice_reminder',
    ...defaults.choice_reminder,
    placeholders: ['first_name', 'name', 'campaign', 'link', 'deadline'],
    custom: false,
    locale: null,
    updatedAt: null,
    updatedBy: null,
  })
  assert.equal(list.body.mailEnabled, false)
  assert.equal((await get(h, await signIn(h, BERND), '/api/admin/mail-templates')).status, 403)

  const each = await send<{ error: string, problems: { code: string, message: string }[] }>(h, anna, 'PUT', '/api/admin/mail-templates/choice_reminder', { subject: 'x', body: '{{#each a}}y{{/each}}' })
  assert.equal(each.status, 422)
  assert.deepEqual(each.body.problems.map((p) => p.code), ['body_syntax'])
  const stranger = await send<{ problems: { code: string, message: string }[] }>(h, anna, 'PUT', '/api/admin/mail-templates/choice_reminder', { subject: '{{class_name}}', body: 'Hallo {{first_name}}, {{list}} {{vorname}}' })
  assert.deepEqual(stranger.body.problems, [{ code: 'unknown_placeholder', message: 'class_name' }, { code: 'unknown_placeholder', message: 'list' }, { code: 'unknown_placeholder', message: 'vorname' }], 'the German names are gone')
  assert.equal((await send(h, anna, 'PUT', '/api/admin/mail-templates/nope', { subject: 'x', body: 'y' })).status, 400)
  const empty = await send<{ problems: { code: string }[] }>(h, anna, 'PUT', '/api/admin/mail-templates/choice_reminder', { subject: '{{#if name}}{{else}}Hinweis{{/if}}', body: 'x' })
  assert.deepEqual(empty.body.problems.map((p) => p.code), ['subject_empty'], 'a subject that renders empty for a named recipient would block the notice')
  assert.equal(renderTemplate({ subject: '{{deadline}}', body: 'x' }, {}).subject, 'SchulWahl', 'and never reaches the outbox empty')
  const saved = await send<{ template: Template }>(h, anna, 'PUT', '/api/admin/mail-templates/choice_reminder', { subject: 'Erinnerung: {{campaign}}', body: 'Hallo {{first_name}},\n{{#if deadline}}bis {{deadline}}{{/if}}: {{link}}' })
  assert.equal(saved.status, 200, JSON.stringify(saved.body))
  assert.equal(saved.body.template.subject, 'Erinnerung: {{campaign}}')
  assert.deepEqual([saved.body.template.custom, saved.body.template.locale], [true, 'de'])
  assert.ok(saved.body.template.updatedAt && saved.body.template.updatedBy)
  const owner = createDatabase(h.ownerUrl, () => {})
  t.after(() => owner.close())
  const changed = (await readAudit(owner, SCHOOL_SCOPE)).at(-1)
  assert.deepEqual([changed?.action, changed?.metadata], ['mail.template-changed', { kind: 'choice_reminder', locale: 'de', subjectLength: 24, bodyLength: 71 }])

  // The school changes its language: the saved text keeps the one it was written in, a save takes the school's.
  assert.equal((await send(h, anna, 'PUT', '/api/admin/settings/language', { locale: 'en' })).status, 200)
  const afterChange = await get<{ templates: Template[] }>(h, anna, '/api/admin/mail-templates')
  assert.equal(afterChange.body.templates.find((tpl) => tpl.kind === 'choice_reminder')?.locale, 'de')
  assert.equal(afterChange.body.templates.find((tpl) => tpl.kind === 'choice_invitation')?.locale, null, 'a default is in the school\'s language')
  const resaved = await send<{ template: Template }>(h, anna, 'PUT', '/api/admin/mail-templates/choice_reminder', { subject: 'Reminder: {{campaign}}', body: 'Hello {{first_name}}: {{link}}' })
  assert.equal(resaved.body.template.locale, 'en')
  assert.equal((await owner.query('select 1 from mail_template')).rowCount, 1, 'one row per kind')

  // The reset: the row goes, the default is back, audited once; a kind without a text of its own stays as it is, unrecorded.
  assert.equal((await send(h, await signIn(h, BERND), 'DELETE', '/api/admin/mail-templates/choice_reminder')).status, 403)
  const reset = await send<{ template: Template }>(h, anna, 'DELETE', '/api/admin/mail-templates/choice_reminder')
  assert.equal(reset.status, 200, JSON.stringify(reset.body))
  assert.deepEqual(reset.body.template, { kind: 'choice_reminder', ...messagesFor('en').mail.choice_reminder, placeholders: PLACEHOLDERS.choice_reminder, custom: false, locale: null, updatedAt: null, updatedBy: null })
  assert.equal((await owner.query('select 1 from mail_template')).rowCount, 0)
  const events = await readAudit(owner, SCHOOL_SCOPE)
  assert.deepEqual([events.at(-1)?.action, events.at(-1)?.metadata], ['mail.template-reset', { kind: 'choice_reminder', locale: 'en' }])
  assert.equal((await send(h, anna, 'DELETE', '/api/admin/mail-templates/choice_reminder')).status, 200)
  assert.equal((await readAudit(owner, SCHOOL_SCOPE)).length, events.length)
  assert.equal((await send(h, anna, 'DELETE', '/api/admin/mail-templates/nope')).status, 400)

  assert.deepEqual(renderTemplate(saved.body.template, { first_name: 'Sara', campaign: 'Projektwoche', deadline: 'Mo., 08.03.', link: 'https://x' }), { subject: 'Erinnerung: Projektwoche', body: 'Hallo Sara,\nbis Mo., 08.03.: https://x' })
  assert.deepEqual(renderTemplate({ subject: 'a <b>', body: '{{name}}' }, { name: 'A & B' }), { subject: 'a <b>', body: 'A & B' }, 'plain text: nothing is escaped')
  assert.equal(renderTemplate({ subject: 'x', body: '{{name}}'.repeat(2000) }, { name: 'y'.repeat(100) }).body.length, 100_000, 'a body that renders past the outbox\'s bound is cut while rendering, never refused: a template must not block a transition')
  assert.deepEqual(checkTemplate('missed_deadline', '{{first_name', 'x'), [{ code: 'subject_syntax', message: 'Unclosed mustache at line 1, column 1' }])

  const off = await send<{ error: string }>(h, anna, 'POST', '/api/admin/mail-templates/choice_reminder/test')
  assert.equal(off.status, 409)
  assert.equal(off.body.error, 'mail_off')
})

test('the test mail goes through the outbox to an authenticated SMTP server; transient replies are retried, permanent ones fail; interrupted work is failed at start', DB, async (t) => {
  const replies: string[] = []
  const smtp = await startFakeSmtp({ dataReply: () => replies.shift() ?? '250 OK queued' })
  t.after(() => smtp.close())
  const env = { ...ADMIN, ...mailEnv(smtp) }
  const clock = new ControlledClock(new Date('2034-03-06T07:00:00.000Z'))
  const h = await harness(t, env, undefined, clock)
  const config = loadConfig({ ...SERVER_ENV, PUBLIC_URL: ORIGIN, ...env })
  assert.ok(config.mail)
  const spacing = spacingOf(config.mail.perHour)
  const sender = new Sender({ db: h.db, transport: createMailTransport(config.mail), config: config.mail, log: h.app.log, retryDelayMs: 60_000, maxAttempts: 2 })
  t.after(() => sender.stop())
  const anna = await signIn(h, ANNA)
  const idle = { mailEnabled: true, paused: false, perHour: 200, waiting: { personal: 0, staff: 0, students: 0 }, sending: 0, expectedEndAt: null }
  assert.deepEqual((await get(h, anna, '/api/admin/mail/status')).body, idle)

  const queued = await send<{ queued: boolean }>(h, anna, 'POST', '/api/admin/mail-templates/choice_invitation/test')
  assert.equal(queued.status, 202, JSON.stringify(queued.body))
  assert.equal(await sender.runOnce(), 1)
  assert.equal(smtp.received.length, 1)
  const mail = smtp.received[0]!
  assert.deepEqual(smtp.logins, ['wahl'])
  assert.equal(mail.from, 'wahl@schule.example.org')
  assert.deepEqual(mail.to, [ANNA.email])
  assert.equal(headerOf(mail.data, 'From'), 'SchulWahl <wahl@schule.example.org>')
  assert.equal(headerOf(mail.data, 'Reply-To'), 'sekretariat@schule.example.org')
  assert.equal(decodeHeader(headerOf(mail.data, 'Subject') ?? ''), '[TEST] Projektwoche 2027: Wünsche bis Mo., 08.03.2027, 20:00 abgeben')
  assert.match(headerOf(mail.data, 'Message-ID') ?? '', /^<[0-9a-f-]+@schule\.example\.org>$/)
  assert.match(bodyOf(mail.data), /Hallo Maria,/)
  const owner = createDatabase(h.ownerUrl, () => {})
  t.after(() => owner.close())
  const rows = async () => (await owner.query<{ kind: string, state: string, attempts: number, detail: string | null }>('select kind, state, attempts, detail from outbox_mail order by created_at')).rows
  assert.deepEqual((await rows()).map((r) => [r.state, r.attempts]), [['sent', 1]])
  assert.match((await rows())[0]?.detail ?? '', /250 OK queued/)
  assert.deepEqual((await readAudit(owner, SCHOOL_SCOPE)).at(-1)?.action, 'mail.test-sent')

  // A transient reply: retried after the pause; after the last attempt, failed.
  replies.push('451 4.7.0 busy', '451 4.7.0 busy again')
  await send(h, anna, 'POST', '/api/admin/mail-templates/choice_reminder/test')
  clock.advance(spacing)
  assert.equal(await sender.runOnce(), 0)
  assert.deepEqual((await rows()).at(-1)?.state, 'queued', 'back in the queue for the retry')
  const attempts = smtp.received.length
  clock.advance(30_000)
  assert.equal(await sender.runOnce(), 0)
  assert.equal(smtp.received.length, attempts, 'not before the retry\'s pause')
  clock.advance(30_000)
  assert.equal(await sender.runOnce(), 0)
  const failed = (await rows()).at(-1)
  assert.deepEqual([failed?.state, failed?.attempts], ['failed', 2])
  assert.match(failed?.detail ?? '', /451 4\.7\.0 busy again/)

  // A permanent reply fails at once.
  replies.push('550 5.1.1 no such user')
  await send(h, anna, 'POST', '/api/admin/mail-templates/missed_deadline/test')
  clock.advance(spacing)
  await sender.runOnce()
  assert.deepEqual((await rows()).at(-1)?.state, 'failed')
  assert.equal((await rows()).at(-1)?.attempts, 1)

  // Left in sending by a process that died: failed at the next start, with the detail saying so.
  await send(h, anna, 'POST', '/api/admin/mail-templates/grace_reminder/test')
  await owner.query('update outbox_mail set state = \'sending\', attempts = 1 where state = \'queued\'')
  assert.equal(await recoverInterruptedMails(h.db), 1)
  assert.deepEqual((await rows()).at(-1), { kind: 'grace_reminder', state: 'failed', attempts: 1, detail: 'interrupted' })
  assert.deepEqual((await get(h, anna, '/api/admin/mail/status')).body, idle)
})
