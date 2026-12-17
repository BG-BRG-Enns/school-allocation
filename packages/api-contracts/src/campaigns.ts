// Shared HTTP shapes. Types are derived from the schemas used by Fastify.

import { CAMPAIGN_STATES, CATALOGUE_PROBLEM_CODES, ITEM_STATES, RULE_UNITS } from '@school-allocation/school-core'
import { Type, type Static } from 'typebox'
import { Literals, StrictObject } from './common.ts'

export const ItemStateSchema = Literals(ITEM_STATES)
export type { CatalogueProblem, CatalogueProblemCode, Credit, DayDemand, ItemState } from '@school-allocation/school-core'

export const CreditSchema = StrictObject({
  date: Type.String(),
  minutes: Type.Number(),
})

export const CatalogueProblemCodeSchema = Literals(CATALOGUE_PROBLEM_CODES)

export const CatalogueProblemSchema = StrictObject({
  code: CatalogueProblemCodeSchema,
  session: Type.Optional(Type.Number()),
  date: Type.Optional(Type.String()),
})
/** An activity against a day's minimum length (school-core LengthStanding, pinned in domain-checks.ts). */
export const LengthStandingSchema = StrictObject({
  date: Type.String(),
  minimum: Type.Integer(),
  credited: Type.Integer(),
  met: Type.Boolean(),
  missing: Type.Integer(),
  /** The day's window as clock times, where the minutes are counted; null when there is none. */
  window: Type.Union([StrictObject({ starts: Type.String(), ends: Type.String() }), Type.Null()]),
})

/** What a registration asks of whom per category (school-core CampaignRule). */
export const RuleSchema = StrictObject({
  id: Type.String(),
  categoryId: Type.String(),
  grades: Type.Array(Type.Number()),
  classes: Type.Array(Type.String()),
  unit: Literals(RULE_UNITS),
  minimum: Type.Number(),
})

export const CampaignWindowSchema = StrictObject({
  opensAt: Type.Union([Type.String(), Type.Null()]),
  closesAt: Type.Union([Type.String(), Type.Null()]),
  lateUntil: Type.Union([Type.String(), Type.Null()]),
  swapFrom: Type.Union([Type.String(), Type.Null()]),
  swapUntil: Type.Union([Type.String(), Type.Null()]),
  wishesPerGroup: Type.Number(),
  dailyMinimum: Type.Record(Type.String(), Type.Number()),
  showTeachers: Type.Boolean(),
  reminderDays: Type.Number(),
  /** How many places beyond the need a day should offer a grade, in percent (school-core placeTarget). */
  placeHeadroomPercent: Type.Number(),
  /** Whether a teacher's submission is refused once every cell it would serve has reached its target (the offer gate). */
  lockNewOffers: Type.Boolean(),
  /** Whether the teachers of the roster also see the activities others have submitted; drafts and withdrawn ones stay their own people's. */
  teachersSeeProposed: Type.Boolean(),
  /** The rules per category, in the order the organizer set them. */
  rules: Type.Array(RuleSchema),
})
export type CampaignWindow = Static<typeof CampaignWindowSchema>

/** The attendance frame of a project day: from this period of the grid to that one, everyone is at school (school-core Frame). */
export const FrameSchema = StrictObject({ from: Type.Number(), to: Type.Number() })
export type Frame = Static<typeof FrameSchema>

/** A project day with its settings: the date and its frame, if any. */
export const CampaignDaySchema = StrictObject({
  date: Type.String(),
  frame: Type.Union([FrameSchema, Type.Null()]),
  /** The minimum length of an activity on the day, in credited minutes; null for none. */
  minimumMinutes: Type.Union([Type.Integer(), Type.Null()]),
})
export type CampaignDay = Static<typeof CampaignDaySchema>

export const CampaignSchema = StrictObject({
  ...CampaignWindowSchema.properties,
  id: Type.String(),
  kind: Literals(['project_week', 'wpf'] as const),
  name: Type.String(),
  schoolYear: Type.String(),
  state: Literals(CAMPAIGN_STATES),
  projectDays: Type.Array(Type.String()),
  /** The project days again, each with its attendance frame; the demand counts a framed day period by period. */
  days: Type.Array(CampaignDaySchema),
  /** The classes taking part, by name, sorted; every reader of "the registration's students" goes by them. */
  classes: Type.Array(Type.String()),
  rosterBatchId: Type.Union([Type.String(), Type.Null()]),
  createdAt: Type.String(),
  updatedAt: Type.String(),
})
export type Campaign = Static<typeof CampaignSchema>

export const CampaignCountsSchema = StrictObject({
  draft: Type.Number(),
  proposed: Type.Number(),
  approved: Type.Number(),
  withdrawn: Type.Number(),
})
export type CampaignCounts = Static<typeof CampaignCountsSchema>

export const CampaignViewSchema = StrictObject({
  campaign: CampaignSchema,
  counts: Type.Union([CampaignCountsSchema, Type.Null()]),
  may: StrictObject({
    propose: Type.Boolean(),
    organize: Type.Boolean(),
    seeDemand: Type.Boolean(),
    classTeacherOf: Type.Array(Type.String()),
  }),
})
export type CampaignView = Static<typeof CampaignViewSchema>

