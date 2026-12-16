// Der Katalog: die Organisation legt eine Anmeldung an, sammelt Aktivitäten
// und legt die Kategorie Sport an, eine Lehrkraft trägt ihre Verfügbarkeit
// ein und reicht eine Aktivität der Kategorie ein, die Organisation sieht die
// Lehrkräfte je Tag, genehmigt und veröffentlicht, und Schüler*innen lesen
// den nummerierten Katalog mit den Kategorien. Baut
// auf den Klassenlisten aus 02-stammdaten auf (Anna organisiert als
// Administratorin, Bernd ist Lehrkraft, Sara Pfnäxthuber der 5A). Die
// Projektwoche ist die der ganzen Schule (e2e/support/scenario.ts): sobald
// sie Aktivitäten sammelt, tragen die anderen Lehrkräfte bis Mitte Februar
// ihre Verfügbarkeit und ihre Aktivitäten ein, und die Organisation
// genehmigt sie.

import { expect, test } from '../support/test.ts'
import { ANNA, BERND, CARLA, SARA, TIM } from '../support/personas.ts'
import { picture, section, shot } from '../support/screenshot.ts'
import { openAs, signOut } from '../support/sign-in.ts'
import { refused } from '../support/console.ts'
import { anyText, day, fee, literally, t } from '../support/messages.ts'
import { sample } from '../support/sample.ts'
import { CLIMBING, climbingNumber, LEFT_OUT, loadStage, PARTICIPATING_CLASSES, SCHOOL } from '../support/scenario.ts'

test.describe.configure({ mode: 'serial' })

const climbing = new RegExp(literally(sample.climbing))

test('die Organisation legt die Anmeldung an und öffnet sie für Aktivitäten', async ({ page }) => {
  await openAs(page, ANNA, '/wahlen')
  await expect(page.getByRole('heading', { name: t.common.page.campaigns })).toBeVisible()
  await page.getByLabel(t.campaign.settings.name, { exact: true }).fill(sample.projectWeek)
  await page.getByLabel(t.common.field.schoolYear).fill('2033/34')
  await page.getByLabel(t.campaign.settings.projectDay(1), { exact: true }).fill('2034-07-03')
  // The weekday beside the date shows a slip of the month; the next day is proposed and the third follows it. Exact: the frame selects beside a day name it too.
  await expect(page.getByText(day('2034-07-03'))).toBeVisible()
  await page.getByRole('button', { name: t.common.addDay }).click()
  await expect(page.getByLabel(t.campaign.settings.projectDay(2), { exact: true })).toHaveValue('2034-07-04')
  await page.getByRole('button', { name: t.common.addDay }).click()
  await expect(page.getByLabel(t.campaign.settings.projectDay(3), { exact: true })).toHaveValue('2034-07-05')
  // The minimum length of an activity per day: none on the sports day of short courses, 180 minutes on Tuesday, 100 on Wednesday.
  await page.getByLabel(t.campaign.settings.activityMinimum(2)).fill(String(SCHOOL.campaign.activityMinimums['2034-07-04']))
  await page.getByLabel(t.campaign.settings.activityMinimum(3)).fill(String(SCHOOL.campaign.activityMinimums['2034-07-05']))
  // Every class of the class lists is preselected; one is taken out, and the registration says so afterwards.
  const classes = page.getByRole('group', { name: t.campaigns.classes.legend })
  await expect(classes.getByRole('checkbox', { name: LEFT_OUT, exact: true })).toBeChecked()
  await classes.getByRole('checkbox', { name: LEFT_OUT, exact: true }).uncheck()
  await shot(page, '13-wahl-anlegen')
  await picture(page, 'anmeldung-anlegen', section(page, t.campaigns.new))
  await page.getByRole('button', { name: t.campaigns.create }).click()
  await expect(page.getByRole('heading', { name: sample.projectWeek })).toBeVisible()
  await expect(page.getByText(t.labels.campaignState.draft)).toBeVisible()
  const grades = PARTICIPATING_CLASSES.map((c) => c.grade)
  await expect(page.getByText(t.campaigns.classes.summary(PARTICIPATING_CLASSES.length, [Math.min(...grades), Math.max(...grades)]))).toBeVisible()
  await expect(page.getByText(t.campaigns.classes.notTakingPart(LEFT_OUT))).toBeVisible()
  await shot(page, '14-wahl-in-vorbereitung')
  await picture(page, 'anmeldung-in-vorbereitung', [page.getByRole('heading', { name: sample.projectWeek }), section(page, t.campaign.organization.heading)])
  // Every step is asked once more, with what it does; the deletion is offered beside it while the registration is in preparation.
  await expect(page.getByRole('button', { name: t.campaign.organization.delete })).toBeVisible()
  await page.getByRole('button', { name: t.campaign.organization.collect }).click()
  const confirm = page.getByRole('form', { name: t.campaign.transitions.confirm })
  await expect(confirm).toContainText(t.campaign.transitions.consequences.catalogue[0] ?? '')
  await picture(page, 'schritt-bestaetigen', confirm)
  await confirm.getByRole('button', { name: t.campaign.transitions.submit(t.campaign.organization.collect) }).click()
  await expect(page.getByText(t.labels.campaignState.catalogue)).toBeVisible()

  // The school's categories, for the rule the registration gets with its window (04-einstellungen); a name once, in any case.
  await page.getByRole('link', { name: t.common.page.categories }).click()
  await expect(page.getByRole('heading', { name: t.common.page.categories })).toBeVisible()
  await expect(page.getByText(t.categories.none)).toBeVisible()
  await page.getByLabel(t.categories.newName).fill(sample.sport)
  await page.getByRole('button', { name: t.categories.add }).click()
  await expect(page.getByRole('status')).toHaveText(t.categories.added)
  await expect(page.getByRole('row', { name: new RegExp(literally(sample.sport)) })).toContainText(t.categories.usage(0, 0))
  await page.getByLabel(t.categories.newName).fill(sample.sport.toUpperCase())
  await refused(page, 409, () => page.getByRole('button', { name: t.categories.add }).click())
  await expect(page.getByRole('alert')).toHaveText(t.errors.category_exists)
  await signOut(page)
  // The school's other categories, its teachers' availability and activities, until mid-February.
  await loadStage(page, 'catalogue')
})

