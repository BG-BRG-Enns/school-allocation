// The domain, pure: no I/O, no clock, no randomness (ESLint enforces it).
// The API and the web app both import from here, so they never disagree
// about what a state allows or what a choice is worth.

export {
  CAMPAIGN_STATES,
  CAMPAIGN_TRANSITIONS,
  acceptsChoices,
  acceptsPlacements,
  isCampaignState,
  transition,
  type CampaignState,
  type TransitionResult,
} from './lifecycle.ts'

export {
  CLASS_NAME,
  GRADES,
  PERSON_KINDS,
  ROSTER_PROBLEM_CODES,
  ROSTER_CHANGED_FIELDS,
  addressesOf,
  checkEntry,
  checkRoster,
  classNameOf,
  diffRoster,
  gradeOfClass,
  isClassGroupName,
  isPersonKind,
  previousOf,
  rosterKey,
  summarizeDiff,
  type ChangedField,
  type PersonKind,
  type RosterChange,
  type RosterDiff,
  type RosterDiffSummary,
  type RosterEntry,
  type RosterProblem,
  type RosterProblemCode,
  isAddress,
} from './roster.ts'

export {
  CSV_COLUMNS,
  CSV_LIMITS,
  CSV_PROBLEM_CODES,
  ROSTER_CSV_TEMPLATE,
  parseCsv,
  parseRosterCsv,
  type CsvProblem,
  type CsvProblemCode,
  type RosterCsvResult,
} from './roster-csv.ts'

export {
  SHORT_NAME,
  SHORT_NAME_MAX,
  TEACHER_CSV_COLUMNS,
  TEACHER_CSV_PROBLEM_CODES,
  TEACHER_CSV_TEMPLATE,
  parseTeacherCsv,
  type TeacherCsvColumn,
  type TeacherCsvProblem,
  type TeacherCsvProblemCode,
  type TeacherCsvResult,
  type TeacherCsvRow,
} from './teacher-csv.ts'

export {
  AVAILABILITY_CSV_PROBLEM_CODES,
  AVAILABILITY_CSV_VALUES,
  NOTE_MAX,
  parseAvailabilityCsv,
  type AvailabilityCsvProblem,
  type AvailabilityCsvProblemCode,
  type AvailabilityCsvResult,
  type AvailabilityCsvRow,
} from './availability-csv.ts'

export { SCHOOL_YEAR, isSchoolYear, retentionEndsAt, schoolYearOf, yearsOf } from './school-year.ts'

export {
  CATALOGUE_PROBLEM_CODES,
  ITEM_STATES,
  ITEM_TRANSITIONS,
  LOCAL_DATE,
  acceptsProposals,
  checkItem,
  creditedMinutesByDate,
  creditsOf,
  isExtra,
  isOvernight,
  isStaffOnly,
  lengthStandings,
  isEligible,
  isItemState,
  isPreAssigned,
  itemTransition,
  overlaps,
  type CatalogueProblem,
  type CatalogueProblemCode,
  type LengthStanding,
  type Credit,
  type CreditDay,
  type ItemContext,
  type ItemInput,
  type ItemRules,
  type ItemState,
  type ItemTransitionResult,
  type SessionInput,
  type Span,
  type StudentOf,
} from './catalogue.ts'

export {
  CLOCK_TIME,
  DEFAULT_PERIODS,
  PERIOD_PROBLEM_CODES,
  checkPeriods,
  minutesOf,
  periodsOfSpan,
  spanOfPeriods,
  type Period,
  type PeriodProblemCode,
} from './periods.ts'

export { checkFrame, DEFAULT_PLACE_HEADROOM_PERCENT, dayWindow, demandByDay, demandCells, FRAME_PROBLEM_CODES, framePeriods, placeTarget, poolPlaces, type CellDemand, type ClassSize, type DayDemand, type DemandCell, type DemandDay, type Frame, type FrameProblemCode, type GradeDemand, type AwayOf, type OfferedItem, type PlacedOf, type PoolOffer } from './demand.ts'

export { addedCells, cellsAddedBy, demandAround, describeCells, gateCells, gateRefused, gradesOpenTo, servedCells, type DescribedCells, type GateCell, type GateShape, type ServedCell } from './offer-gate.ts'