/** The demand of a project day, cell by cell (school-core DayDemand): a cell per period of the frame, or one for the whole day. */
export const DayDemandSchema = StrictObject({
  date: Type.String(),
  frame: Type.Union([FrameSchema, Type.Null()]),
  periods: Type.Array(Type.Union([Type.Number(), Type.Null()])),
  grades: Type.Array(StrictObject({
    grade: Type.Number(),
    students: Type.Number(),
    cells: Type.Array(StrictObject({
      period: Type.Union([Type.Number(), Type.Null()]),
      fixed: Type.Number(),
      needing: Type.Number(),
      offered: Type.Number(),
    })),
  })),
})

export const ItemSchema = StrictObject({
  id: Type.String(),
  campaignId: Type.String(),
  number: Type.Union([Type.Number(), Type.Null()]),
  title: Type.String(),
  description: Type.String(),
  location: Type.String(),
  feeCents: Type.Number(),
  feeNote: Type.String(),
  places: Type.Number(),
  minParticipants: Type.Number(),
  cancellableBelowMin: Type.Boolean(),
  fixedClasses: Type.Array(Type.String()),
  eligibleGrades: Type.Array(Type.Number()),
  eligibleClasses: Type.Array(Type.String()),
  state: ItemStateSchema,
  reviewNote: Type.String(),
  proposedBy: StrictObject({
    id: Type.String(),
    displayName: Type.String(),
    /** Their person in the roster, by their account's binding. */
    personId: Type.Union([Type.String(), Type.Null()]),
  }),
  teachers: Type.Array(StrictObject({
    personId: Type.String(),
    displayName: Type.String(),
    /** Whether they lead the activity (stored with the teacher); the others accompany. */
    lead: Type.Boolean(),
  })),
  /** How many companions the lead wants beside them; what is still sought is this less the teachers that do not lead. */
  companionsWanted: Type.Number(),
  /** How many students its teachers placed into it directly: each takes one of `places`. A number, never who. */
  directlyPlaced: Type.Number(),
  sessions: Type.Array(StrictObject({
    id: Type.String(),
    startsAt: Type.String(),
    endsAt: Type.String(),
    location: Type.String(),
    credits: Type.Array(CreditSchema),
  })),
  /** The school's categories it belongs to, by id. */
  categoryIds: Type.Array(Type.String()),
  createdAt: Type.String(),
  updatedAt: Type.String(),
  approvedAt: Type.Union([Type.String(), Type.Null()]),
  /** When it was first submitted; a return and a resubmission keep it. Null for a draft never submitted. */
  firstProposedAt: Type.Union([Type.String(), Type.Null()]),
  withdrawnAt: Type.Union([Type.String(), Type.Null()]),
  withdrawReason: Type.Union([Type.String(), Type.Null()]),
})
export type Item = Static<typeof ItemSchema>

export const CampaignListResponse = StrictObject({ campaigns: Type.Array(CampaignSchema) })
export type CampaignListResponse = Static<typeof CampaignListResponse>

export const ItemsResponse = StrictObject({ items: Type.Array(ItemSchema) })
export type ItemsResponse = Static<typeof ItemsResponse>

export const CatalogueResponse = StrictObject({ campaign: CampaignSchema, items: Type.Array(ItemSchema) })
export type CatalogueResponse = Static<typeof CatalogueResponse>

/** A rule for one grade before any list (school-core ruleDemand): the need left after class activities against the category's places. */
export const RuleDemandSchema = StrictObject({ ruleId: Type.String(), grade: Type.Number(), students: Type.Number(), needed: Type.Number(), offered: Type.Number() })

/** A cell an activity would serve, judged against the demand without it (school-core GateCell). */
export const GateCellSchema = StrictObject({ date: Type.String(), period: Type.Union([Type.Number(), Type.Null()]), grade: Type.Number(), needing: Type.Number(), target: Type.Number(), offered: Type.Number(), reached: Type.Boolean() })

/** What a submitted activity brings, for the organizer's table: the cells it serves that the demand with it offers more in than without it (school-core cellsAddedBy), judged without it. */
export const ItemBringsSchema = StrictObject({ itemId: Type.String(), cells: Type.Array(GateCellSchema) })
export type ItemBrings = Static<typeof ItemBringsSchema>

export const DemandResponse = StrictObject({ demand: Type.Array(DayDemandSchema), rules: Type.Array(RuleDemandSchema), /** Per submitted activity with places what it brings, for organizers; empty for everyone else. */ brings: Type.Array(ItemBringsSchema) })
export type DemandResponse = Static<typeof DemandResponse>

export const RosterClassesResponse = StrictObject({ classes: Type.Array(StrictObject({ className: Type.String(), grade: Type.Number() })) })
export type RosterClassesResponse = Static<typeof RosterClassesResponse>

export const TeachersResponse = StrictObject({ teachers: Type.Array(StrictObject({ personId: Type.String(), displayName: Type.String(), shortName: Type.Union([Type.String(), Type.Null()]) })) })
export type TeachersResponse = Static<typeof TeachersResponse>

export type ItemInvalidBody = Static<typeof import('./catalogue.ts').ItemInvalidResponse>
