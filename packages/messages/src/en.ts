// The words of the user interface in British English. The
// pages, the workbooks and the lines the server writes into notices take
// every word from here, so a change of wording is a change of this file,
// and another language is a file beside it that the typecheck holds to the
// same keys. Keys are English, since they are code. The groups follow the
// pages, in English (`campaign` is Wahl.vue, `item` Aktivitaet.vue), and
// the features beyond them: the code labels, the API's refusals, the
// workbooks, the names of downloads, the notices. Words several pages
// share are in `common`. A value that depends on a number or a name is a
// function of it, and a count that changes the words asks the language's
// plural rules.
//
// The words follow docs/glossary.md, and address everyone as “you”;
// de-formal.ts says Sie to staff. The mail templates' default texts are
// here too (`mail`); a text an organizer saves instead is stored in the
// database.

import type { Messages } from './de.ts'

const plural = new Intl.PluralRules('en')

/** `one` for a count the language treats as one, `other` for every other. */
function byCount(count: number, one: string, other: string): string {
  return plural.select(count) === 'one' ? one : other
}

/** Years as a phrase: "Year 9", "Years 9 and 10", "Years 5, 6 and 7". */
function gradesPhrase(grades: readonly number[]): string {
  const named = grades.map(String)
  const last = named.pop()
  return named.length === 0 ? `Year ${last}` : `Years ${named.join(', ')} and ${last}`
}

/** The classes an activity takes whole: "whole class 5A", or "whole classes 5A, 5B". */
function wholeClasses(classes: string): string {
  return classes.includes(',') ? `whole classes ${classes}` : `whole class ${classes}`
}