export { allClassConflicts, classConflicts, type ClassActivity, type ClassConflict } from './class-conflicts.ts'

export { blockedBy, type Blocked, type BlockedShape, type Blocker } from './blocked.ts'

export { effectivePlacements, PLACEMENT_SOURCES, rankablePlaces, type EffectivePlacements, type LeftClassItem, type PlacedItem, type PlacementRow, type PlacementSource } from './placements.ts'

export { AVAILABILITY_STATUSES, compareBySurname, mayTakePlace, surnameOf, type AvailabilityStatus } from './planning.ts'

export {
  MAX_CATEGORIES,
  MAX_RULES,
  RULE_LIMITS,
  RULE_PROBLEM_CODES,
  RULE_UNITS,
  checkRules,
  rankingReach,
  ruleAmount,
  ruleApplies,
  ruleDemand,
  ruleProgress,
  ruleReaches,
  ruleStandings,
  type CampaignRule,
  type RuleDemand,
  type RuledItem,
  type RuledOffer,
  type RuleProblem,
  type RuleProblemCode,
  type RuleReach,
  type RuleStanding,
  type RuleUnit,
} from './rules.ts'

export {
  RANKING_PROBLEM_CODES,
  checkRanking,
  groupKeyOf,
  isComplete,
  offeredTo,
  timeGroupsOf,
  wishesRequired,
  type GroupableItem,
  type OfferableItem,
  type Ranking,
  type RankingProblem,
  type RankingProblemCode,
  type TimeGroup,
} from './choices.ts'

export {
  ALLOCATION_CONTRACT,
  ASSIGNMENT_SOURCES,
  COST_SCALE,
  SOLVE_STATUSES,
  TIE_RANGE,
  fnv1a32,
  levelNames,
  RULE_LEVELS,
  tieWeight,
  type AllocationInput,
  type AllocationItem,
  type AllocationLimits,
  type AllocationResult,
  type AllocationStudent,
  type Assignment,
  type AssignmentSource,
  type DayMinutes,
  type LevelValue,
  type Pass,
  type PassResult,
  type SolveItem,
  type SolveOption,
  type SolveRequest,
  type SolveResponse,
  type SolveStatus,
  type RuleAmount,
  type SolveRule,
  type SolveStudent,
  type SubmissionWindow,
} from './allocation-model.ts'

export {
  ALLOCATION_INPUT_PROBLEM_CODES,
  checkAllocationInput,
  compilePass,
  fixedOverlaps,
  inPass,
  itemsOverlap,
  mayBeCancelled,
  solverMinimum,
  prepareStudent,
  prepareStudents,
  solverItems,
  type AllocationInputCheck,
  type AllocationInputProblem,
  type AllocationInputProblemCode,
  type AllocationWarning,
  type CompiledOption,
  type CompiledPass,
  type OptionKind,
  type PreparedRule,
  type PreparedStudent,
} from './allocation-compile.ts'

export {
  ALLOCATION_PROBLEM_CODES,
  assembleAssignments,
  cancelledOf,
  recomputeLevels,
  thresholdOf,
  validateAllocation,
  type AllocationProblem,
  type AllocationProblemCode,
} from './allocation-validate.ts'

export {
  MOVE_PROBLEM_CODES,
  applyMove,
  checkMove,
  freePlaces,
  leavesForSwap,
  moveOffers,
  type ChangedSource,
  type Move,
  type MoveOffer,
  type MoveOptions,
  type MoveProblem,
  type MoveProblemCode,
} from './allocation-change.ts'

export {
  explainStudent,
  summarizeAllocation,
  type AllocationSummary,
  type ClassSummary,
  type RuleSummary,
  type ExplainedDay,
  type ExplainedItem,
  type ItemSummary,
  type StudentExplanation,
} from './allocation-explain.ts'

/**
 * The version of the domain rules a stored result was computed with. Bumped
 * whenever a change here would give a different allocation or validation
 * for the same input; an allocation run records it (docs/domain-and-api.md).
 */
export const CORE_VERSION = 4
