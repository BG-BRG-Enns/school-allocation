# SchulWahl — Identity and roles

Status: proposal · 2026-10-27 · Repo-ready: names no school-specific system.

## 1. The one assumption

Every student and every teacher has a **Microsoft Entra ID account in the school's tenant**, and the
school maintains **Entra groups for its classes**. SchulWahl relies on nothing else. There is no local
password, no other identity provider, and no connection to a school administration system.

## 2. Sign-in

- OIDC authorization-code flow, single tenant, confidential client.
- `state` and `nonce` are checked; the ID token's `tid` must equal the configured tenant; `oid` must
  be a GUID. Scopes: `openid profile email`. The access token is not used or kept.
- The session is a sealed cookie with an 8-hour absolute lifetime. The person's status (roster
  membership, roles, blocked) is re-read from the database on every request, so a disabled or
  removed person loses access at once, even though Entra is not asked again until the next sign-in.
- No app roles are required in Entra. Optionally the school sets "assignment required" on the app
  registration and assigns the student and teacher groups, as a second line of defence.

## 3. Person key

The durable key is **`(tid, oid)`**. Never `sub` (pairwise per app), never the e-mail address, never
the display name. A person's e-mail, UPN and name may change; the key does not.

## 4. From roster to person

The roster (who may take part, in which class) is imported into frozen batches; see
`data-sources.md`. Two sources, same result:

| Source | How the login is linked | Notes |
| ------ | ----------------------- | ----- |
| **Entra groups** (Microsoft Graph) | The import already carries each member's `id`, which is the `oid`. The person is **pre-provisioned**; the first sign-in finds them by `(tid, oid)` | No matching step at all |
| **CSV upload** | The CSV carries the school e-mail or UPN. At the first verified sign-in, an exact, case-insensitive match on the token's `preferred_username` or `email` binds `(tid, oid)` **once** | After binding, the key is `(tid, oid)`; a later e-mail change does not matter |

Rules for both:

- No fuzzy or name-based matching, ever. The address match binds only when exactly one unbound
  person of the roster in force carries the address; two candidates bind nobody.
- A sign-in without a roster match lands in a "not assigned" state (the account page says so), sees no
  campaign, and appears in the administrator's list of accounts without a person. The administrator
  binds it to a person of the roster in force, with a reason, audited.
- A roster entry whose person changed accounts (new `oid`) is re-attached by an administrator,
  audited. The old binding is closed, not deleted; so is the account's binding to another person, if
  it had one.
- A bound person who is missing from the roster in force keeps the binding and is shown as "not in
  the current roster"; they take part in nothing until a batch lists them again, and see only the
  campaigns whose frozen roster lists them as a student. A role granted in the app reads on.
- The school ID number of the administration system is **not stored**. SchulWahl does not need it.

## 5. Kind and roles

| Layer | Source | Meaning |
| ----- | ------ | ------- |
| **Kind** (`student` / `teacher`) | The roster: the administrator marks each imported group (or CSV) as students or teachers | A person in both sets is refused with an error, never silently resolved |
| **Taking part** | The campaign's list of classes (D-21), applied to the roster it goes by: the batch frozen at its close, else the one in force | Decides who sees a campaign and may choose in it; an item's own `eligible_grades` / `eligible_classes` narrow further |
| **Privileged roles** `campaign_organizer`, `school_admin`, `read_only_auditor` | Granted in the app by a `school_admin`, audited, optionally scoped to a campaign | Never derived from Entra |
| **Bootstrap** | Configuration lists the UPNs or `oid`s of the first administrators | Applied once per account, at the first sign-in that finds it listed. An administration revoked in the app stays revoked, whatever the list says; another administrator grants it again |
| **Class teacher (KV)** | Assigned per class and school year in the app by an organizer or admin, or taken from a CSV column | Base data of the school year, the same for every campaign of it: a campaign's class pages, placements and attendance open to the class teachers of its school year (the year of the roster its students come from), not to a later year's teacher of a class of the same name. Also a teacher of the roster in force |

### The view as a teacher