test('eine Lehrkraft trägt ein, an welchen Projekttagen sie da ist', async ({ page }) => {
  await openAs(page, BERND, '/wahlen')
  await page.getByRole('link', { name: sample.projectWeek }).click()
  await page.getByRole('link', { name: t.availability.link }).click()
  await expect(page.getByRole('heading', { name: t.common.page.availability })).toBeVisible()
  await expect(page.getByLabel(t.availability.statusOn(day('2034-07-03')))).toHaveValue('available')
  await page.getByLabel(t.availability.statusOn(day('2034-07-04'))).selectOption('unavailable')
  await expect(page.getByText(t.availability.saved)).toBeVisible()
  await page.reload()
  await expect(page.getByLabel(t.availability.statusOn(day('2034-07-04')))).toHaveValue('unavailable')
  await picture(page, 'verfuegbarkeit', page.locator('main'))
  await signOut(page)
})

test('eine Lehrkraft reicht eine Aktivität ein, eine Klassenaktivität nähme ganze Klassen mit; die Organisation genehmigt und veröffentlicht', async ({ page }) => {
  await openAs(page, BERND, '/wahlen')
  await page.getByRole('link', { name: sample.projectWeek }).click()
  await page.getByRole('link', { name: t.common.page.newItem }).click()
  await expect(page.getByRole('heading', { name: t.common.page.newItem })).toBeVisible()
  await page.getByLabel(t.item.title).fill(sample.climbing)
  await page.getByLabel(t.item.description).fill(sample.climbingDescription)
  // One period on Wednesday would fall short of the day's minimum length: the form says so under the sessions, before any save, with the minutes to add inside the day's window (no frame on Wednesday: the grid's first period to its last).
  const wednesdayMinimum = SCHOOL.campaign.activityMinimums['2034-07-05'] ?? 0
  const wednesdayShort = t.item.length.short(day('2034-07-05'), wednesdayMinimum - 50, wednesdayMinimum, '07:35', '16:50')
  await page.getByLabel(t.common.field.day, { exact: true }).selectOption('2034-07-05')
  await page.getByLabel(t.item.sessions.count, { exact: true }).fill('1')
  await expect(page.getByText(wednesdayShort)).toBeVisible()
  await picture(page, 'mindestlaenge', page.getByText(wednesdayShort))
  // In the school's periods: Monday from the 2nd period, four periods long (08:30 – 12:15). Monday asks for no minimum.
  await page.getByLabel(t.common.field.day, { exact: true }).selectOption('2034-07-03')
  await page.getByLabel(t.item.sessions.fromPeriod).selectOption('2')
  await page.getByLabel(t.item.sessions.count, { exact: true }).fill('4')
  await expect(page.getByText('08:30 – 12:15')).toBeVisible()
  await expect(page.getByText(wednesdayShort)).toHaveCount(0)
  await page.getByLabel(t.item.participation.maxParticipants, { exact: true }).fill(String(CLIMBING.places))
  await page.getByLabel(t.item.participation.minParticipants, { exact: true }).fill('6')
  // For the upper school, whose Monday morning it fits.
  const grades = page.getByRole('group', { name: t.item.participation.eligibleGrades })
  for (const grade of CLIMBING.grades) await grades.getByLabel(`${grade}.`, { exact: true }).check()
  // Not for the 11th grade: its classes are on their trip on Monday, so the form says they cannot choose it, with the trip and the time the two share.
  const trip = SCHOOL.items.find((item) => item.key === 'mon-tue-7th-trip')?.title ?? ''
  const keptAway = t.item.blocked.grades([11], t.item.blocked.by(trip, day('2034-07-03'), '08:30', '12:15'))
  await grades.getByLabel('11.', { exact: true }).check()
  await expect(page.getByText(keptAway)).toBeVisible()
  await grades.getByLabel('11.', { exact: true }).uncheck()
  await expect(page.getByText(keptAway)).toHaveCount(0)
  await page.getByLabel(t.item.fee.amount).fill(sample.climbingFee)
  await page.getByLabel(t.item.fee.note).fill(sample.climbingFeeNote)
  await page.getByRole('group', { name: t.item.categories.intro }).getByLabel(sample.sport).check()
  // One companion wanted beside the lead: sought, until someone signs up on the list.
  await page.getByLabel(t.item.teachers.wanted).fill('1')
  await expect(page.getByText(t.item.participants.lead(BERND.name))).toBeVisible()
  await expect(page.getByText(t.item.teachers.sought(1))).toBeVisible()
  await shot(page, '15-neue-aktivitaet')
  await picture(page, 'aktivitaet-beschreibung', [page.getByRole('heading', { name: t.common.page.newItem }), page.getByLabel(t.item.teachers.search)])
  await picture(page, 'aktivitaet-termine', [page.getByRole('heading', { name: t.common.field.sessions, exact: true }), page.getByRole('button', { name: t.item.sessions.add })])
  await picture(page, 'aktivitaet-teilnahme', [page.getByRole('heading', { name: t.item.participation.heading }), page.getByRole('button', { name: t.item.saveAndPropose })])
  // Below the sessions the form says where the places go: the school's activities reached the upper school's Monday target already.
  await expect(page.getByText(t.item.gate.bringsNothing)).toBeVisible()
  await page.getByRole('button', { name: t.item.saveAndPropose }).click()
  await expect(page.getByRole('heading', { name: sample.projectWeek })).toBeVisible()
  const row = page.getByRole('row', { name: climbing })
  // Back on the list the saved activity is marked, under the day it starts on.
  await expect(row).toHaveAttribute('aria-current', 'true')
  await expect(page.getByRole('rowheader', { name: new RegExp(`^${literally(day('2034-07-03'))} · `) })).toBeVisible()
  await expect(row).toContainText(t.labels.itemState.proposed)
  await expect(row).toContainText(t.item.participants.lead(BERND.name))
  await expect(row).toContainText(fee(1500))
  await shot(page, '16-wahl-eingereicht')
  await signOut(page)

  // The organization locks new offers: from now on an activity that goes only where the target is reached is refused to a teacher.
  // And it lets the teachers see what others have submitted, so that nobody offers the same thing a second time.
  await openAs(page, ANNA, '/wahlen')
  await page.getByRole('link', { name: sample.projectWeek }).click()
  await page.getByRole('button', { name: t.campaign.organization.editSettings }).click()
  const settings = page.getByRole('form', { name: t.campaign.settings.label })
  await settings.getByLabel(t.campaign.settings.lockNewOffers).check()
  await expect(settings.getByLabel(t.campaign.settings.teachersSeeProposed)).not.toBeChecked()
  await settings.getByLabel(t.campaign.settings.teachersSeeProposed).check()
  await settings.getByRole('button', { name: t.common.save }).click()
  await expect(page.getByRole('status')).toHaveText(t.common.saved)
  // How the teachers see it: Anna, a teacher herself, lays her role down for this tab. The bar says so, the organization's
  // part of the page is gone, and the list is a teacher's: Bernd's submitted climbing, since the box is ticked.
  await page.getByRole('button', { name: t.viewAs.enter }).click()
  const bar = page.getByText(t.viewAs.bar)
  await expect(bar).toBeVisible()
  await expect(page.getByRole('button', { name: t.viewAs.enter })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: sample.projectWeek })).toBeVisible()
  await expect(page.getByRole('button', { name: t.campaign.organization.editSettings })).toHaveCount(0)
  await expect(page.getByRole('link', { name: t.common.page.admin })).toHaveCount(0)
  await expect(page.getByRole('row', { name: climbing })).toContainText(t.labels.itemState.proposed)
  await expect(page.getByRole('row', { name: climbing }).getByRole('link', { name: t.common.edit })).toHaveCount(0)
  await picture(page, 'ansicht-als-lehrkraft', [page.getByRole('link', { name: t.common.appName, exact: true }), bar, page.getByRole('heading', { name: sample.projectWeek })])
  // A reload of the tab keeps the view; the way back brings the role and the organization's part again.
  await page.reload()
  await expect(bar).toBeVisible()
  await expect(page.getByRole('button', { name: t.campaign.organization.editSettings })).toHaveCount(0)
  await page.getByRole('button', { name: t.viewAs.leave }).click()
  await expect(bar).toHaveCount(0)
  await expect(page.getByRole('button', { name: t.campaign.organization.editSettings })).toBeVisible()
  await expect(page.getByRole('link', { name: t.common.page.admin })).toBeVisible()
  await signOut(page)

  // Carla, a teacher and nothing more (Bernd organizes too, and the gate lets an organizer through).
  await openAs(page, CARLA, '/wahlen')
  await page.getByRole('link', { name: sample.projectWeek }).click()
  // Bernd's climbing, submitted and not yet approved, stands in her list: to see, with nothing for her to do to it.
  await expect(page.getByRole('row', { name: climbing })).toContainText(t.labels.itemState.proposed)
  await expect(page.getByRole('row', { name: climbing }).getByRole('link', { name: t.common.edit })).toHaveCount(0)
  await page.getByRole('link', { name: t.common.page.newItem }).click()
  await page.getByLabel(t.item.title).fill(sample.yoga)
  await page.getByLabel(t.common.field.day, { exact: true }).selectOption('2034-07-03')
  await page.getByLabel(t.item.sessions.count, { exact: true }).fill('1')
  for (const grade of CLIMBING.grades) await page.getByRole('group', { name: t.item.participation.eligibleGrades }).getByLabel(`${grade}.`, { exact: true }).check()
  // The form says so before the submission, and the submission is refused with the day; the activity stays a draft.
  await expect(page.getByText(anyText((d) => t.item.gate.refused(d, null)))).toBeVisible()
  await expect(page.getByText(t.item.gate.advice)).toBeVisible()
  await picture(page, 'sperre', [page.getByText(t.item.gate.bringsNothing), page.getByText(t.item.gate.advice)])
  await refused(page, 409, () => page.getByRole('button', { name: t.item.saveAndPropose }).click())
  await expect(page.getByRole('alert')).toContainText(t.item.gate.refused(day('2034-07-03'), null))
  await page.getByRole('link', { name: `← ${t.common.backToCampaign}` }).click()
  const yoga = page.getByRole('row', { name: new RegExp(literally(sample.yoga)) })
  await expect(yoga).toContainText(t.labels.itemState.draft)
  await yoga.getByRole('button', { name: t.campaign.items.delete }).click()
  await expect(page.getByRole('row', { name: new RegExp(literally(sample.yoga)) })).toHaveCount(0)
  // An activity of its teachers alone, in the same period: no places and no class. The form says so, the lock does not refuse it, and the list marks it.
  await page.getByRole('link', { name: t.common.page.newItem }).click()
  await page.getByLabel(t.item.title).fill(sample.supervision)
  await page.getByLabel(t.common.field.day, { exact: true }).selectOption('2034-07-03')
  await page.getByLabel(t.item.sessions.count, { exact: true }).fill('1')
  await page.getByLabel(t.item.participation.maxParticipants, { exact: true }).fill('0')
  await expect(page.getByText(t.item.participation.staffOnly)).toBeVisible()
  // Bernd comes along: added by hand he accompanies, Carla leads, and the form says who does.
  await page.getByLabel(t.item.teachers.search).fill('Bernd')
  await page.getByRole('button', { name: t.item.teachers.add(BERND.name) }).click()
  await expect(page.getByText(t.item.participants.lead(CARLA.name))).toBeVisible()
  await expect(page.getByText(t.item.participants.companions(BERND.name))).toBeVisible()
  await expect(page.getByLabel(t.item.teachers.lead, { exact: true })).toHaveValue(/.+/)
  // The lead taken off: the one teacher left leads. Back on, Carla accompanies until the form names her the lead again.
  await page.getByRole('button', { name: t.item.teachers.remove(CARLA.name) }).click()
  await expect(page.getByText(t.item.participants.lead(BERND.name))).toBeVisible()
  await page.getByLabel(t.item.teachers.search).fill('Carla')
  await page.getByRole('button', { name: t.item.teachers.add(CARLA.name) }).click()
  await expect(page.getByText(t.item.participants.companions(CARLA.name))).toBeVisible()
  await page.getByLabel(t.item.teachers.lead, { exact: true }).selectOption({ label: CARLA.name })
  await expect(page.getByText(t.item.participants.lead(CARLA.name))).toBeVisible()
  await picture(page, 'leitung', [page.getByRole('heading', { name: t.common.field.teachers, exact: true }), page.getByLabel(t.item.teachers.wanted)])
  await expect(page.getByLabel(t.item.participation.minParticipants, { exact: true })).toHaveCount(0)
  await picture(page, 'nur-lehrkraefte', [page.getByRole('heading', { name: t.item.participation.heading }), page.getByText(t.item.participation.staffOnly)])
  await page.getByRole('button', { name: t.item.saveAndPropose }).click()
  await expect(page.getByRole('heading', { name: sample.projectWeek })).toBeVisible()
  const supervision = page.getByRole('row', { name: new RegExp(literally(sample.supervision)) })
  await expect(supervision).toContainText(t.labels.itemState.proposed)
  await expect(supervision).toContainText(t.campaign.items.staffOnly)
  // Only her own: the filter leaves the supervision, and with it the header of its day.
  await page.getByLabel(t.filters.onlyMine).check()
  await expect(page.getByRole('row', { name: climbing })).toHaveCount(0)
  await picture(page, 'aktivitaeten-nach-tag', [page.getByRole('group', { name: t.filters.label }), supervision])
  await page.getByLabel(t.filters.onlyMine).uncheck()
  // Submitted, the lead changes the companions alone, and may hand the lead to one of them: Bernd leads then, and Carla accompanies.
  await supervision.getByRole('link', { name: t.common.edit }).click()
  await page.getByLabel(t.item.teachers.handOver).selectOption({ label: BERND.name })
  await picture(page, 'leitung-uebergeben', [page.getByText(t.item.teachers.handOver, { exact: true }), page.getByRole('button', { name: t.item.teachers.handOverSubmit })])
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('button', { name: t.item.teachers.handOverSubmit }).click()
  await expect(page.getByRole('heading', { name: sample.projectWeek })).toBeVisible()
  await expect(supervision).toContainText(t.item.participants.lead(BERND.name))
  await expect(supervision).toContainText(t.item.participants.companions(CARLA.name))
  // Every teacher of an activity places students into it directly: Carla, who accompanies it now, enters Sara. Nothing is asked;
  // the box says what it means for Sara's class activities of that time, and she takes a place of the activity.
  await supervision.getByRole('link', { name: t.common.edit }).click()
  await expect(page.getByText(t.placements.readOnly)).toBeVisible()
  await page.getByLabel(t.placements.search).fill('Pfnäxthuber')
  await page.getByRole('button', { name: t.placements.place(SARA.name, '5A') }).click()
  await expect(page.getByLabel(t.placements.leavesClassOf(SARA.name))).toBeChecked()
  await picture(page, 'direkt-eingeteilt', [page.getByRole('heading', { name: t.placements.heading }), page.getByLabel(t.placements.search)])
  await page.getByRole('link', { name: `← ${t.common.backToCampaign}` }).click()
  await expect(supervision).toContainText(t.campaign.items.directlyPlaced(1))
  // Taken back and deleted, so the journeys after this one go by a catalogue without it.
  await supervision.getByRole('button', { name: t.campaign.items.unpropose }).click()
  await supervision.getByRole('button', { name: t.campaign.items.delete }).click()
  await expect(page.getByRole('row', { name: new RegExp(literally(sample.supervision)) })).toHaveCount(0)
  await signOut(page)

  // A class activity takes whole classes: its places become the extra ones other students may rank, and it has no minimum, since it always takes place.
  await openAs(page, BERND, '/wahlen')
  await page.getByRole('link', { name: sample.projectWeek }).click()
  await page.getByRole('link', { name: t.common.page.newItem }).click()
  await page.getByLabel(t.item.title).fill(sample.vienna)
  await page.getByRole('group', { name: t.item.participation.fixedClasses }).getByLabel('5A').check()
  await expect(page.getByLabel(t.item.participation.extraPlaces)).toBeVisible()
  await expect(page.getByLabel(t.item.participation.minParticipants, { exact: true })).toHaveCount(0)
  // On a day Bernd is not there, the form says so and still lets him save.
  await page.getByLabel(t.common.field.day, { exact: true }).selectOption('2034-07-04')
  await expect(page.getByText(t.item.teachers.unavailableOn(BERND.name, day('2034-07-04')))).toBeVisible()
  // A class activity is held to the day's minimum length like any other: two periods (08:30 – 10:15) fall short of Tuesday's 180 minutes, four reach them and the line goes.
  const tuesdayMinimum = SCHOOL.campaign.activityMinimums['2034-07-04'] ?? 0
  const tuesdayShort = t.item.length.short(day('2034-07-04'), tuesdayMinimum - 105, tuesdayMinimum, '07:35', '16:50')
  await expect(page.getByText(tuesdayShort)).toBeVisible()
  await page.getByLabel(t.item.sessions.count, { exact: true }).fill('4')
  await expect(page.getByText(tuesdayShort)).toHaveCount(0)
  await picture(page, 'klassenaktivitaet', [page.getByRole('heading', { name: t.item.participation.heading }), page.getByRole('group', { name: t.item.participation.eligibleClasses })])
  // A class activity has its list of who does not take part, before it is even saved: Tim stays at home, no reason asked. The
  // list goes with the first save; opened again, it is the activity's, and Tim comes along after all.
  await page.getByLabel(t.placements.absentSearch).fill('Gnöxwieser')
  await page.getByRole('button', { name: t.placements.takeOut(TIM.name, '5A') }).click()
  await expect(page.getByRole('button', { name: t.placements.bringBack(TIM.name) })).toBeVisible()
  await page.getByRole('button', { name: t.common.save, exact: true }).click()
  await expect(page.getByRole('heading', { name: sample.projectWeek })).toBeVisible()
  await page.getByRole('row', { name: new RegExp(literally(sample.vienna)) }).getByRole('link', { name: t.common.edit }).click()
  await expect(page.getByRole('button', { name: t.placements.bringBack(TIM.name) })).toBeVisible()
  await picture(page, 'nimmt-nicht-teil', [page.getByRole('heading', { name: t.placements.absentHeading }), page.getByLabel(t.placements.absentSearch)])
  await page.getByRole('button', { name: t.placements.bringBack(TIM.name) }).click()
  await expect(page.getByText(t.placements.absentNone)).toBeVisible()
  // A change not saved is not lost unnoticed: the way back asks first. Declined, the form stays as typed; accepted, the change is gone.
  await page.getByLabel(t.item.title).fill(`${sample.vienna} 2`)
  page.once('dialog', (dialog) => void dialog.dismiss())
  await page.getByRole('link', { name: `← ${t.common.backToCampaign}` }).click()
  await expect(page.getByLabel(t.item.title)).toHaveValue(`${sample.vienna} 2`)
  page.once('dialog', (dialog) => void dialog.accept())
  await page.getByRole('link', { name: `← ${t.common.backToCampaign}` }).click()
  await expect(page.getByRole('heading', { name: sample.projectWeek })).toBeVisible()
  await page.getByRole('row', { name: new RegExp(literally(sample.vienna)) }).getByRole('link', { name: t.common.edit }).click()
  await expect(page.getByLabel(t.item.title)).toHaveValue(sample.vienna)
  // With 1A instead, on Tuesday morning: 1A is at the zoo then (the school's trip), so the form says so, and the submission is refused with it.
  const zoo = SCHOOL.items.find((item) => item.key === 'tue-1a-zoo')
  const zooLead = SCHOOL.teachers.find((teacher) => teacher.oid === zoo?.teachers[0])
  if (!zoo || !zooLead) throw new Error('the scenario takes 1A to the zoo on Tuesday')
  await page.getByRole('group', { name: t.item.participation.fixedClasses }).getByLabel('5A').uncheck()
  await page.getByRole('group', { name: t.item.participation.fixedClasses }).getByLabel('1A').check()
  const conflict = t.item.conflict('1A', day('2034-07-04'), '08:30', '12:15', zoo.title, zooLead.name)
  await expect(page.getByText(conflict)).toBeVisible()
  await refused(page, 409, () => page.getByRole('button', { name: t.item.saveAndPropose }).click())
  await expect(page.getByRole('alert')).toContainText(conflict)
  // Saved as a draft by the refused submission; deleted, so the journeys after this one go by a catalogue without it.
  await page.getByRole('link', { name: `← ${t.common.backToCampaign}` }).click()
  await expect(page.getByRole('row', { name: climbing })).toBeVisible()
  const vienna = page.getByRole('row', { name: new RegExp(literally(sample.vienna)) })
  await expect(vienna).toContainText(t.labels.itemState.draft)
  await vienna.getByRole('button', { name: t.campaign.items.delete }).click()
  await expect(page.getByRole('row', { name: new RegExp(literally(sample.vienna)) })).toHaveCount(0)
  await signOut(page)

  await openAs(page, ANNA, '/wahlen')
  await page.getByRole('link', { name: sample.projectWeek }).click()
  // The box off again: the journeys after this one go by a registration that keeps submitted activities to their people.
  await page.getByRole('button', { name: t.campaign.organization.editSettings }).click()
  const settingsAgain = page.getByRole('form', { name: t.campaign.settings.label })
  await expect(settingsAgain.getByLabel(t.campaign.settings.teachersSeeProposed)).toBeChecked()
  await settingsAgain.getByLabel(t.campaign.settings.teachersSeeProposed).uncheck()
  await settingsAgain.getByRole('button', { name: t.common.save }).click()
  await expect(page.getByRole('status')).toHaveText(t.common.saved)
  // Each activity says when it was first submitted; by that order the climbing, submitted last, comes last, and its row says where its places would go.
  await expect(page.getByRole('columnheader', { name: t.campaign.items.firstProposedAt })).toBeVisible()
  await page.getByLabel(t.campaign.items.order).selectOption('proposed')
  await expect(page.getByRole('row').last()).toContainText(sample.climbing)
  await expect(page.getByRole('row', { name: climbing })).toContainText(t.campaign.items.bringsNothing)
  await page.getByLabel(t.campaign.items.order).selectOption('number')
  // The submitted climbing, the last of the school's activities: its row, buttons included where the table runs past the column.
  await picture(page, 'aktivitaeten-pruefen', page.getByRole('row', { name: climbing }))
  // Returning it would leave Bernd, who has the duty to lead, with nothing in this registration: the form says so and nothing more; left where it is.
  await page.getByRole('row', { name: climbing }).getByRole('button', { name: t.campaign.items.return }).click()
  const returning = page.getByRole('form', { name: t.campaign.pending.returnTitle(sample.climbing) })
  await expect(returning.getByText(t.campaign.pending.leadsNothing(BERND.name))).toBeVisible()
  await returning.getByRole('button', { name: t.common.cancel }).click()
  // The submitted activities one after the other: the climbing is the only one waiting; it says where its places go, and is approved here.
  await page.getByRole('link', { name: t.review.link }).click()
  await expect(page.getByRole('heading', { name: t.review.heading })).toBeVisible()
  await expect(page.getByText(t.review.position(1, 1))).toBeVisible()
  await expect(page.getByRole('heading', { name: sample.climbing })).toBeVisible()
  await expect(page.getByText(t.campaign.items.bringsNothing)).toBeVisible()
  await expect(page.getByRole('heading', { name: t.review.after })).toBeVisible()
  await picture(page, 'eingereichte-durchgehen', page.locator('main'))
  await page.getByRole('button', { name: t.campaign.items.approve }).click()
  await expect(page.getByText(t.review.none)).toBeVisible()
  await page.getByRole('link', { name: `← ${t.review.back}` }).click()
  await expect(page.getByRole('row', { name: climbing })).toContainText(t.labels.itemState.approved)

  // Teachers by day: Bernd leads climbing on Monday and is not there on Tuesday; the organization changes that.
  await page.getByRole('link', { name: t.common.page.planning }).click()
  await expect(page.getByRole('heading', { name: t.common.page.planning })).toBeVisible()
  const bernd = page.getByRole('row', { name: new RegExp(literally(BERND.name)) })
  await expect(bernd).toContainText(t.planning.leads(sample.climbing))
  const tuesday = page.getByLabel(t.planning.statusOf(BERND.name, day('2034-07-04')))
  await expect(tuesday).toHaveValue('unavailable')
  // By surname: Knoxbrunner, Pfnöxlhofer, Zwexmhofer. The name's head turns the order round; Tuesday's puts Bernd, not there that day, before Carla.
  const placesOf = async (...people: { name: string }[]) => {
    const rows = await page.getByRole('rowheader').allInnerTexts()
    return people.map((person) => rows.findIndex((row) => row.includes(person.name)))
  }
  const inOrder = (places: number[]) => places.every((place, i) => place >= 0 && (i === 0 || (places[i - 1] as number) < place))
  const nameHead = page.getByRole('columnheader', { name: t.common.field.name })
  await expect(nameHead).toHaveAttribute('aria-sort', 'ascending')
  expect(inOrder(await placesOf(CARLA, BERND, ANNA))).toBe(true)
  await nameHead.getByRole('button').click()
  await expect(nameHead).toHaveAttribute('aria-sort', 'descending')
  expect(inOrder(await placesOf(ANNA, BERND, CARLA))).toBe(true)
  const tuesdayHead = page.getByRole('columnheader', { name: day('2034-07-04') })
  await tuesdayHead.getByRole('button').click()
  await expect(tuesdayHead).toHaveAttribute('aria-sort', 'ascending')
  await expect(nameHead).toHaveAttribute('aria-sort', 'none')
  expect(inOrder(await placesOf(BERND, CARLA))).toBe(true)
  await nameHead.getByRole('button').click()
  await expect(nameHead).toHaveAttribute('aria-sort', 'ascending')
  await tuesday.selectOption('if_needed')
  await expect(page.getByText(t.planning.saved)).toBeVisible()
  await expect(tuesday).toHaveValue('if_needed')
  await expect(page.getByRole('link', { name: t.planning.export })).toBeVisible()
  // Carla's abbreviation, set beside her name: the one correction the list import is too much for.
  await page.getByRole('button', { name: t.planning.shortName.edit(CARLA.name) }).click()
  const shortName = page.getByRole('form', { name: t.planning.shortName.label(CARLA.name) })
  await shortName.getByRole('textbox').fill('KnC')
  await shortName.getByRole('button', { name: t.planning.shortName.save }).click()
  await expect(page.getByText(t.planning.shortName.saved)).toBeVisible()
  await expect(page.getByRole('row', { name: new RegExp(literally(CARLA.name)) }).first()).toContainText('(KnC)')
  // The school's list for Carla: only if necessary on Monday, with a remark; checked, pictured, applied.
  const csv = page.getByRole('form', { name: t.planning.csv.title })
  await csv.getByLabel(t.planning.csv.paste).fill(`email;MO;DI;MI;Leitung;Anmerkung\n${CARLA.email};F;;;N;${sample.reserveOnly}\n`)
  await csv.getByRole('button', { name: t.planning.csv.check }).click()
  const check = section(page, t.planning.csv.title)
  await expect(check.getByRole('row', { name: new RegExp(literally(CARLA.name)) })).toContainText(`${t.labels.availability.available} → ${t.labels.availability.if_needed}`)
  await picture(page, 'verfuegbarkeit-import', check)
  await check.getByRole('button', { name: t.planning.csv.apply }).click()
  await expect(check.getByRole('status')).toHaveText(t.planning.csv.applied(1, 1, 0, 1))
  const carla = page.getByRole('row', { name: new RegExp(literally(CARLA.name)) }).first()
  await expect(carla).toContainText(sample.reserveOnly)
  await expect(page.getByLabel(t.planning.statusOf(CARLA.name, day('2034-07-03')))).toHaveValue('if_needed')
  // The sheet's Leitung column said N for Carla: no duty to lead, named in the line of her own, not among those who lead nothing.
  await expect(carla).toContainText(t.planning.duty.none)
  await expect(page.getByText(t.planning.withoutDuty(CARLA.name))).toBeVisible()
  const leadsNothing = page.getByText(anyText(t.planning.leadsNothing))
  if (await leadsNothing.count() > 0) await expect(leadsNothing).not.toContainText(CARLA.name)
  await picture(page, 'lehrkraefte-je-tag', page.locator('main'))
  await page.getByRole('link', { name: `← ${t.common.backToCampaign}` }).click()
  await page.getByRole('button', { name: t.campaign.organization.publish }).click()
  await page.getByRole('form', { name: t.campaign.transitions.confirm }).getByRole('button', { name: t.campaign.transitions.submit(t.campaign.organization.publish) }).click()
  await expect(page.getByText(t.labels.campaignState.published)).toBeVisible()
  await expect(page.getByRole('button', { name: t.campaign.organization.backToCatalogue })).toBeVisible()
  // Numbered in the order of the printed catalogue: by first session, then by title.
  await expect(page.getByRole('row', { name: climbing }).getByRole('cell').first()).toHaveText(String(climbingNumber(sample.climbing)))
  await expect(page.getByRole('link', { name: t.campaign.organization.catalogueExport })).toBeVisible()
  await shot(page, '17-katalog-veroeffentlicht')
  await signOut(page)
})