export const en: Messages = {
  common: {
    appName: 'SchulWahl',
    /** The pages as the navigation, the links to them and their own headings name them. */
    page: {
      start: 'Home',
      signIn: 'Sign in',
      account: 'My account',
      campaigns: 'Registrations',
      admin: 'Administration',
      roster: 'Class lists',
      people: 'Accounts and roles',
      classTeachers: 'Class teachers',
      periods: 'Timetable',
      mailTemplates: 'Email templates',
      mails: 'Emails',
      retention: 'Retention',
      wishes: 'My choices',
      result: 'My allocation',
      allocation: 'Allocation',
      newItem: 'New activity',
      availability: 'My availability',
      planning: 'Teachers by day',
      companions: 'Companions sought',
      categories: 'Categories',
    },
    backToCampaign: 'Back to registration',
    leaveUnsaved: 'The changes are not saved. Leave the page anyway?',
    backToAdmin: 'Back to administration',
    /** Field and column names several pages share. */
    field: {
      name: 'Name',
      className: 'Class',
      grade: 'Year',
      schoolYear: 'School year',
      email: 'Email',
      state: 'Status',
      role: 'Role',
      places: 'Places',
      item: 'Activity',
      number: 'No.',
      student: 'Student',
      students: 'Students',
      teachers: 'Teachers',
      sessions: 'Sessions',
      day: 'Day',
      fee: 'Cost',
      reason: 'Reason',
      /** The column of a table's row buttons, for screen readers. */
      actions: 'Actions',
    },
    save: 'Save',
    cancel: 'Cancel',
    remove: 'Remove',
    edit: 'Edit',
    view: 'View',
    pleaseChoose: 'Please choose',
    addDay: 'Add day',
    saved: 'Saved.',
    /** "Year 9" */
    gradeOrdinal: (grade: number) => `Year ${grade}`,
    /** "240 min" */
    minutes: (minutes: number) => `${minutes} min`,
  },

  /** Values as the pages, the workbooks and the notices write them. */
  /** Categories and rules (school-core rules.ts), as every page and the workbooks name them. */
  rules: {
    category: 'Category',
    categories: 'Categories',
    rule: 'Rule',
    asks: (category: string, minimum: number, unit: 'items' | 'minutes') => unit === 'items'
      ? `${category}: at least ${minimum} ${byCount(minimum, 'activity', 'activities')}`
      : `${category}: at least ${minimum} minutes`,
    scope: (grades: readonly number[], classes: readonly string[]) => classes.length === 0 ? gradesPhrase(grades) : `${gradesPhrase(grades)}, only ${classes.join(', ')}`,
    progress: (have: number, minimum: number, unit: 'items' | 'minutes') => unit === 'items' ? `${have} of ${minimum}` : `${have} of ${minimum} minutes`,
    met: 'met',
    missing: (missing: number, unit: 'items' | 'minutes') => unit === 'items'
      ? `${missing} ${byCount(missing, 'activity', 'activities')} missing`
      : `${missing} minutes missing`,
  },

  format: {
    /** One period of the school's grid: "P2". */
    period: (period: number) => `P${period}`,
    /** A span of periods: "P2–3", one period as "P2". */
    periods: (from: number, to: number) => from === to ? `P${from}` : `P${from}–${to}`,
    periodsSpoken: (from: number, to: number) => to === from + 1 ? `P${from} and P${to}` : (from === to ? `P${from}` : `P${from}–${to}`),
    /** An amount already formatted as a number, with the currency: "€15.00". */
    euros: (amount: string) => `€${amount}`,
  },

  /** The shell around every page (App.vue). */
  shell: {
    navigation: 'Account',
    help: 'Help',
    signOut: 'Sign out',
    serverDown: 'The server is not responding at the moment.',
    retry: 'Try again',
  },

  /** App.vue: the view as a teacher, for someone with a role who is a teacher too (apps/web/src/lib/view-as.ts). Students never read it. */
  viewAs: {
    enter: 'View as a teacher',
    bar: 'In this tab you see SchulWahl as a teacher, without your role. What you change here, you change as a teacher.',
    leave: 'Back to my role',
    failed: 'The view could not be changed. Please try again.',
  },

  /** The words for the API's codes, one map per list of codes; a test checks that every code has its word. */
  labels: {
    /** The privileged roles (apps/api/lib/roles.ts), as the account page names them. */
    role: {
      school_admin: 'Administration',
      campaign_organizer: 'Organisation',
      read_only_auditor: 'Read-only',
    },
    /** Student or teacher (school-core PERSON_KINDS). */
    kind: {
      student: 'Student',
      teacher: 'Teacher',
    },
    /** Where a batch came from (apps/api/lib/models/roster.ts BATCH_SOURCES). */
    batchSource: {
      'graph:groups': 'Entra groups',
      'csv': 'CSV file',
    },
    /** What became of a batch (BATCH_STATES). */
    batchState: {
      pending: 'For review',
      committed: 'Applied',
      discarded: 'Discarded',
      rejected: 'Rejected',
    },
    /** Why a batch or a row was refused (school-core ROSTER_PROBLEM_CODES). */
    /** Why a row of a teacher list is not applied (api-contracts TEACHER_LIST_PROBLEM_CODES). */
    teacherListProblem: {
      email_invalid: 'Not an e-mail address',
      short_name_invalid: 'Not an abbreviation: up to 8 letters or digits, dot or hyphen',
      short_name_inconsistent: 'Two abbreviations for the same teacher',
      short_name_taken: 'The same abbreviation for two teachers',
      short_name_held: 'Another teacher already has this abbreviation',
      class_invalid: 'Not a valid class name',
      teacher_unknown: 'No teacher of the class lists has this address',
      class_unknown: 'This class is not in the class lists',
    },
    /** Why a row of an availability list is not applied (api-contracts AVAILABILITY_IMPORT_PROBLEM_CODES). */
    availabilityImportProblem: {
      key_missing: 'Neither an e-mail address nor an abbreviation',
      email_invalid: 'Not an e-mail address',
      short_name_too_long: 'Abbreviation longer than 8 characters',
      status_invalid: 'Neither empty nor N nor F',
      note_too_long: 'Note longer than 200 characters',
      lead_duty_invalid: 'Lead: neither empty nor N',
      teacher_unknown: 'No teacher of this registration has this address',
      short_name_unknown: 'No abbreviation in the base data; set it beside the name or under class teachers',
      teacher_not_in_registration: 'No teacher of this registration: not in its class lists and on no activity',
      key_conflict: 'The address and the abbreviation belong to two teachers',
    },
    /** What is wrong with a CSV file as a whole (school-core CSV_PROBLEM_CODES). */
    csvFileProblem: {
      no_header: 'No header line with the expected columns',
      missing_column: 'A column is missing',
      field_count: 'A row has more or fewer fields than the header',
      field_too_long: 'A field is too long',
      too_many_rows: 'Too many rows',
      malformed_quote: 'A quote does not close',
      empty: 'The file has no rows',
      unknown_column: 'A column the import does not know',
      day_ambiguous: 'The registration has this weekday twice; please name the column by its date',
      duplicate_column: 'Two columns for the same day',
    },
    rosterProblem: {
      empty_roster: 'The list contains no one',
      no_key: 'Neither object ID nor email address',
      duplicate_key: 'The same person appears twice',
      duplicate_address: 'The same email address for two people',
      both_kinds: 'The same person as both student and teacher',
      student_without_class: 'Student without a class or year',
      teacher_with_class: 'Teacher with a class or year',
      invalid_class_name: 'Invalid class name',
      invalid_grade: 'Invalid year (1 to 13)',
      invalid_address: 'Invalid email address',
      invalid_name: 'Invalid name',
      invalid_kind: 'Invalid kind (student or teacher)',
    },
    /** What an accepted batch should be looked at for (apps/api/lib/models/roster.ts RosterWarning). */
    rosterWarning: {
      no_address: 'No email address: emails will not reach this person',
    },
    /** The fields a diff names (school-core ChangedField). */
    field: {
      kind: 'Kind',
      displayName: 'Name',
      className: 'Class',
      grade: 'Year',
      mail: 'Email',
      classTeacherMail: 'Class teacher',
    },
    /** A campaign's lifecycle state (school-core CAMPAIGN_STATES). */
    campaignState: {
      draft: 'In preparation',
      catalogue: 'Collecting activities',
      published: 'Catalogue published',
      open: 'Registration open',
      grace: 'Late registration',
      closed: 'Registration closed',
      allocating: 'Allocating',
      review: 'Allocation in review',
      results: 'Allocation published',
      archived: 'Archived',
    },
    /** An activity's state (school-core ITEM_STATES). */
    itemState: {
      draft: 'Draft',
      proposed: 'Submitted',
      approved: 'Approved',
      withdrawn: 'Withdrawn',
    },
    /** Why an activity was refused (school-core CATALOGUE_PROBLEM_CODES). */
    catalogueProblem: {
      no_sessions: 'At least one session is needed',
      session_ends_before_start: 'A session ends before it starts',
      session_outside_project_days: 'A session is outside the project days',
      sessions_overlap: 'Two sessions of the activity overlap',
      credit_date_outside_session: 'Minutes credited to a day on which the session does not take place',
      credit_date_twice: 'A day is credited twice for a session',
      credit_minutes_invalid: 'Credited minutes must be a whole number between 0 and 1440',
      below_minimum_length: 'The activity is too short on this day',
      min_above_places: 'The minimum number of participants is greater than the maximum.',
      fixed_item_cancellable: 'A class activity always takes place and cannot be cancelled',
      fixed_class_unknown: 'One of the whole classes is not in the class lists',
      eligible_class_unknown: 'A class the activity is offered to is not in the class lists',
      fixed_class_also_eligible: 'A whole class is taking part and is also listed under “Offered to classes”',
      no_teacher: 'At least one teacher is needed',
      teacher_twice: 'A teacher is entered twice',
      no_lead: 'One of the teachers must lead',
      lead_not_teacher: 'The lead must be one of the activity\'s teachers',
    },
    /** Why a ranking was refused (school-core RANKING_PROBLEM_CODES). */
    rankingProblem: {
      unknown_group: 'A time block is not offered',
      unknown_item: 'An activity is not offered in this time block',
      item_twice: 'An activity is ranked twice',
      too_many_wishes: 'More choices than allowed',
    },
    /** The state of a student's list (packages/api-contracts/src/choices.ts ChoiceState). */
    choiceState: {
      none: 'no choices',
      incomplete: 'incomplete',
      complete: 'complete',
    },
    /** The window a list was saved in. */
    window: {
      first: 'Registration period',
      late: 'Late registration',
    },
    /** The kinds of mail the window sends (packages/api-contracts/src/mail.ts MAIL_KINDS). */
    mailKind: {
      choice_invitation: 'Registration invitation',
      choice_reminder: 'Reminder before registration closes',
      grace_invitation: 'Late registration invitation',
      grace_reminder: 'Reminder before late registration closes',
      missed_deadline: 'Deadline missed',
      class_missing: 'Missing choices, to the class teacher',
      result_published: 'Allocation published',
      class_unplaced: 'Not fully placed, to the class teacher',
      item_cancelled: 'Activity cancelled, to the teachers',
      swap_confirmed: 'Swap confirmed',
      assignment_changed: 'Allocation changed (by the class teacher or the organisation)',
    },
    /** What became of an allocation run (packages/api-contracts/src/allocation.ts RUN_STATUSES). */
    runStatus: {
      running: 'running',
      succeeded: 'finished',
      failed: 'failed',
      interrupted: 'interrupted',
    },
    /** Why a run failed (RUN_FAILURE_CODES). */
    runFailure: {
      solver_unreachable: 'The calculation service could not be reached',
      solver_answer_invalid: 'The calculation service returned an unusable answer',
      solver_infeasible: 'No valid allocation is possible with the current settings. First to check: the minimums of the activities that cannot be cancelled.',
      solver_unknown: 'No allocation found within the search effort',
      model_invalid: 'Error in the data for the calculation',
      validation_failed: 'Validation found an error in the calculated allocation; it was discarded',
      internal_error: 'A program error; details are in the server log',
    },
    /** The solver's answer per pass (school-core SOLVE_STATUSES). */
    solveStatus: {
      OPTIMAL: 'optimal',
      FEASIBLE: 'valid, maybe not the best',
      INFEASIBLE: 'no allocation possible',
      UNKNOWN: 'none found within the search effort',
      MODEL_INVALID: 'data error',
    },
    /** The levels of the lexicographic objective (school-core levelNames); a threshold level is named by its number. */
    level: {
      students_with_deficit: 'Students with missing minutes',
      deficit_minutes: 'Total missing minutes',
      total_cost: 'Ranking score, weighted by duration (lower is better)',
      tiebreak: 'Draw',
      over: (threshold: number) => `Students with an average choice above ${threshold}`,
      students_missing_rule: 'Students who do not meet all the rules',
      rule_missing_items: 'Total activities missing for rules',
      rule_missing_minutes: 'Total minutes missing for rules',
    },
    /** Why the validator refused a result (school-core ALLOCATION_PROBLEM_CODES). */
    allocationProblem: {
      pass_not_solved: 'A round was not calculated',
      status_inconsistent: 'The reported status does not match the goals',
      levels_unexpected: 'The goals in the answer do not match the request',
      cancelled_twice: 'An activity is cancelled twice',
      level_mismatch: 'A goal value does not match the recalculated value',
      not_in_pass: 'Someone placed is not included in this round',
      unknown_item: 'An activity not included in the request',
      assigned_twice: 'An allocation appears twice',
      not_an_option: 'An activity that was neither a choice nor a remaining place',
      paid_fallback: 'An activity with a cost used as a remaining place',
      cancelled_not_cancellable: 'An activity that cannot be cancelled is cancelled',
      assigned_to_cancelled: 'Placement in a cancelled activity',
      capacity_exceeded: 'More students placed than places',
      below_minimum: 'Fewer students placed than the minimum',
      overlap: 'Two activities overlap',
      overlaps_fixed: 'An activity overlaps with a class activity',
      first_pass_changed: 'The second round changed the first',
      pre_assignment_missing: 'A class activity is missing from the allocation',
      pre_assignment_changed: 'A class activity was changed',
      assignment_mismatch: 'The saved rows do not match the result',
    },
    /** The source of a student's place (school-core ASSIGNMENT_SOURCES). */
    assignmentSource: {
      fixed: 'Class activity',
      wish: 'Choice',
      fallback: 'Remaining place',
      swap: 'Swap',
      manual: 'by hand',
    },
    placedDirectly: 'placed directly',
    /** A change of the published run (packages/api-contracts/src/publication.ts CHANGE_KINDS). */
    changeKind: {
      swap: 'Swap',
      place: 'Placed by the class teacher',
      move: 'Moved',
      remove: 'Removed',
    },
    /** Why a move after publication is refused (school-core MOVE_PROBLEM_CODES), as the pages say it next to the item. */
    moveProblem: {
      not_offered: 'not offered',
      already_placed: 'already placed',
      item_full: 'full',
      not_placed: 'not placed',
      leaves_fixed: 'fixed placement stays',
      below_minimum: 'the previous activity would fall below its minimum',
      overlap: 'overlaps',
      coverage_lost: 'more time would be missing',
      rule_lost: 'a rule would no longer be met',
      fills_nothing: 'fills no gap',
    },
    /** Why a registration's rules were refused (school-core RULE_PROBLEM_CODES). */
    ruleProblem: {
      category_unknown: 'This category does not exist (any more)',
      grades_missing: 'A rule needs at least one year',
      minimum_out_of_range: 'The minimum does not fit: at least 1, at most 20 activities or 10000 minutes',
      too_many_rules: 'At most 20 rules',
    },
    /** What a rule counts (school-core RULE_UNITS). */
    ruleUnit: {
      items: 'Activities',
      minutes: 'Minutes',
    },
    /** What was recorded for a student in a session (packages/api-contracts/src/attendance.ts ATTENDANCE_STATUSES). */
    attendanceStatus: {
      present: 'present',
      absent: 'absent',
      excused: 'excused',
    },
    /** A teacher on a project day (school-core AVAILABILITY_STATUSES). */
    availability: {
      available: 'available',
      unavailable: 'unavailable',
      if_needed: 'if needed',
    },
    /** The state of a mail in the outbox (apps/api/lib/mail/outbox.ts MAIL_STATES). */
    mailState: {
      queued: 'queued',
      sending: 'sending',
      sent: 'sent',
      failed: 'failed',
      /** A reminder whose window ended before it went out. */
      expired: 'no longer sent',
    },
    /** Why a template was refused (apps/api/lib/models/mail-templates.ts TemplateProblem). */
    templateProblem: {
      subject_syntax: 'Subject: error in a placeholder',
      body_syntax: 'Body: error in a placeholder',
      unknown_placeholder: 'This placeholder is not available here',
      subject_empty: 'The subject must not become empty',
    },
    /** Why a period grid was refused (school-core PERIOD_PROBLEM_CODES). */
    periodProblem: {
      no_periods: 'At least one period is needed',
      period_numbering: 'Periods must be numbered from 1 without gaps',
      period_time_invalid: 'A clock time is not in HH:MM format',
      period_ends_before_start: 'A period does not end after it starts',
      periods_overlap: 'A period starts before the previous one ends',
    },
    /** What went wrong with a roster refresh from Entra groups, as the callback reports it in the page's query. */
    refreshError: {
      state_mismatch: 'The return from Microsoft did not match this browser. Please start again.',
      no_pending_refresh: 'No refresh was started, or it expired. Please start again.',
      graph_authorization_failed: 'Permission for Microsoft Graph was not granted or does not match your account.',
      graph_unauthorized: 'Microsoft Graph did not accept access. Please start again.',
      graph_forbidden: 'Microsoft Graph refuses to read the groups. Are the permissions (GroupMember.Read.All, User.ReadBasic.All) or IT consent missing?',
      graph_not_found: 'One of the groups no longer exists in Entra. Please check the group IDs.',
      graph_failed: 'Microsoft Graph did not respond. Please try again later.',
      import_failed: 'The import failed.',
    },
    /** The languages a school may speak (packages/messages LOCALES), as the administration chooses one. */
    locale: {
      'de': 'German (informal)',
      'de-formal': 'German (formal for teachers and administration)',
      'en': 'English',
    },
  },

  /** What a person is told when the API refuses, by its code; the validation message names a field, never a value. */
  errors: {
    unauthenticated: 'Please sign in.',
    forbidden: 'You do not have permission for this.',
    not_found: 'This does not exist, or you do not have access to it.',
    cross_site_request: 'That did not work. Please reload the page.',
    blocked: 'Your access is blocked. Please contact the school.',
    invalid_transition: 'This is no longer possible (or not yet).',
    rate_limited: 'Too many attempts. Please wait a moment.',
    FST_ERR_VALIDATION: 'An entry is missing or invalid.',
    FST_ERR_CTP_BODY_TOO_LARGE: 'The file is too large.',
    request_failed: 'That did not work. Please try again.',
    // The roster
    csv_invalid: 'The file is not a class list in the expected format. Please use the template.',
    csv_file_invalid: 'The CSV file cannot be read as it is; the check says why.',
    short_name_held: 'Another teacher already has this abbreviation.',
    mail_state: 'Only a failed or discarded email is sent again.',
    invalid_school_year: 'Write the school year as 2026/27.',
    batch_not_pending: 'This import has already been decided on.',
    batch_superseded: 'Another import has been applied since this one. Please import the class lists again.',
    duplicate_group: 'A group is entered twice.',
    group_label_incomplete: 'A class group needs a class and year; the teachers’ group has neither.',
    no_groups: 'No Entra groups have been entered yet.',
    // Accounts and roles
    already_bound: 'This account is already linked to this person.',
    cannot_block_self: 'You cannot block yourself.',
    already_blocked: 'This account is already blocked.',
    not_blocked: 'This account is not blocked.',
    already_granted: 'This person already has this role.',
    already_revoked: 'This role has already been revoked.',
    cannot_revoke_self: 'You cannot revoke your own administration role. Only another administrator can do that.',
    last_admin: 'That would leave the school without administration. Give someone else the administration role first.',
    // Campaigns and the catalogue
    campaign_state: 'This is not possible in the current registration state.',
    item_state: 'This is not possible in the current activity state.',
    invalid_item_transition: 'This step is not available for the activity.',
    transition_not_available: 'This step is not available in this version yet.',
    project_day_twice: 'A project day is entered twice.',
    invalid_date: 'A date does not exist in the calendar.',
    minimum_invalid: 'A minimum length does not fit: it must be a whole number from 1 to 1440 minutes and belong to a project day.',
    frame_invalid: 'An attendance frame does not fit: it ends before it starts, names a period the timetable does not have, or a day that is no project day.',
    class_conflict: 'A class is already in another class activity at the same time. Please look at the note.',
    target_reached: 'For the chosen times and grades there are already enough places to reach the set target. Another time or a further suitable grade helps; the note below the sessions shows where places are still missing.',
    companions_full: 'The companions have been found meanwhile.',
    class_member: 'This person\'s class takes part in the activity as a whole. "Not taking part" lists who is left out of it.',
    not_class_member: 'This person is in none of the classes that take part in the activity as a whole.',
    teacher_overlap: 'This teacher is already with another activity at the same time.',
    teacher_unavailable: 'This teacher is entered as unavailable on a day of this activity.',
    sessions_outside_days: 'There are already sessions on the removed days. Please change the affected activities first.',
    item_invalid: 'The activity is not ready yet. Please check the notes.',
    window_order: 'Registration must end after it starts.',
    grace_order: 'Late registration cannot end before registration ends.',
    swap_order: 'The swap period must end after it starts.',
    rules_invalid: 'The rules are not right yet. Please check the notes.',
    // Categories
    category_exists: 'A category with this name already exists.',
    category_in_use: 'An activity or a rule uses this category. It can only be renamed.',
    category_unknown: 'One of the categories no longer exists. Please reload the page.',
    too_many_categories: 'A school has at most 50 categories.',
    // Settings and classes
    period_grid_invalid: 'The timetable is not ready yet. Please check the notes.',
    no_roster: 'There are no class lists yet.',
    class_unknown: 'This class is not in the class lists.',
    class_in_use: 'A class to be taken out is still named by an activity or a rule.',
    teacher_unknown: 'A teacher is not in the class lists.',
    teacher_list_invalid: 'The list cannot be applied as it is; the rows with problems are in the check.',
    availability_import_invalid: 'The list cannot be applied as it is; the rows with problems are in the check.',
    graph_not_authorized: 'You need to sign in to Microsoft to search for groups.',
    graph_forbidden: 'Microsoft Graph refuses to read the groups. Is permission or IT consent missing?',
    graph_failed: 'Microsoft Graph did not respond. Please try again later.',
    // The window and mail
    not_a_student: 'Only students in the class lists can submit choices.',
    ranking_invalid: 'The choices are not ready yet. Please check the notes.',
    already_exempted: 'This exemption already exists.',
    mail_off: 'Sending email is not configured on this server.',
    no_address: 'Your account has no email address to receive a test email.',
    template_invalid: 'The template is not ready yet. Please check the notes.',
    // The allocation
    solver_off: 'Allocation calculation is not configured on this server. The administration can change this (operator guide).',
    run_in_progress: 'A calculation is running. Please wait until it finishes.',
    daily_minimum_missing: 'The daily minimum minutes are missing for these years. You can still enter them in the registration settings:',
    fixed_items_overlap: 'Two class activities take the same class at the same time. Please correct the catalogue.',
    no_students: 'The class lists for this registration contain no students.',
    run_not_publishable: 'Only a successful calculation can be published.',
    run_stale: 'The registration has changed since this calculation. Please recalculate before publishing.',
    cancelled_mismatch: 'The confirmed cancellations do not match the calculation. Please reload the page and check again.',
    not_published: 'The allocation has not been published yet.',
    swap_closed: 'There is no swap period at the moment.',
    not_offered: 'This activity is not offered: it is cancelled, withdrawn, not for this year or class, or overlaps with a class activity.',
    already_placed: 'This activity is already entered.',
    item_full: 'This activity has no free places at the moment. Choose another one or look again later.',
    not_placed: 'This activity is not entered.',
    leaves_fixed: 'This placement was set for the whole class or directly by a teacher. It cannot be changed here.',
    below_minimum: 'The previous activity would fall below its minimum.',
    overlap: 'The activity overlaps with one that stays.',
    coverage_lost: 'After this swap, more time would be missing on at least one project day than now.',
    rule_lost: 'A rule of the registration would then no longer be met, or more would be missing for it than now.',
    fills_nothing: 'This activity fills no gap: the programme for its day is already full.',
    fully_placed: 'The programme is already full for every day; there is no gap to fill.',
    no_change: 'Please specify an activity the person is moving to or leaving.',
    not_assigned: 'This person is not placed in this activity; attendance can only be recorded for those placed.',
    retention_not_reached: 'The retention period for this school year is still running: until one year after its end.',
  },

  /** SignIn.vue: one button, to the school's Microsoft sign-in. */
  signIn: {
    intro: 'Sign in with your school account (Microsoft).',
    signIn: 'Sign in',
  },

  /** Start.vue: who is signed in, and their campaigns. */
  start: {
    /** Followed by the name, in bold, and a full stop. */
    signedInAs: 'Signed in as',
    noCampaigns: 'There is no registration you take part in or manage yet.',
  },

  /** Account.vue: who the app takes the signed-in person for. */
  account: {
    atSchool: 'At the school',
    notInRoster: 'No longer included in the school’s current class lists.',
    /** "Student, class 5A (Year 9)" */
    student: (kind: string, className: string, grade: number | null) => `${kind}, class ${className}${grade === null ? '' : ` (Year ${grade})`}`,
    unbound: 'Your account is not linked to anyone in the class lists yet. If you are meant to take part in a registration, please contact the administration.',
    roles: 'Roles',
    noRoles: 'No special roles.',
    /** Followed by the link to the licences of the packages these pages bundle. */
    licences: 'SchulWahl is free software under the MIT licence. The licences of the libraries these pages contain:',
  },

  /** The controls over a long list (components/ListFilter.vue): the fields and what passes. */
  filters: {
    label: 'Filter',
    all: 'All',
    text: 'Search',
    className: 'Class',
    state: 'State',
    /** The activity list's default choice of state: every activity but the withdrawn ones. */
    activeItems: 'Active (not withdrawn)',
    category: 'Category',
    kind: 'Kind',
    onlyIncomplete: 'Only without complete choices',
    onlyRestricted: 'Only with limited availability',
    onlyCompanionsMissing: 'Only with companions sought',
    onlyMine: 'Only mine',
    reset: 'Clear filter',
    onlyCancelled: 'Only cancelled',
    classOrName: 'Class or name',
    nameOrShortName: 'Name or abbreviation',
    /** "12 of 700" rows pass the filter. */
    shown: (shown: number, total: number) => `${shown} of ${total}`,
    count: (total: number) => `${total} ${byCount(total, 'entry', 'entries')}`,
  },
  /** Wahlen.vue: the campaigns the person may see, and the organizer's form for a new one. */
  campaigns: {
    none: 'No registration yet.',
    /** The table's column of campaign names. */
    campaign: 'Registration',
    new: 'New registration',
    namePlaceholder: 'Project week 2027',
    create: 'Create registration',
    /** The classes a registration is for (ClassPicker.vue): the fieldset, its buttons, a grade's box. */
    classes: {
      legend: 'Classes taking part',
      hint: 'Every class of the class lists is preselected. A class that does not take part does not see the registration and gets no invitation.',
      selectAll: 'Select all',
      selectNone: 'Select none',
      grade: (grade: number) => `Year ${grade}`,
      wholeGrade: (grade: number) => `All of year ${grade}`,
      gone: 'No longer in the class lists',
      noneInLists: 'The class lists have no classes yet. The registration can be created; which classes take part is set in its settings once the class lists are there.',
      /** "7 classes, years 5–11" beside the state; the grades where known. */
      summary: (classes: number, grades: [number, number] | null) => `${classes} ${byCount(classes, 'class', 'classes')}${grades === null ? '' : grades[0] === grades[1] ? `, year ${grades[0]}` : `, years ${grades[0]}–${grades[1]}`}`,
      /** On the registration's page, for the organization: the classes of the lists in force that are not in. */
      notTakingPart: (classes: string) => `Classes of the class lists not taking part: ${classes}`,
      /** Why the list was refused: an activity or a rule still names these classes. */
      inUse: (classes: string) => `These classes are still used in activities or rules: ${classes}. Remove them there first; then you can take them out of this registration.`,
    },
  },

  /** Wahl.vue: one campaign, its state and days, its activities, and what the person may do. */
  campaign: {
    title: 'Registration',
    /** "School year 2026/27 · Project days: Mon, 21/06/2027, Tue, 22/06/2027" */
    yearAndDays: (schoolYear: string, days: string) => `School year ${schoolYear} · Project days: ${days}`,
    /** The window in one line; the parts are joined with commas, the wishes follow after a dot. */
    window: {
      opens: (from: string, until: string) => `Registration from ${from} to ${until}`,
      late: (until: string) => `Late registration until ${until}`,
      swap: (from: string, until: string) => `Swap period from ${from} to ${until}`,
      wishes: (wishes: number) => `${wishes} ${byCount(wishes, 'choice', 'choices')} per time block`,
    },
    myClass: (className: string) => `My class ${className}`,
    projectDays: 'Project days',
    organization: {
      heading: 'Organisation',
      itemCounts: (counts: { draft: number, proposed: number, approved: number, withdrawn: number }) => `${counts.draft} ${byCount(counts.draft, 'draft', 'drafts')} · ${counts.proposed} submitted · ${counts.approved} approved · ${counts.withdrawn} withdrawn`,
      /** A link to the mails page, filtered to this registration. */
      mailsWaiting: (n: number) => `${n} ${byCount(n, 'email', 'emails')} of this registration ${byCount(n, 'waits', 'wait')} to be sent`,
      collect: 'Collect activities',
      publish: 'Publish catalogue',
      open: 'Open registration',
      archive: 'Archive registration',
      close: 'End registration',
      backToDraft: 'Back to preparation',
      backToCatalogue: 'Back to collecting',
      delete: 'Delete registration',
      editSettings: 'Change settings',
      editMinimumAndSwap: 'Change minimum minutes and swap period',
      editSwap: 'Change swap period',
      catalogueExport: 'Catalogue as Excel',
      rules: 'Rules',
    },
    /** The step an organizer takes by hand, confirmed on the page with what it does and whether there is a way back. */
    transitions: {
      confirm: 'Confirm the step',
      /** The confirmation's button, after the step's own name. */
      submit: (step: string) => `Yes: ${step}`,
      /** What each step does, a line each; the key is the step as the button names it (backToCatalogue: published → catalogue). */
      consequences: {
        catalogue: ['Teachers see the registration and submit their activities.', 'Way back: to preparation, as long as the catalogue is not published.'],
        published: ['No new proposals; the name, school year and project days are fixed.', 'The approved activities get numbers, which stay.', 'Everyone sees the catalogue, students included; at the start set in the settings, registration opens by itself.', 'Way back: to collecting; the numbers stay.'],
        open: ['The students of the participating classes are invited by email, where an email address is on file.', 'Class activities take their classes with them.', 'No way back.'],
        closed: ['Registration ends now; there is no late registration then.', 'The class lists of this registration are frozen; anyone without complete choices gets an email, class teachers their list.', 'No way back.'],
        archived: ['Nothing changes afterwards: no swaps, placements or attendance.', 'Everything stays readable.', 'No way back.'],
        draft: ['Teachers no longer see the registration; their drafts stay.', 'Way back: collect activities.'],
        backToCatalogue: ['Teachers submit again; students no longer see the catalogue.', 'Numbers given stay; a new publication numbers only the rest.'],
        delete: ['The registration, its rules and the drafts of its activities are deleted.', 'The school\'s log records that it existed.', 'No way back.'],
      },
      /** What the organizer should know before this very step, from the registration's state. */
      warnings: {
        noApproved: 'No activity is approved: the catalogue would be empty.',
        noClasses: 'No class takes part: nobody sees the registration, nobody is invited.',
        opensAtPast: (when: string) => `The start ${when} is in the past: registration opens by itself right after publication.`,
        noEnd: 'No closing date is set: registration stays open until you end it by hand.',
        noEndAck: 'I open the registration without an end and will end it by hand.',
        mailOff: 'Sending email is not configured on this server: the invitations wait in the outbox until it is.',
        classConflicts: (list: string) => `A class is in two class activities at the same time: ${list}. The allocation cannot be calculated like this; take the class out of one of them.`,
      },
      deleted: 'Registration deleted.',
    },
    rulesEditor: {
      heading: 'Rules',
      intro: 'A rule asks the students of a year (or only some of its classes) for at least so many activities or minutes from a category. Class activities count. The allocation meets the rules where it can: after the daily minimum and before the choices, also with a remaining place with no cost.',
      fixed: 'From the start of the registration the rules are fixed: students choose by them.',
      none: 'No rules.',
      noCategories: 'For rules the school first needs categories.',
      rule: (number: number) => `Rule ${number}`,
      grades: 'Years',
      classes: 'Only these classes (empty: all of the years)',
      classesExample: 'e.g. 7A, 7B',
      unit: 'Counts',
      minimum: 'At least',
      add: 'Add rule',
      remove: 'Remove rule',
    },
    /** The organizer's settings form; Wahlen.vue's form for a new campaign uses its name and day fields too. */
    settings: {
      label: 'Registration settings',
      name: 'Name',
      projectDay: (day: number) => `Project day ${day}`,
      window: 'Registration period',
      opens: 'Start',
      closes: 'End',
      lateUntil: 'Late registration until',
      swapFrom: 'Swap period from',
      swapUntil: 'Swap period until',
      wishesPerGroup: 'Choices per time block',
      dailyMinimum: (grade: number) => `Minimum minutes per day, Year ${grade}`,
      dailyMinimumHint: 'What counts is the time of the activities inside the attendance frame, breaks included.',
      showTeachers: 'The catalogue names the teachers of the activities',
      placeHeadroomPercent: 'Extra places to offer (%)',
      placeHeadroomHint: 'With 20%, 120 places are planned for every 100 students who need one.',
      frameFrom: (day: number) => `Attendance frame from period, project day ${day}`,
      frameTo: (day: number) => `to period, project day ${day}`,
      noFrame: 'no frame',
      frameHint: 'The periods in which every student takes part in an activity or is at school, say periods 2 to 5. The minimum minutes and the minimum length count only the time inside it. Places and demand counts per period. Without a frame, the time from the first period to the last applies.',
      /** The minimum length of an activity on a project day, a minutes input beside its date. */
      activityMinimum: (day: number) => `Minimum length of an activity in minutes, project day ${day}`,
      activityMinimumUnit: 'minutes',
      activityMinimumHint: 'How long an activity must last at least on this day inside the attendance frame. A shorter one cannot be saved. Activities for teachers only are exempt. Empty: no minimum length.',
      lockNewOffers: 'Lock new offers once the target is reached',
      lockHint: 'With the lock, a teacher can submit an activity only if it offers places where some are still missing. Class activities are exempt. The organisation may always create and approve.',
      /** Whether teachers see what others have submitted, so that nobody offers the same thing a second time. */
      teachersSeeProposed: 'Teachers also see the activities others have submitted',
      teachersSeeProposedHint: 'Without the tick, teachers see only the approved activities of others. Drafts and withdrawn activities are only ever seen by their teachers and the organisation.',
    },
    student: {
      viewResult: 'View my allocation',
      giveWishes: 'Submit or change choices',
      offered: 'What is offered',
    },
    missing: {
      heading: 'Registration status',
      summary: (students: number, incomplete: number) => `${students} ${byCount(students, 'student', 'students')}, ${incomplete} still without complete choices.`,
      export: 'Registration status as Excel',
      mails: 'Emails',
      enter: 'Enter',
    },
    demand: {
      heading: 'Places and demand',
      intro: 'For each project day and year: how many students are still looking for a place and how many places are offered. With an attendance frame each period counts on its own: the places of the activities that fall in it, even in part. Places open to several years count once, where they are missing most. The target lies a little above, so the choices have room. Marked is where places are still missing: a new activity helps most there.',
      table: (day: string) => `Places and demand on ${day}`,
      day: 'Day',
      framed: (periods: string) => `attendance frame ${periods}, counted per period`,
      unframed: 'no attendance frame, counted per day',
      /** A cell the activity on the form or under review serves, for a screen reader; the eye sees the outline. */
      served: '(this activity)',
      cell: (needing: number, target: number, offered: number) => `${needing} needed · target ${target} · ${offered} offered`,
      short: (missing: number) => `${missing} short of the target`,
      rulesIntro: 'For each rule and year, the activities or minutes students still need beyond their class activities stand beside the most that the category\'s choosable activities bring with their places. A shortfall marks the rule.',
      needed: 'Need',
      offered: 'Offered at most',
      ruleShort: 'not enough',
    },
    items: {
      heading: 'Activities',
      viewCatalogue: 'View catalogue',
      none: 'No activities yet.',
      firstProposedAt: 'Submitted on',
      order: 'Order',
      orderDay: 'Day and start',
      orderNumber: 'Number and creation',
      orderProposed: 'Submitted on',
      dayGroup: (day: string, count: number) => `${day} · ${count} ${byCount(count, 'activity', 'activities')}`,
      dayNone: (count: number) => `No session · ${count} ${byCount(count, 'activity', 'activities')}`,
      savedHidden: 'The activity you saved is hidden by the filter.',
      staffOnly: 'teachers only',
      overnight: 'with an overnight stay',
      /** An activity wholly outside the attendance time: students do not rank it, its teachers place them. */
      extra: 'extra',
      directlyPlaced: (count: number) => `${count} of them placed directly`,
      grades: 'Years',
      allGrades: 'all',
      brings: (cells: string) => `helps with: ${cells}`,
      bringsNothing: 'enough places',
      blockedNobody: (titles: string, count: number) => `nobody can choose it: overlaps ${byCount(count, 'the class activity', 'the class activities')} ${titles}`,
      blockedGrades: (grades: readonly number[], titles: string, count: number) => `not for ${byCount(grades.length, 'Year', 'Years')} ${grades.join(', ')}: overlaps ${byCount(count, 'the class activity', 'the class activities')} ${titles}`,
      blockedTitles: (titles: readonly string[]) => titles.map((title) => `‘${title}’`).join(', '),
      leadLimited: (days: string) => `Lead not available, or only if needed, on ${days}`,
      /** The companions named against the number the lead wants: "Companions 1 of 2". */
      companionsOf: (named: number, wanted: number) => `Companions ${named} of ${wanted}`,
      fixedFor: (classes: string) => wholeClasses(classes),
      reviewNote: (note: string) => `Feedback: ${note}`,
      participants: 'Participants',
      propose: 'Submit',
      proposed: 'Submitted.',
      unpropose: 'Back to draft',
      delete: 'Delete',
      deleted: 'Draft deleted.',
      approve: 'Approve',
      approved: 'Approved.',
      return: 'Return',
      withdraw: 'Withdraw',
    },
    /** Returning or withdrawing an item, with the note or reason it needs. */
    pending: {
      returnTitle: (title: string) => `Return ${title}`,
      withdrawTitle: (title: string) => `Withdraw ${title}`,
      returnNote: 'Feedback to the teachers',
      leadsNothing: (name: string) => `${name} would then lead nothing in this registration.`,
    },
  },

  /** Eingereichte.vue: the organizer goes through the submitted activities one after the other. */
  review: {
    heading: 'Review submissions',
    organizersOnly: 'This page is the organisation\'s.',
    link: 'Review submissions',
    back: 'Back to the overview',
    order: 'Order',
    orderProposed: 'Submitted on',
    orderDay: 'Day and start',
    position: (n: number, total: number) => `${n} of ${total}`,
    none: 'No submitted activity is waiting.',
    skip: 'Skip',
    before: 'Places and demand without this activity',
    after: 'Places and demand with this activity',
    checking: 'Places and demand are loading.',
    returned: 'Returned.',
    withdrawn: 'Withdrawn.',
  },

  /** Katalog.vue: the catalogue as students read it and the school prints it. */
  catalogue: {
    title: 'Catalogue',
    titleOf: (campaign: string) => `Catalogue ${campaign}`,
    projectDays: (days: string) => `Project days: ${days}`,
    print: 'Print',
    empty: 'The catalogue is still empty.',
    /** A session's credited minutes, "credited 240 min + 60 min". */
    credited: (minutes: string) => `credited ${minutes}`,
    places: (places: number) => `${places} ${byCount(places, 'place', 'places')}`,
    fixedAndPlaces: (classes: string, places: number) => `${wholeClasses(classes)}, plus ${places} ${byCount(places, 'open place', 'open places')}`,
    fixed: (classes: string) => wholeClasses(classes),
    /** Who may choose the item: "for Years 9, 10 · 5A". */
    forWhom: (who: string) => `for ${who}`,
    grades: (grades: readonly number[]) => `${byCount(grades.length, 'Year', 'Years')} ${grades.join(', ')}`,
    allGrades: 'all years',
    fee: (amount: string) => `Cost: ${amount}`,
    categoryFilter: 'Category',
    allCategories: 'all',
    /** An activity wholly outside the attendance time. */
    extra: 'Extra: sign up with the teacher',
  },

  /** Aktivitaet.vue: proposing or editing an activity. */
  item: {
    editTitle: 'Edit activity',
    /** A refusal that names a session, counted from 1: "… (session 2)". */
    inSession: (problem: string, session: number) => `${problem} (session ${session})`,
    onDate: (problem: string, day: string) => `${problem} (${day})`,
    /** The activity against a day's minimum length, under the sessions. */
    length: {
      short: (day: string, missing: number, minimum: number, from: string | null, to: string | null) => from === null || to === null
        ? `Please lengthen the activity on ${day} by ${missing} minutes: it must last at least ${minimum} minutes.`
        : `Please lengthen the activity on ${day} by ${missing} minutes: between ${from} and ${to} it must last at least ${minimum} minutes.`,
    },
    unknownTeachers: 'A teacher is not in the class lists',
    reviewNote: (note: string) => `Feedback from the organisation: ${note}`,
    title: 'Title',
    description: 'Description',
    location: 'Location or meeting point',
    teachers: {
      /** The chip's label for a screen reader. */
      remove: (name: string) => `Remove ${name}`,
      search: 'Add teacher',
      add: (name: string) => `Add ${name}`,
      lead: 'Lead',
      noLead: 'Nobody leads yet: please choose who leads the activity.',
      handOver: 'Hand the lead over to',
      handOverSubmit: 'Hand over the lead',
      handOverHint: 'If someone else is to lead, add them as a companion first.',
      handOverConfirm: (name: string) => `Hand the lead over to ${name}? You stay on as a companion.`,
      /** A teacher not plainly available on some of the activity's days, the days as format.ts formatDay writes them. */
      unavailableOn: (name: string, days: string) => `${name} is unavailable on ${days}.`,
      ifNeededOn: (name: string, days: string) => `${name} is available on ${days} only if needed.`,
      /** How many companions the lead wants beside them (the school's wish 6). */
      wanted: 'Number of accompanying teachers wanted (without the lead)',
      wantedHint: 'Those already named count. If someone is still missing, the activity appears under "Companions sought", where other teachers sign up themselves.',
      /** "1 still sought" */
      sought: (count: number) => `${count} still sought`,
      complete: 'Companions complete',
    },
    sessions: {
      intro: 'One session is usually enough, also over several days, such as a trip from Tuesday 8:00 to Wednesday 13:00. Add a further session only if the activity is interrupted. Whoever takes part comes to every session. If it takes place again for other students, create a new activity.',
      single: 'Session',
      session: (number: number) => `Session ${number}`,
      /** Whether the session is placed in the period grid or by the clock. */
      mode: 'Given in',
      byPeriods: 'Periods',
      byClock: 'Clock time',
      fromPeriod: 'from period',
      count: 'Number of periods',
      location: 'Location',
      startsOn: 'Starts on',
      /** The clock time after "Starts on" and "Ends on". */
      at: 'at',
      endsOn: 'Ends on',
      remove: 'Remove session',
      add: 'Another session for the same group (only for an interruption)',
    },
    participation: {
      heading: 'Participation',
      fixedClasses: 'Whole classes taking part (they make no choices for this time)',
      maxParticipants: 'Maximum number of participants',
      /** The places of an activity for fixed classes: those other students may rank. */
      extraPlaces: 'Extra places for other students',
      minParticipants: 'Minimum number of participants',
      cancellable: 'May be cancelled if the allocation does not reach the minimum number of participants (no cancellation fees or similar)',
      staffOnly: 'Without places and without whole classes the activity is for teachers only, such as a supervision. Students do not see it.',
      eligibleGrades: 'Offered to years (none selected: all)',
      eligibleClasses: 'Offered to classes (none selected: all)',
    },
    fee: {
      amount: 'Cost in euros (blank: none)',
      note: 'What for',
    },
    categories: {
      heading: 'Categories',
      intro: 'For the registration\'s rules, such as "at least one sport activity". An activity can belong to several categories.',
      none: 'The school has no categories yet.',
    },
    saveAndPropose: 'Save and submit',
    gate: {
      brings: (cells: string) => `This activity helps where places are still missing: ${cells}.`,
      bringsNothing: 'At this time there are already enough places for these years.',
      servesNothing: 'This activity lies outside the attendance time and is an extra. Students do not choose it; you place them under "Placed directly".',
      refused: (day: string, periods: string | null) => periods === null ? `On ${day} there are already enough places for every year of this activity.` : `On ${day} there are already enough places in ${periods} for every year of this activity.`,
      advice: 'Choose another time or offer the activity to a year that still lacks places as well.',
      organizerAnyway: 'As the organisation you may submit and approve it anyway.',
    },
    conflict: (className: string, day: string, from: string, to: string, title: string, lead: string) => `${className} is already in ‘${title}’ (lead: ${lead}) on ${day} from ${from} to ${to}. A class can be in one class activity at a time.`,
    blocked: {
      nobody: (by: string) => `Nobody can choose this activity: every class it is offered to is in a class activity at that time (${by}).`,
      grades: (grades: readonly number[], by: string) => `${byCount(grades.length, 'Year', 'Years')} ${grades.join(', ')} cannot choose this activity: every class of ${byCount(grades.length, 'this year', 'these years')} is in a class activity at that time (${by}).`,
      by: (title: string, day: string, from: string, to: string) => `‘${title}’, ${day}, ${from}–${to}`,
    },
    participants: {
      heading: (count: number) => `${byCount(count, 'Participant', 'Participants')} (${count})`,
      cancelled: 'This activity is cancelled: the allocation did not reach its minimum number of participants.',
      none: 'No one is placed in this activity.',
      lead: (name: string) => `Lead: ${name}`,
      companions: (names: string) => `Companions: ${names}`,
    },
    /** The companions alone, for the lead of a submitted or approved activity and for the organizer: the rest of the form is not changed there. */
    companions: {
      heading: 'Companions',
      intro: 'The activity is submitted. Here you can only change the companions.',
      save: 'Save companions',
      saved: 'Companions saved.',
    },
  },

  /** Verfuegbarkeit.vue: a teacher's own availability on the project days of the registrations collecting activities. */
  availability: {
    intro: 'Enter the project days on which you are there for an activity. Without an entry you count as available.',
    none: 'No activities are being collected at the moment. Tell the organisation about changes to your availability.',
    teachersOnly: 'Teachers enter their availability.',
    /** The label of a day's choice for a screen reader, the day as format.ts formatDay writes it. */
    statusOn: (day: string) => `Availability on ${day}`,
    saved: 'Saved.',
    link: 'Enter my availability',
  },

  placements: {
    heading: 'Placed directly',
    intro: 'Students who come into this activity without choosing it, such as for a performance. Each one takes a place.',
    search: 'Find a student (name or class)',
    place: (name: string, className: string) => `Place ${name} (${className})`,
    none: 'Nobody is placed directly.',
    leavesClass: 'takes no part at all in overlapping class activities',
    leavesClassHint: 'With the tick, the student takes no part at all in the class activities concerned, not on their other days either. Without it, they are only away there during your activity, such as for a rehearsal.',
    leavesClassOf: (name: string) => `${name} takes no part at all in overlapping class activities`,
    leaves: (activities: string) => `not with ${activities}`,
    other: (title: string, lead: string | null) => lead === null ? `"${title}"` : `"${title}" (lead: ${lead})`,
    remove: (name: string) => `Remove ${name}`,
    tell: (title: string, lead: string | null) => lead === null ? `Please tell the lead of "${title}": the student is no longer placed there.` : `Please tell ${lead}: the student is no longer placed in "${title}".`,
    absentHeading: 'Not taking part',
    absentIntro: 'Who from the classes does not come along.',
    absentSearch: 'Find a student of the classes (name)',
    absentNone: 'Every student of the classes takes part.',
    takeOut: (name: string, className: string) => `${name} (${className}) does not take part`,
    onList: 'entered',
    placedIn: (activities: string) => `placed directly in ${activities}`,
    bringBack: (name: string) => `${name} takes part after all`,
    reclaim: (name: string) => `Return ${name} to this class activity`,
    overnight: 'This activity includes a night: please enter here who does not come along.',
    taken: (names: string) => `Placed directly into another activity during this time and so not in it: ${names}. Once saved, they can be reclaimed here.`,
    readOnly: 'The activity is submitted. Changes are now made by the organisation. You can still place students directly.',
  },
  /** Begleitung.vue: the list a teacher joins an activity from (the school's wish 6). */
  companions: {
    heading: 'Companions sought',
    link: 'Companions sought',
    intro: 'Per project day, the activities that still seek companions. Sign up where you come along. You can take yourself off here until the students start choosing; after that, turn to the lead.',
    teachersOnly: 'The list is for teachers.',
    none: 'No activity seeks a companion at the moment.',
    noneOnDay: 'No activity seeks a companion on this day.',
    /** The caller's own availability on the day, the status as labels.availability writes it. */
    myStatus: (status: string) => `Your availability: ${status}`,
    notApproved: 'not approved yet',
    leading: 'You lead this activity.',
    accompanying: 'You accompany this activity.',
    join: 'Join as an accompanying teacher',
    leave: 'Take me off',
    joined: 'Signed up.',
    left: 'Taken off.',
    /** Why joining is not possible (api-contracts COMPANION_PROBLEM_CODES). */
    problem: {
      none_sought: 'The companions have been found.',
      overlap: 'You already lead or accompany another activity at the same time.',
      unavailable: 'You are entered as unavailable on this day.',
      campaign_state: 'Closed.',
      item_state: 'This activity no longer takes place.',
    },
    closed: (name: string) => `${name} is closed.`,
  },

  /** Lehrkraefte.vue: the organizer's overview of the teachers per project day. */
  planning: {
    intro: 'For each teacher and project day: whether they are available, what they lead and what they accompany. Teachers enter their availability while activities are being collected; here you change anyone\'s until the registration is closed.',
    readOnly: 'The registration is closed: availability stays as it is.',
    none: 'No teachers in the class lists yet.',
    /** The activities as "3. Climbing, 7. Vienna". */
    leads: (items: string) => `leads ${items}`,
    accompanies: (items: string) => `accompanies ${items}`,
    free: 'free',
    leadsNothing: (names: string) => `Leads nothing on any day: ${names}.`,
    everyoneLeads: 'Every teacher with a duty to lead leads something on at least one day.',
    withoutDuty: (names: string) => `No duty to lead: ${names}.`,
    duty: {
      none: 'no duty to lead',
      has: 'duty to lead',
      head: 'Lead',
    },
    statusOf: (name: string, day: string) => `Availability of ${name} on ${day}`,
    sortBy: (column: string) => `Sort by ${column}`,
    saved: 'Availability saved.',
    export: 'Teachers by day as Excel',
    /** The import of an availability list on the teachers-by-day page. */
    csv: {
      title: 'Availability from a CSV file',
      intro: 'One row per teacher, named by e-mail address or abbreviation, and one column per project day, headed by the date or the weekday (MO, DI, MI or Mon, Tue, Wed): empty means available, N not available, F only if necessary. The school\'s list with the columns “Name”, “MO”, “DI”, “MI”, “Leitung” and “Anmerkung” is read as the spreadsheet exports it; an empty column at the end does no harm. A column “Anmerkung” or “note” becomes the note; a column “Leitung” says with N who has no duty to lead, empty means the duty; any other column is an error, so that no day is lost unnoticed. What the file says is applied; rows with a problem are skipped; teachers and days not in it stay as they are.',
      template: 'Template as of today',
      preview: 'Preview',
      file: 'File',
      paste: 'or paste the content here',
      check: 'Check',
      apply: 'Apply',
      ignored: (columns: string) => `Not read: ${columns}`,
      problems: 'These rows are skipped, the others applied:',
      fileProblems: 'The file cannot be read:',
      line: (line: number) => `Line ${line}`,
      /** After an unknown weekday column: the registration's days, as format.ts formatDay writes them. */
      registrationDays: (days: string) => `The registration's days are ${days}.`,
      nothing: 'The file changes nothing.',
      noteHead: 'Note',
      none: '–',
      applied: (days: number, notes: number, skipped: number, duties = 0) => `Applied: ${days} days changed, ${notes} notes${duties === 0 ? '' : `, ${duties} ${byCount(duties, 'duty to lead', 'duties to lead')}`}${skipped === 0 ? '' : `; ${skipped} ${byCount(skipped, 'row', 'rows')} skipped`}.`,
    },
    /** One teacher's abbreviation, set beside the name. */
    shortName: {
      edit: (name: string) => `Change the abbreviation of ${name}`,
      label: (name: string) => `Abbreviation of ${name}`,
      save: 'Save abbreviation',
      saved: 'Saved.',
    },
  },

  /** Wuensche.vue: a student's wishes, or an organizer's entry on a student's behalf. */
  wishes: {
    titleOnBehalf: 'Enter for someone',
    onBehalf: (name: string, className: string) => `For ${name} (${className}). What you enter is recorded with a reason.`,
    /** After the campaign's name: "up to 3 choices per time block". */
    cap: (cap: number) => `Give ${cap} ${byCount(cap, 'choice', 'choices')} per time block in your order of preference; if fewer activities are offered, choose them all.`,
    closesAt: (when: string) => `Registration until ${when}`,
    lateUntil: (when: string) => `Late registration until ${when}`,
    notAccepting: 'The registration is not accepting choices at the moment.',
    lateNotice: 'Late registration choices are considered after the others.',
    /** After the state's badge: the window (a WINDOW_LABELS word) and the version of the saved list. */
    savedIn: (window: string) => `Your choices are saved (${window}).`,
    nothingOffered: 'There are no activities for you to choose from at the moment. If you should be taking part, please contact your class teacher.',
    /** After the title of a class activity, in bold. */
    fixedForYourClass: 'with your whole class',
    fixedDirectly: 'placed by a teacher',
    /** A time group's legend, after its time: "1 of 3 choices". */
    groupCount: (wishes: number, required: number) => `${wishes} of ${required} ${byCount(required, 'choice', 'choices')}`,
    wish: 'Choice',
    /** The select of an item's wish number. */
    wishFor: (title: string) => `Choice ${title}`,
    saveWishes: 'Save choices',
    allGroupsComplete: 'Your choices are complete: you have given all the choices needed and taken the rules into account as far as possible.',
    wishesMissing: 'Some choices are still missing.',
    /** Follows the two above for a student, whose changes need no button. */
    savedAtOnce: 'Every change is saved at once.',
    rules: {
      heading: 'Rules of this registration',
      intro: 'Your choices should meet these rules as far as the offer allows. Activities of your class count. If your choices are not enough, the allocation gives you a remaining place with no cost.',
      reach: (progress: string) => `with your choices ${progress}`,
      done: 'fine',
      notYet: 'more choices needed',
      limited: 'the catalogue offers no more',
      crowded: 'your choices are accepted for this rule: no single choice could be changed without making another rule harder to meet',
    },
    exemptions: {
      title: 'Exemptions',
      exempt: 'Exempt',
      from: (title: string) => `Exempt from ${title}`,
      thenChooses: (name: string) => `${name} then makes their own choices for this time.`,
      done: 'Exempted.',
    },
  },

  /** Klasse.vue: a class as its class teacher sees it in a campaign. */
  schoolClass: {
    title: (className: string) => `Class ${className}`,
    schoolYear: (schoolYear: string) => `School year ${schoolYear}`,
    /** A student's places when there are none. */
    noPlace: 'no place',
    /** What an activity offered for a gap still has. */
    freePlaces: (free: number) => `${free} ${byCount(free, 'open place', 'open places')}`,
    placed: 'Placed. The person will be notified.',
    attendanceSaved: 'Attendance saved.',
    classActivities: 'Class activities',
    noClassActivity: 'No activity takes the whole class.',
    unplaced: {
      heading: (count: number) => `Not fully placed (${count})`,
      none: 'Every student of the class has a programme on every day and meets the rules.',
      /** After the student's name, in bold, and a colon. */
      minutesMissing: (minutes: number) => `${minutes} ${byCount(minutes, 'minute', 'minutes')} missing`,
      ruleMissing: (category: string, missing: string) => `${category}: ${missing}`,
      /** The places a student short of minutes already has, after a "·". */
      sofar: (items: string) => `so far ${items}`,
      /** The placement form's label for a screen reader. */
      form: (name: string) => `Place ${name}`,
      noOffer: 'No activity with open places fits the gap. The organisation can change the allocation.',
      itemFor: (name: string) => `Activity for ${name}`,
      reasonFor: (name: string) => `Reason for ${name}`,
      place: 'Place',
      note: 'Place students here whose day is still too short or who do not yet meet a rule. They will be notified; the organisation sees your change and your reason.',
    },
    attendance: {
      heading: 'Attendance',
      intro: 'For each project day and session, for the students in the class; separate from the allocation.',
      recordable: 'You can make corrections until the organisation closes the project week.',
      readOnly: 'Read-only.',
      noSession: 'No one in the class has a session on this day.',
      /** The day's form, for a screen reader. */
      ofDay: (day: string) => `Attendance ${day}`,
      status: 'Attendance',
      note: 'Note',
      statusOf: (name: string, title: string) => `Attendance ${name}, ${title}`,
      noteOf: (name: string, title: string) => `Note ${name}, ${title}`,
      save: 'Save attendance',
      export: 'Attendance as Excel',
    },
    students: (count: number) => `${byCount(count, 'Student', 'Students')} (${count})`,
    choicesLater: 'This page shows who has already registered once registration is open.',
  },

  /** Mails.vue: the queue, what waits and what became of every mail; the sending's pace and pause (mailTemplates.sending). */
  mails: {
    editorsOnly: 'The emails are seen by the administration and the organisation.',
    intro: 'Every email SchulWahl has sent or will send, without subject or text: to whom, from which registration, in which state. Waiting ones can be discarded, failed and discarded ones sent again.',
    heading: 'All emails',
    filter: { state: 'State', kind: 'Kind', campaign: 'Registration', all: 'all', apply: 'Show' },
    column: { kind: 'Kind', campaign: 'Registration', to: 'To', state: 'State', created: 'Since', detail: 'Reply' },
    /** The list's size against the whole match, as "200 of 612 emails". */
    shown: (shown: number, total: number) => `${shown} of ${total} ${byCount(total, 'email', 'emails')}`,
    none: 'No email matches.',
    noCampaign: 'no registration',
    /** A waiting mail an organizer took out of the queue (state expired, detail discarded). */
    discardedState: 'discarded',
    selectAll: 'Select all',
    selectNone: 'Select none',
    select: (to: string) => `Select the email to ${to}`,
    discardSelected: (n: number) => `Discard ${n} selected`,
    discardCampaign: (name: string) => `Discard all waiting of “${name}”`,
    discardConfirm: (n: number) => `Discard ${n} waiting ${byCount(n, 'email', 'emails')}? ${byCount(n, 'It', 'They')} will not be sent.`,
    discarded: (n: number) => `${n} ${byCount(n, 'email', 'emails')} discarded.`,
    retry: 'Send again',
    retried: 'The email waits to be sent again, as a new copy.',
  },

  /** Zuteilung.vue: the organizer's runs, their review and the changes after publication. */
  allocation: {
    published: 'The allocation is published. The notifications are queued for sending; see their status under "Emails".',
    changed: 'The allocation has changed. The person will be notified.',
    started: 'The allocation is being calculated.',
    /** A student's place on a day in the review, in brackets after the item. */
    place: {
      wish: (rank: number | null) => `choice ${rank}`,
      fallback: 'Remaining place',
      fixed: 'Class',
    },
    /** The published run: its exports, the changes since and the change by hand. */
    publication: {
      heading: 'Published',
      text: (seq: number, when: string) => `Calculation ${seq} is the allocation for this registration (published ${when}). Students see their programme, teachers their participants, class teachers their class’s places.`,
      assignmentsExport: 'Allocation as Excel',
      attendanceExport: 'Attendance as Excel',
      changes: (count: number) => `Changes since publication (${count})`,
      noChanges: 'None yet: no swap, placement by a class teacher or change by hand.',
      when: 'When',
      kind: 'Kind',
      left: 'No longer',
      to: 'New',
      by: 'By',
      /** After the kind of a change that overrode a full item or a minimum. */
      forced: 'anyway',
    },
    /** The organizer's change by hand after publication. */
    change: {
      title: 'Change allocation by hand',
      rules: 'The same rules apply as for a swap: into an activity with open places that suits the year and does not overlap with anything that stays; a class activity always stays. You may override a full activity, the minimum or a rule of the registration; ticking that box is recorded.',
      from: 'Remove from',
      to: 'Place in',
      /** The free places of an item, in brackets after it. */
      free: (count: number) => `${count} open`,
      /** An item with more students than places, after a forced change: how many too many. */
      over: (count: number) => `${count} over`,
      force: 'Allow an exception from the places, the minimum or the rules',
      forceHint: 'The exception is recorded together with your reason.',
      submit: 'Change',
    },
    start: {
      heading: 'New calculation',
      /** Around the setting's name: "… configured (SOLVER_URL); the administration …". */
      noSolver: {
        before: 'Allocation calculation is not configured on this server',
        after: 'the administration can change this.',
      },
      unreachable: 'The calculation service is not responding. A calculation would fail.',
      ready: 'Ready to calculate.',
      /** The versions of the calculation service, as a technical detail beside the status. */
      versions: (ortools: string, contract: string) => `Calculation service: OR-Tools ${ortools}, interface ${contract}`,
      notClosed: 'The allocation can be calculated once registration has ended.',
      seed: 'Draw number (blank: drawn for you)',
      seedExample: 'e.g. 4711',
      limit: 'Search effort per goal (1–60)',
      limitHint: 'Higher values allow a more thorough search, which may find a better allocation but takes longer. The actual duration depends on the size of the registration and the server.',
      submit: 'Calculate allocation',
      running: 'The allocation is being calculated …',
    },
    runs: {
      heading: (count: number) => `${byCount(count, 'Calculation', 'Calculations')} (${count})`,
      none: 'No calculation yet.',
      run: 'Calculation',
      started: 'Started',
      status: 'Status',
      seed: 'Draw number',
      limit: 'Search effort',
      deficit: 'Missing minutes',
      notCovered: 'Not every day',
      published: 'published',
      repeatHint: (seed: number, limit: number) => `Calculate again with draw number ${seed} and search effort ${limit}`,
      repeat: 'Repeat',
    },
    /** The review of one run. */
    review: {
      heading: (seq: number) => `Calculation ${seq}`,
      stale: 'The catalogue, class lists or a class activity have changed since this calculation. Please recalculate before publishing.',
      computing: 'Calculating …',
      /** A level the validator recomputed differently, after the level's name. */
      levelMismatch: (reported: number | string, recomputed: number | string) => `reported ${reported}, recalculated ${recomputed}`,
      /** In bold, followed by a colon and `warning`. */
      warningLead: 'Note before calculation',
      warning: 'Fewer students are eligible for these activities than their minimum requires, and they cannot be cancelled. If no allocation can be calculated, this is usually why: allow cancellation, lower the minimum or withdraw the activity.',
      possible: (possible: number, minimum: number) => `${possible} possible, ${minimum} needed`,
      ruleWarningLead: 'Note on the rules',
      ruleWarning: 'For these rules the places of the category are not enough for all students of the year, even if every place went to them. The allocation meets them as far as it can; the others miss the rule.',
      ruleOutOfReach: (rule: string, grade: number, possible: number, needed: number) => `${rule}, Year ${grade}: ${possible} possible, ${needed} needed`,
      rules: 'Rules',
      ruleMet: (met: number, students: number) => `${met} of ${students} met`,
      passesRules: 'The registration\'s rules come after the missing minutes and before the choices.',
      ruleGaps: (count: number) => `Missing rules (${count})`,
      meta: (seed: number, limit: number, solver: string, ortools: string, rules: number) => `Draw number ${seed} · Search effort ${limit} · Calculation service ${solver} (OR-Tools ${ortools}) · Rules version ${rules}`,
      runExport: 'Calculation as Excel',
      levels: 'Goals (in this order)',
      level: 'Goal',
      firstPass: 'Value (round 1)',
      secondPass: 'Value (round 2)',
      comparison: 'Comparison',
      proven: '✓ optimal',
      notProven: '≈ perhaps not optimal',
      /** A level's difference to the compared run when there is none. */
      equal: 'equal',
      passes: (passes: string, seed: number) => `Rounds: ${passes}. First, no one should be left without a full week, then as few minutes as possible should be missing, then as few students as possible should get lower choices on average, then the overall result should be as good as possible. Ties are decided by a draw with draw number ${seed}.`,
      wishes: 'Choices',
      rank: (rank: string) => `choice ${rank}`,
      fallback: 'Remaining place',
      fixed: 'Class activity',
      cancelled: 'Cancelled',
      deficits: (count: number) => `Missing minutes (${count})`,
      noDeficits: 'No one has missing minutes.',
      missing: 'Missing',
      fallbacks: (count: number) => `${byCount(count, 'Remaining place', 'Remaining places')} (${count})`,
      items: 'Activities',
      assigned: 'Placed',
      fixedClasses: 'Whole classes',
      minimum: 'Minimum',
      itemCancelled: 'cancelled',
      itemEmpty: 'empty',
      classes: 'Classes',
      classWithDeficit: 'With missing minutes',
      classWithFallback: 'With a remaining place',
      classMissingRule: 'Missing a rule',
      compare: 'Comparison',
      compareWith: 'With calculation',
      compareOption: (seq: number, seed: number) => `Calculation ${seq} (draw number ${seed})`,
      /** After the number of students in bold. */
      differences: (seq: number, otherSeq: number) => `students have a different allocation in calculation ${seq} from calculation ${otherSeq}`,
      /** After a colon, when no student differs. */
      noDifferences: 'the same allocation',
      /** Before the other run's items of a student. */
      instead: 'instead of',
      studentList: (count: number) => `${byCount(count, 'Student', 'Students')} (${count})`,
      window: 'Period',
      averageRank: 'Average choice',
      noWishes: 'no choices',
      minutesMissing: (minutes: number) => `${minutes} min missing`,
      sources: (sources: string) => `Source: ${sources}.`,
    },
    /** The publication of a reviewed run. */
    publish: {
      heading: 'Publish',
      text: 'This calculation becomes the allocation: students receive their programme, class teachers receive the list of those not fully placed, and teachers of cancelled activities are notified. There are no more recalculations afterwards.',
      start: (seq: number) => `Publish calculation ${seq} …`,
      confirm: 'Confirm publication',
      noCancellations: 'No activity is cancelled.',
      cancellations: 'These activities are cancelled because the allocation did not reach their minimum:',
      confirmCancellations: 'I confirm that they are cancelled.',
      submit: 'Publish now',
    },
    /** A reviewed run's counts, each after its number in bold. */
    counts: {
      students: (choosing: number) => `students, ${choosing} with choices`,
      covered: 'placed for every day',
      withDeficit: 'with missing minutes',
      withFallback: 'with a remaining place',
      missingRule: 'missing a rule',
      cancelled: 'cancelled',
      late: 'from late registration',
      nonSubmitters: 'without choices',
    },
  },

  /** Ergebnis.vue: a student's result, the swap window and the explanation. */
  result: {
    /** How a student came to an item. */
    source: {
      fixed: 'with your class',
      direct: 'placed by a teacher',
      wish: (rank: number | null) => `your choice ${rank}`,
      fallback: 'allocated automatically: a free place outside your choices',
      swap: 'your swap',
      other: 'placed',
    },
    freePlaces: (count: number) => `${count} ${byCount(count, 'open place', 'open places')}`,
    swapInto: (item: string) => `Move to “${item}”?`,
    swapLeaving: (item: string, leaving: string) => `Move to “${item}” and leave “${leaving}”?`,
    swapped: 'Your swap is recorded.',
    notYet: 'The allocation has not been published yet. It will appear here once the organisation releases it.',
    publishedAt: (when: string) => `published ${when}`,
    noItem: 'You have no activity on this day.',
    credited: (minutes: number) => `${minutes} ${byCount(minutes, 'minute', 'minutes')} credited`,
    fee: (amount: string) => `Cost: ${amount}`,
    deficit: (minutes: number) => `Your day is not complete yet: ${minutes} ${byCount(minutes, 'minute', 'minutes')} of activities are missing. Your class teacher will place you in an activity with open places.`,
    noFee: 'Your activities have no cost.',
    rules: 'Rules of this registration',
    ruleMissing: 'Your class teacher can place you in a suitable activity with open places.',
    feeTotal: (amount: string) => `Total ${amount}; the school will tell you how and by when to pay.`,
    swap: {
      heading: 'Swap',
      window: (from: string, until: string) => `From ${from} to ${until} you can move to an activity with open places. Places are first come, first served. A class activity stays, and you must not be left with more missing time than now.`,
      noOffers: 'No other activity is offered to you at the moment.',
      leaves: (items: string) => `You will leave: ${items}`,
      submit: 'Move',
    },
    changes: 'Changes since publication',
    left: (items: string) => `no longer ${items}`,
    entered: (item: string) => `new ${item}`,
    explanation: {
      heading: 'How your allocation was made',
      rule: (seed: number, seq: number) => `First, no one should be left without a full week, then as few minutes as possible should be missing, then as few students as possible should mainly get their less preferred activities, and after that the wishes overall should be met as well as possible. Where two allocations were equally good, a draw decided, with draw number ${seed} (calculation ${seq}).`,
      late: 'You registered during late registration; the others were therefore considered first.',
      noWishes: 'You submitted no choices and have therefore been given remaining places with no cost.',
      rules: 'The registration\'s rules came after the missing minutes and before the choices: a remaining place with no cost can also be for a rule.',
    },
  },

  /** Verwaltung.vue: what a school administrator maintains. */
  admin: {
    adminsOnly: 'Administration is reserved for the school administration.',
    roster: 'The school’s class lists: from Entra groups or a CSV file, with classes and years.',
    people: 'Who has signed in, who each account is linked to, who organises registrations, who is blocked.',
    classTeachers: 'Who leads each class and sees its registration status.',
    periods: 'The school periods teachers use to specify their sessions.',
    mailTemplates: 'The emails a registration sends: invitations, reminders, lists for class teachers.',
    mails: 'What waits to be sent, what was sent, what failed; pause sending, discard what waits.',
    retention: 'Which school years have data and how long it is kept; delete a school year one year after its end.',
    categories: 'Categories such as sport or careers guidance, for the registrations\' rules.',
    /** The school's language, chosen here for everyone; the page then loads again in it. */
    language: {
      title: 'Language',
      intro: 'SchulWahl uses this language for pages, Excel files and emails for everyone at the school. Email templates that someone has changed stay as they are.',
      label: 'School language',
      saved: 'Language saved. The page will reload.',
    },
  },

  /** Stammdaten.vue: the list in force, the Entra groups, a refresh from them, a CSV upload, the imports so far. */
  roster: {
    /** Column and field names the list in force, the imports and an import's page share. */
    source: 'Source',
    persons: 'People',
    fetched: 'Imported',
    current: {
      title: 'Current class lists',
      none: 'No class lists yet. Import them from Entra groups or upload a CSV file.',
      committed: 'Applied',
    },
    groups: {
      title: 'Entra groups',
      intro: 'Enter the groups the class lists come from here: one group per class with its class and year, plus the teachers’ group. Search Microsoft for the groups by name, or enter the group ID shown for the group in Entra (object ID). Subgroups are included: enter each class only once, either its group or its subgroups (3A, or 3AR and 3AG), otherwise each person appears twice in the list.',
      id: 'Group ID',
      label: 'Name',
      kind: 'Kind',
      /** A row's field as a screen reader names it: the column and the group, "Class 5A". */
      fieldOf: (field: string, group: string) => `${field} ${group}`,
      /** The group a row's fields name while it has no label (or id) yet. */
      newGroup: 'new group',
      none: 'No groups entered yet.',
      add: 'Add group',
      searchAtMicrosoft: 'Search Microsoft for groups',
      save: 'Save groups',
      saved: 'Groups saved.',
    },
    /** The search over the tenant's groups by name. */
    picker: {
      title: 'Search groups',
      /** Followed by the link `authorize` and a full stop. */
      authorizationNeeded: 'You need to sign in to Microsoft to search:',
      authorize: 'Sign in to Microsoft and search groups',
      query: 'Group name starts with',
      allClasses: 'Find all class groups',
      allClassesHint: 'Groups named after a class (5A, 1B, …). Class and year are filled in from the name: 5A → Year 9.',
      takeAll: (count: number) => `Apply all ${count} ${byCount(count, 'group', 'groups')}`,
      take: (group: string) => `Apply ${group}`,
      noClassGroup: 'No group named after a class that has not already been entered.',
      noMatch: 'No group starting with this text.',
    },
    refresh: {
      title: 'Import from Entra groups',
      /** `scopes`: the Graph permissions, comma-separated. */
      intro: (scopes: string) => `You will be redirected to Microsoft and allow SchulWahl to read group members with your account (${scopes}). The class lists will be imported and shown to you for review before taking effect.`,
      start: 'Import now',
      groupsFirst: 'Enter and save the groups first.',
    },
    csv: {
      title: 'Upload CSV file',
      /** Followed by the link `template`, a colon and `columns`. */
      columnsOf: 'One row per person with the columns in the',
      template: 'Template',
      columns: 'Email address, first name, surname, class, year, kind (student or teacher), optionally the class teacher’s email address. Separate with semicolons or commas. On first sign-in, each person is recognised by their school email address.',
      file: 'File',
      paste: 'Or paste content',
      import: 'Import',
    },
    batches: {
      title: 'Imports',
      changes: 'Changes',
      /** A refused import's changes column: how many problems it has. */
      problems: (count: number) => `${count} ${byCount(count, 'problem', 'problems')}`,
    },
  },

  /** Import.vue: one import, its changes against the list in force, its problems, and the decision. */
  rosterImport: {
    title: 'Import',
    /** Above a list to take over, while a registration runs: a class new to the lists is not in it. */
    runningRegistrations: 'A registration is running. Anyone new in a class that takes part is in from the moment the list is taken over; a new class takes part in no registration until it is entered in that registration\'s settings.',
    /** When the import was read, and by whom. */
    fetchedBy: (when: string, who: string) => `${when} by ${who}`,
    decided: 'Decided',
    problems: {
      title: 'Problems',
      rejected: 'The list was rejected. Fix the problems in the source and import it again.',
      line: (line: number) => `Line ${line}`,
    },
    warnings: 'Notes',
    changes: {
      title: 'Changes from the current class lists',
      summary: (counts: { added: number, removed: number, changed: number, unchanged: number }) => `${counts.added} new, ${counts.removed} removed, ${counts.changed} changed, ${counts.unchanged} unchanged.`,
      commit: 'Apply',
      discard: 'Discard',
      committed: 'The class lists are now in effect.',
      discarded: 'The import was discarded.',
      added: 'New',
      removed: 'Removed',
      changed: 'Changed',
      kindAndClass: 'Kind, class',
      change: 'Change',
    },
  },

  /** Personen.vue: accounts, the roster person behind each, roles, blocking; every action with a reason. */
  people: {
    roles: 'Roles',
    accounts: {
      title: 'Accounts',
      filter: 'Name or email',
      unboundOnly: 'only unlinked',
      apply: 'Filter',
      none: 'No accounts found.',
      lastSignIn: 'Last signed in',
      person: 'Person',
      blocked: 'blocked',
      unbound: 'Not linked',
      notInRoster: 'Not in the current class lists',
    },
    /** The buttons in an account's row, by the action they prepare. */
    open: {
      bind: 'Link',
      grant: 'Role',
      block: 'Block',
      unblock: 'Unblock',
    },
    /** The heading of the form an action is prepared in, with the account's name. */
    title: {
      bind: (name: string) => `Link ${name} to a person`,
      block: (name: string) => `Block ${name}`,
      unblock: (name: string) => `Unblock ${name}`,
      grant: (name: string) => `Grant ${name} a role`,
    },
    personSearch: 'Person from the class lists',
    personSearchPlaceholder: 'Name, class or email',
    noPerson: 'No person found.',
    /** After a person found for binding whose current account the binding releases. */
    currentAccount: (account: string) => `currently account “${account}”, which will be unlinked`,
    /** The form's submit button, by action. */
    submit: {
      bind: 'Link',
      block: 'Block',
      unblock: 'Unblock',
      grant: 'Grant role',
    },
    grants: {
      none: 'No one has a special role.',
      granted: 'Granted',
      /** When the role was granted, and by whom. */
      grantedBy: (when: string, who: string) => `${when} by ${who}`,
      revoke: 'Revoke',
      /** The revocation form's heading: the person and the role. */
      revokeTitle: (name: string, role: string) => `${name}: revoke ${role}`,
    },
  },

  /** Klassen.vue: the classes and their class teachers. */
  categories: {
    editorsOnly: 'Categories are kept by the administration and the organisation.',
    intro: 'The categories apply to all of the school\'s registrations. An activity can belong to several; a rule of a registration asks for at least so many activities or minutes from one category. A category in use can only be renamed.',
    none: 'No categories yet.',
    name: 'Name',
    usedBy: 'Used by',
    usage: (items: number, rules: number) => `${items} ${byCount(items, 'activity', 'activities')} · ${rules} ${byCount(rules, 'rule', 'rules')}`,
    rename: 'Rename',
    renameOf: (name: string) => `Rename ${name}`,
    removeOf: (name: string) => `Remove ${name}`,
    add: 'Add category',
    newName: 'New category',
    added: 'Category added.',
    renamed: 'Category renamed.',
    removed: 'Category removed.',
  },

  classTeachers: {
    saved: 'Class teachers saved.',
    /** A class teacher the roster names, in the table. */
    byRoster: (name: string) => `${name} (from class list)`,
    editorsOnly: 'The administration and organisation assign class teachers.',
    intro: 'The class teacher sees who in the class has registered and, after publication, places those still short of time. If named in the class list (class_teacher_email column), they are also the class teacher here.',
    noClasses: 'There are no class lists with classes yet.',
    classTeacher: 'Class teacher',
    assign: 'Link',
    assignTo: (className: string) => `Assign class teacher for ${className}`,
    of: (className: string) => `Class teacher for ${className}`,
    removeTeacher: (name: string) => `Remove ${name}`,
    addTeacher: 'Add teacher',
    addPerson: (name: string) => `Add ${name}`,
    /** The import of a teacher list on the class-teachers page. */
    csv: {
      title: 'From a CSV file',
      intro: 'One row per teacher: the e-mail address, the abbreviation and the class they are class teacher of (two rows for two classes). A list from the school\'s administration software with the columns “Address Email”, “Name” and “Kv Von” is read just the same; other columns are left out. For every class in the file, its class teachers are then exactly those of the file; what the class list names stays alongside.',
      template: 'Template as of today',
      file: 'File',
      paste: 'or paste the content here',
      check: 'Check',
      apply: 'Apply',
      ignored: (columns: string) => `Not read: ${columns}`,
      problems: 'These rows are skipped, the others applied:',
      fileProblems: 'The file cannot be read:',
      line: (line: number) => `Line ${line}`,
      shortNames: 'Abbreviations',
      classes: 'Class teachers',
      before: 'before',
      after: 'new',
      none: '–',
      nothing: 'The file changes nothing.',
      withShortName: (name: string, shortName: string) => `${name} (${shortName})`,
      applied: (shortNames: number, classes: number, skipped: number) => `Applied: ${shortNames} abbreviations, ${classes} classes changed${skipped === 0 ? '' : `; ${skipped} ${byCount(skipped, 'row', 'rows')} skipped`}.`,
    },
  },

  /** Zeiten.vue: the school's period grid. */
  periods: {
    adminsOnly: 'The school administration changes the timetable.',
    intro: 'The school periods teachers use to specify their sessions (“from period 2, lasting 2 periods”). Sessions at other times, such as trips, are given by clock time.',
    period: 'Period',
    starts: 'Start',
    ends: 'End',
    startsOf: (period: number) => `Start of period ${period}`,
    endsOf: (period: number) => `End of period ${period}`,
    add: 'Add period',
    removeLast: 'Remove last',
    saved: 'Timetable saved.',
  },

  /** Mailvorlagen.vue: the texts of the mails a campaign sends; their defaults are the group `mail`, a school's own texts are stored. */
  mailTemplates: {
    editorsOnly: 'The administration and organisation change the email templates.',
    /** Before the link to the mails page, which took the sending over. */
    queueLink: 'Sending, what waits and what was sent are on the page',
    intro: 'The emails a registration sends. SchulWahl fills placeholders such as {{first_name}} when sending; click one to insert it.',
    mailOff: 'Sending email is not configured on this server: emails will wait until it is.',
    saved: 'Template saved.',
    testQueued: 'A test email to your address is queued.',
    /** Followed by a colon and the template's placeholders. */
    placeholders: 'Placeholders',
    sendTest: 'Test email to me',
    /** The form of a template, by the mail's kind. */
    editing: (kind: string) => `Edit ${kind}`,
    subject: 'Subject',
    body: 'Body',
    /** Beside a template's name: whether the school saved a text of its own or the default applies. */
    customText: 'School’s own text',
    defaultText: 'Default text',
    reset: 'Reset',
    resetConfirm: 'Delete the school’s own text? The default text will apply again afterwards.',
    resetDone: 'Template reset. The default text applies again.',
    /** A saved text in a language other than the school's; the language as labels.locale names it. */
    otherLanguage: (language: string) => `This text was written for “${language}”. The school now uses another language: translate it or reset it.`,
    placeholderHint: 'Clicking a placeholder inserts it where the cursor last was: in the subject or body.',
    /** The outbox's pace and queue (GET /api/admin/mail/status), and pausing it. */
    sending: {
      heading: 'Sending',
      pace: (perHour: number) => `SchulWahl sends at most ${perHour} ${byCount(perHour, 'email', 'emails')} an hour, one after the other: personal ones first (a confirmation, a changed allocation, the test email), then those to teachers, and those to students last.`,
      pauseHint: 'If an email has a mistake, pause sending: what is waiting stays until you resume it.',
      paused: 'Sending is paused. Emails wait until you resume it.',
      none: 'No email is waiting.',
      waiting: (personal: number, staff: number, students: number) => {
        const total = personal + staff + students
        return `${total} ${byCount(total, 'email', 'emails')} waiting: ${personal} personal, ${staff} to teachers, ${students} to students.`
      },
      /** The time as feedback.ts formatWhen writes it. */
      expectedEnd: (when: string) => `At this pace the last one should be sent by ${when}.`,
      pause: 'Pause sending',
      resume: 'Resume sending',
      pausedDone: 'Sending paused.',
      resumedDone: 'Sending resumed.',
    },
    /** What each placeholder stands for (apps/api/services/mail-templates.ts PLACEHOLDERS), listed beside it while editing. */
    placeholder: {
      first_name: 'First name of the person receiving the email',
      name: 'Full name of the person receiving the email',
      campaign: 'Registration name, e.g. Project week 2027',
      link: 'Link to the relevant page in SchulWahl',
      deadline: 'End of the registration period or late registration, with date and time',
      project_days: 'The project days',
      class_name: 'The class, e.g. 5A',
      window: 'What has ended: the registration period or late registration',
      list: 'The affected students, one line per person',
      programme: 'The allocation: each activity with day, time and cost, followed by what is still missing',
      swap_period: 'The swap period with start and end; blank if there is none',
      activity: 'Activity title',
      wish_count: 'How many students chose the activity',
      minimum: 'Activity minimum',
      changed_by: 'Who changed the allocation: the class teacher or the organisation',
      change: 'What changed in the allocation',
    },
    /** The values the test mail fills in, so that every placeholder shows filled. */
    sample: {
      first_name: 'Maria',
      name: 'Maria Example',
      campaign: 'Project week 2027',
      link: 'https://wahl.example.org/wahlen/…',
      deadline: 'Mon, 08/03/2027, 20:00',
      project_days: 'Mon, 21/06/2027, Tue, 22/06/2027',
      class_name: '5A',
      window: 'Registration period',
      list: '- Maria Example\n- Max Example',
      programme: 'Mon, 21/06: 3. Climbing (08:30 – 12:15)\nTue, 22/06: 7. Vienna (class)',
      swap_period: 'Mon, 05/07/2027, 08:00 to Mon, 12/07/2027, 20:00',
      activity: 'Pottery',
      wish_count: '3',
      minimum: '8',
      changed_by: 'your class teacher',
      change: 'new: Mon, 21/06: 5. Pottery (08:30 – 12:15)',
    },
  },

  /** Aufbewahrung.vue: the school years' records and the purge of one. */
  retention: {
    adminsOnly: 'Retention is reserved for the school administration; the read-only role can view it.',
    intro: 'Project week data is kept until one year after the end of its school year. You can then delete it here, with a reason; nothing is deleted automatically. Save the allocation and cost list as Excel first in case the accounts department needs them. Deletion is permanent.',
    purged: 'The school year’s data has been deleted.',
    years: 'School years',
    none: 'No data yet.',
    /** The columns of the years' table, besides the school year. */
    campaigns: 'Registrations',
    batches: 'Imports',
    classTeachers: 'Class teachers',
    retainedUntil: 'Retained until',
    expired: 'expired',
    purge: {
      title: 'Delete school year',
      /** After a school year that cannot be purged yet, in the list to choose from. */
      stillRetained: 'Retention period still running',
      notArchived: 'a registration is not closed',
      confirm: 'Enter the school year again to confirm',
      submit: 'Delete permanently',
      removed: 'Deleted',
    },
  },

  /** The workbooks the API writes (apps/api/lib/xlsx.ts): sheets, the columns the pages do not name, cell values. */
  workbook: {
    sheet: {
      missing: 'Registration status',
      items: 'Activities',
      sessions: 'Sessions',
      attendance: 'Attendance',
      students: 'Students',
      participants: 'Participants',
      deficits: 'Missing minutes',
      changes: 'Changes',
      planning: 'Teachers by day',
      rules: 'Missing rules',
    },
    column: {
      window: 'Period',
      savedAt: 'Last saved',
      mails: 'Emails',
      title: 'Title',
      description: 'Description',
      location: 'Location',
      minParticipants: 'Minimum',
      cancellableBelowMinimum: 'May be cancelled if the minimum is not reached',
      fixedClasses: 'Whole classes',
      grades: 'Years',
      classes: 'Classes',
      fee: 'Cost (€)',
      feeNote: 'Cost: what for',
      minutes: 'Minutes',
      starts: 'Start',
      ends: 'End',
      credits: 'Credited (day: minutes)',
      from: 'From',
      until: 'Until',
      attendance: 'Attendance',
      note: 'Note',
      deficit: 'Missing minutes',
      kind: 'Kind',
      wish: 'Choice',
      assigned: 'Placed',
      fixed: 'Whole classes',
      minimum: 'Minimum',
      cancelled: 'Cancelled',
      when: 'When',
      left: 'No longer',
      to: 'New',
      forced: 'Anyway',
      by: 'By',
      availability: 'Availability',
      leads: 'Leads',
      accompanies: 'Accompanies',
      rule: 'Rule',
      reached: 'Reached',
      missing: 'Missing',
      categories: 'Categories',
    },
    yes: 'yes',
    no: 'no',
    /** How a student came to an item, in brackets after it in the day's cell. */
    place: {
      wish: (rank: number | null) => `choice ${rank}`,
      fallback: 'Remaining place',
      fixed: 'Class',
    },
    /** The source of a participant's place (school-core ASSIGNMENT_SOURCES), as the participants' sheet names it. */
    source: {
      fixed: 'Class activity',
      direct: 'Placed directly',
      wish: 'Choice',
      fallback: 'Remaining place',
      swap: 'Swap',
      manual: 'By hand',
    },
  },

  /** The names of the files the server sends for download; a school year arrives as "2026-27". */
  files: {
    catalogue: (schoolYear: string) => `catalogue-${schoolYear}.xlsx`,
    missing: (schoolYear: string) => `registration-status-${schoolYear}.xlsx`,
    assignments: (schoolYear: string) => `allocation-${schoolYear}.xlsx`,
    run: (seq: number) => `allocation-calculation-${seq}.xlsx`,
    attendance: (schoolYear: string) => `attendance-${schoolYear}.xlsx`,
    classAttendance: (className: string, schoolYear: string) => `attendance-${className.toLowerCase()}-${schoolYear}.xlsx`,
    planning: (schoolYear: string) => `teachers-${schoolYear}.xlsx`,
    rosterTemplate: 'schulwahl-class-lists.csv',
    teacherListTemplate: 'schulwahl-teachers.csv',
    availabilityTemplate: 'schulwahl-availability.csv',
  },

  /**
   * The values the server fills into a notice's placeholders: the lines of a
   * student's programme, who changed a place and what changed. The texts
   * around them are the mail templates: the defaults in `mail`, or what the
   * school saved.
   */
  notices: {
    programme: {
      /** After an item the student has with their class, in brackets. */
      fixed: 'Class',
      /** The fee of an item, its amount already formatted. */
      fee: (amount: string) => `Cost: €${amount}`,
      /** The last line when minutes are still missing: the days with their minutes. */
      missing: (days: string) => `Still without a place: ${days} – your class teacher will place you.`,
    },
    /** The swap window: "Mon, 28/06/2027, 08:00 to Wed, 30/06/2027, 18:00". */
    swapWindow: (from: string, until: string) => `${from} to ${until}`,
    /** Who changed a student's place, as the sentence "… changed by {{changed_by}}" needs it. */
    changedBy: {
      classTeacher: 'your class teacher',
      organizer: 'the organisation',
      teacher: 'a teacher of the activity',
    },
    teacherChange: {
      placed: 'Placed directly by a teacher of the activity',
      removed: 'Removed by a teacher of the activity',
      takenOut: 'Does not take part in the class activity',
      returned: 'Back in the class activity',
    },
    /** What a change by hand did. */
    change: {
      left: (items: string) => `no longer ${items}`,
      entered: (item: string) => `new ${item}`,
      replaced: (left: string, item: string) => `instead of ${left}, now ${item}`,
    },
  },

  /**
   * The mail templates' default texts, by kind (packages/api-contracts/src/mail.ts
   * MAIL_KINDS): what a notice says until an organizer saves a text of the
   * school's own (Mailvorlagen.vue), which the database then keeps with the
   * language it was written in. The placeholders in double braces are the
   * kind's (apps/api/services/mail-templates.ts PLACEHOLDERS), filled when
   * the notice is written.
   */
  mail: {
    choice_invitation: {
      subject: '{{campaign}}: submit choices by {{deadline}}',
      body: 'Hello {{first_name}},\n\nRegistration for {{campaign}} ({{project_days}}) is open. Please submit your choices by {{deadline}}; sign in with your school account:\n\n{{link}}\n\nWhen you register during the registration period makes no difference to the allocation, and you can still change your choices until {{deadline}}. If your whole class takes part in an activity, you only choose for the remaining time.\n\nEnjoy choosing!',
    },
    choice_reminder: {
      subject: 'Reminder: choices for {{campaign}} by {{deadline}}',
      body: 'Hello {{first_name}},\n\nYour choices for {{campaign}} are not complete yet. Please submit them by {{deadline}}:\n\n{{link}}\n\nHave you just done this? Then simply ignore this email.',
    },
    grace_invitation: {
      subject: 'Late registration: choices for {{campaign}} by {{deadline}}',
      body: 'Hello {{first_name}},\n\nThe registration period for {{campaign}} has ended, and your choices are still missing or incomplete. You can submit them until {{deadline}}:\n\n{{link}}\n\nLate registration choices are considered after the others. Anyone who has not submitted choices by then gets remaining places with no cost.',
    },
    grace_reminder: {
      subject: 'Final reminder: choices for {{campaign}} by {{deadline}}',
      body: 'Hello {{first_name}},\n\nLate registration for {{campaign}} ends on {{deadline}}. Your choices are not complete yet. Please complete them by then:\n\n{{link}}',
    },
    missed_deadline: {
      subject: '{{campaign}}: registration period over – choices incomplete',
      body: 'Hello {{first_name}},\n\nRegistration for {{campaign}} has ended, and your choices are not complete. You will therefore get remaining places with no cost, or your class teacher will place you. You can see your allocation here once it is published:\n\n{{link}}',
    },
    class_missing: {
      subject: '{{campaign}}: missing choices in {{class_name}} ({{window}})',
      body: 'Hello {{first_name}},\n\nThe following choices are still missing from your class {{class_name}} for {{campaign}} ({{window}}):\n\n{{list}}\n\nPlease remind these students. You can see the class’s registration status here:\n\n{{link}}',
    },
    result_published: {
      subject: '{{campaign}}: your allocation',
      body: 'Hello {{first_name}},\n\nThe allocation for {{campaign}} is ready. This is your programme:\n\n{{programme}}\n\n{{#if swap_period}}If you would like to swap: during the swap period, {{swap_period}}, you can move to an activity with open places.\n\n{{/if}}You can see all the details and how your allocation was made here:\n\n{{link}}',
    },
    class_unplaced: {
      subject: '{{campaign}}: not everyone in {{class_name}} placed yet',
      body: 'Hello {{first_name}},\n\nFor {{campaign}}, not everyone in your class {{class_name}} has been placed for every day yet:\n\n{{list}}\n\nPlease place them in activities with open places. You can see the class’s registration status here:\n\n{{link}}',
    },
    item_cancelled: {
      subject: '{{campaign}}: {{activity}} cancelled',
      body: 'Hello {{first_name}},\n\nYour activity “{{activity}}” for {{campaign}} did not reach its minimum of {{minimum}} ({{wish_count}} choices) and is therefore cancelled. Those who chose it have been placed according to their other choices.\n\n{{link}}',
    },
    swap_confirmed: {
      subject: '{{campaign}}: your swap',
      body: 'Hello {{first_name}},\n\nYour swap for {{campaign}} is recorded. This is your programme now:\n\n{{programme}}\n\nYou can see all the details here:\n\n{{link}}',
    },
    assignment_changed: {
      subject: '{{campaign}}: your allocation has changed',
      body: 'Hello {{first_name}},\n\nYour allocation for {{campaign}} was changed by {{changed_by}}: {{change}}\n\nThis is your programme now:\n\n{{programme}}\n\nYou can see all the details here:\n\n{{link}}',
    },
  },
}