Someone who holds a privileged role and is a teacher of the roster in force may lay the role down for a browser tab, to see the app as the teachers see it (the school's feedback of 2026-11-10: the organization could not tell how a registration looks to them). The tab sends `x-view-as: teacher` with every request, and the guard then hands the handlers the same caller without roles (`lib/auth.ts` `viewOf`, `inView`): every route answers as it would the teacher, so the pages are a teacher's because the answers are. What the person does in the view they do as the teacher they are. A request may only lay roles down, never take one up; the header does nothing without a session, any other value is refused with 400 wherever the roles are read (a sign-out reads none and ends the session whatever the header says), nothing is stored on the server and nothing is audited, since no privileged act happens. The tab keeps the view in `sessionStorage`, so other tabs keep their roles; a sign-out ends it. A download is a plain link without the header and is answered by the roles the account holds, which is never more than the person may have. Not offered to an account the roster does not list as a teacher, and it is nobody else's view: seeing a registration as one particular colleague was declined.

### Rights matrix

`S` student, `T` teacher, `KV` class teacher of that class, `O` organizer, `A` school admin, `R`
read-only auditor. "own" = own activity or own record.

| Action | S | T | KV | O | A | R |
| ------ | - | - | -- | - | - | - |
| See open campaign and eligible items | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Submit or change own ranked choices while the window is open | ✓ | – | – | – | – | – |
| Propose an activity | – | ✓ | ✓ | ✓ | ✓ | – |
| See activities others have submitted (their drafts and withdrawn ones: O and A alone) | – | if the registration says so | if the registration says so | ✓ | ✓ | – |
| Edit an activity before publication | – | own | own | ✓ | ✓ | – |
| Approve or publish the catalogue; open and close a campaign | – | – | – | ✓ | ✓ | – |
| Change an activity after the window opened (audited, affected students notified) | – | – | – | ✓ | ✓ | – |
| Enter choices on behalf of a student (audited, reason required) | – | – | – | ✓ | ✓ | – |
| Exempt a student from a fixed class activity (audited, reason required) | – | – | – | ✓ | ✓ | – |
| Run allocation, review, publish | – | – | – | ✓ | ✓ | – |
| Move into an activity with free places during the swap window | ✓ | – | – | – | – | – |
| Place a student of the class who is short of minutes into a gap (audited, reason required) | – | – | own class | ✓ | ✓ | – |
| Manual reassignment after publication (audited, reason required; a full item or a minimum overridable, recorded) | – | – | – | ✓ | ✓ | – |
| See the participant list of an activity (after publication) | – | own | own class | ✓ | ✓ | ✓ |
| See individual rankings | – | – | – | ✓ | ✓ | ✓ |
| See fees per participant (for accounting) | – | own | – | ✓ | ✓ | ✓ |
| Record project-week attendance | – | – | own class | ✓ | ✓ | – |
| Record WPF participation and attendance | – | – | – | – | ✓ | – |
| Import roster; correct bindings and classes; assign class teachers | – | – | – | – | ✓ | – |
| Grant privileged roles | – | – | – | – | ✓ | – |
| Approve WPF rule versions | – | – | – | – | ✓ | – |
| Read and export the audit log | – | – | – | own campaign | ✓ | ✓ |

Reads are authorized per request. Status codes: 401 no session, 403 wrong role, 404 out of scope,
409 lifecycle refusal with its code.

## 6. Lifecycle

| Event | Effect |
| ----- | ------ |
| New student (appears in a newer batch) | In from that batch when their class takes part; a class new to the lists takes part in no campaign until the organizer enters it; pre-provisioned (Graph) or bound at first sign-in (CSV) |
| Class change between batches | While the campaign goes by the lists in force (until its close): taking part re-evaluated by the new class; existing choices flagged for organizer review, not deleted. A closed campaign keeps the batch frozen at its close, so nothing moves |
| Student leaves (missing from the newest batch) | Out on the next request; choices and assignments kept and marked as withdrawn |
| Account disabled in Entra | No new sign-in; the existing session ends at the latest after 8 h, and earlier if an admin blocks the person |
| Name, e-mail or UPN change | No effect: the key is `(tid, oid)` |
| New `oid` for the same person (account recreated) | Admin re-attaches the roster entry, audited |

**Fail closed:** if Graph is unreachable, the last batch stays in force and its age is shown. If Entra
is unreachable, nobody signs in; organizers may extend the window (audited). There is no bypass.

## 7. Entra setup a school needs

1. One app registration: single tenant, one redirect URI, a client secret or certificate, scopes
   `openid profile email`.
2. For roster import from groups: Microsoft Graph permission to read the chosen groups' members (see
   `data-sources.md` §3 for the delegated vs application choice). CSV-only schools need no Graph
   permission.
3. Nothing else: no mail permissions, no directory write, no app roles.