test('eine Lehrkraft trägt sich auf der Liste als Begleitung ein; die Tabelle zählt sie', async ({ page }) => {
  // Carla, available on Monday only if needed, which passes: the climbing seeks one companion, and she is it.
  await openAs(page, CARLA, '/wahlen')
  await page.getByRole('link', { name: sample.projectWeek }).click()
  await page.getByRole('link', { name: t.companions.link }).click()
  await expect(page.getByRole('heading', { name: t.companions.heading })).toBeVisible()
  const monday = page.getByRole('region', { name: day('2034-07-03') })
  await expect(monday.getByText(t.companions.myStatus(t.labels.availability.if_needed))).toBeVisible()
  const row = monday.getByRole('row', { name: climbing })
  await expect(row).toContainText(t.item.teachers.sought(1))
  await picture(page, 'begleitung-gesucht', [page.getByRole('heading', { name: t.companions.heading }), row])
  await row.getByRole('button', { name: `${t.companions.join}: ${sample.climbing}` }).click()
  await expect(page.getByRole('status')).toHaveText(t.companions.joined)
  await expect(row).toContainText(t.companions.accompanying)
  await expect(row).toContainText(t.item.teachers.complete)
  // Published, the registration not yet open: she could still take herself off; she stays. The table counts her.
  await expect(row.getByRole('button', { name: `${t.companions.leave}: ${sample.climbing}` })).toBeVisible()
  await page.getByRole('link', { name: `← ${t.common.backToCampaign}` }).click()
  await expect(page.getByRole('row', { name: climbing })).toContainText(t.campaign.items.companionsOf(1, 1))
  await signOut(page)
})

test('Schüler*innen lesen den veröffentlichten Katalog mit Nummern', async ({ page }) => {
  await openAs(page, SARA, '/wahlen')
  await page.getByRole('link', { name: sample.projectWeek }).click()
  await expect(page.getByRole('link', { name: t.common.page.newItem })).toHaveCount(0)
  await page.getByRole('link', { name: t.campaign.items.viewCatalogue }).click()
  await expect(page.getByRole('heading', { name: t.catalogue.titleOf(sample.projectWeek) })).toBeVisible()
  const heading = `${climbingNumber(sample.climbing)} · ${sample.climbing}`
  const item = page.locator('.catalogue-item').filter({ has: page.getByRole('heading', { name: heading, exact: true }) })
  await expect(item.getByText(`${day('2034-07-03')}, ${t.format.periods(2, 5)} (08:30 – 12:15)`)).toBeVisible()
  await expect(item.getByText(`${t.catalogue.places(CLIMBING.places)} · ${t.catalogue.forWhom(t.catalogue.grades(CLIMBING.grades))} · ${t.catalogue.fee(fee(1500))}`)).toBeVisible()
  await expect(page.getByRole('button', { name: t.catalogue.print })).toBeVisible()
  // Climbing is sport: the catalogue says so, and filters by it.
  await expect(item.getByText(sample.sport, { exact: true })).toBeVisible()
  await page.getByLabel(t.catalogue.categoryFilter).selectOption({ label: sample.sport })
  await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
  await page.getByLabel(t.catalogue.categoryFilter).selectOption({ label: t.catalogue.allCategories })
  await shot(page, '18-katalog')
  await picture(page, 'katalog', page.locator('main'))
  await signOut(page)
})
