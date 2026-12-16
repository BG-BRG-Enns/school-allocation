# SchulWahl — Glossary

Status: approved by the project lead on 2026-10-30 (S6d). Every word of the interface follows it: the
catalogue in `packages/messages` (`de.ts` is the source, `en.ts` and `de-formal.ts` translate it), the
mail defaults and the handbooks. A new string uses these words; a new concept gets a row here first.

## Rules

- **Address.** `de` says **du** to everyone: students, teachers and staff, as colleagues at an
  Austrian AHS do. `de-formal` says **Sie** to staff and du to students; it differs from `de` in
  address only. `en` says "you", in British English (catalogue, programme, organisation), as its
  dates and numbers are formatted for `en-GB`. Words both students and staff read (the sign-in
  page, the account page, the errors) are phrased without address in `de-formal` ("Bitte
  einloggen."), so neither group is addressed wrongly.
- **Gender.** Persons take the asterisk: **Schüler\*innen**, **Teilnehmer\*innen**, singular
  **Schüler\*in** where a column or label needs it. A sentence about one student is rephrased
  rather than written as "der\*die Schüler\*in" ("Wer eingeteilt wurde, bekommt Bescheid"). Neutral
  nouns are preferred where they exist: Lehrkraft, Person, Administration, Organisation.
  **Klassenvorstand** stays: it is the function's name in Austrian school law, like
  Administration and Organisation.
- **Austrian school words** in both German variants: Klassenvorstand (KV), Schulstufe, Einheit,
  Stundenraster. A Germany-German variant is not part of v1.
- **Plain words, not the specification's.** No Lauf, Seed, Limit, Solver, Stufe (for a level of
  the objective), Fenster, Durchgang, Ersatzplatz, Personenliste, Stammdaten, händisch, erzwungen,
  "fix" for classes, and no sentence that reads like a contract. An error says what happened and
  what to do next. The technical detail, where an administrator needs it, follows after a colon.
- **Short sentences.** One thought per sentence; a semicolon only where the second half depends on
  the first.

## Decisions

| # | Question | Decision |
| - | -------- | -------- |
| Q1 | What a campaign is called | **Anmeldung** ("Anmeldung zur Projektwoche 2027", the list "Anmeldungen"). Where one campaign is meant, its own name. "Wahl" is kept for WPF (W1). Students *melden sich an* by giving their Wünsche. |
| Q2 | The result of the allocation | **Einteilung** for what students and teachers see ("Meine Einteilung", "Einteilung als Excel", "Einteilung veröffentlicht") and for every change after publication. **Zuteilung** only for the organizer's computation ("Zuteilung berechnen", "Zuteilung in Prüfung", the page Zuteilung). |
| Q3 | Gender form | The asterisk, everywhere (see Rules). |
| Q4 | Teachers | **Lehrkraft**, **Lehrkräfte**. |
| Q5 | A period of the timetable | **Einheit** ("ab der 2. Einheit, 2 Einheiten"), "2. EH" where space is short. |
| Q6 | The fee | **Kosten** ("Kosten: 25 €", "ohne Kosten"). |
| Q7 | Where the roster lives | **Klassenlisten** (the page, and "in den Klassenlisten"; one class's list is its Klassenliste). |
| — | Signing in, since Anmeldung is the campaign | **einloggen**: "Einloggen", "Ausloggen", "zuletzt eingeloggt". |

## Terms

| Concept (code) | `de` | `en` | Note |
| -------------- | ---- | ---- | ---- |
| campaign | Anmeldung, Anmeldungen | registration | Q1 |
| campaign states | In Vorbereitung · Angebote werden gesammelt · Katalog veröffentlicht · Anmeldung läuft · Nachfrist · Anmeldung beendet · Zuteilung wird berechnet · Zuteilung in Prüfung · Einteilung veröffentlicht · Abgeschlossen | in preparation · collecting activities · catalogue published · registration open · late registration · registration closed · allocating · allocation in review · allocation published · archived | Q2; English has one word, allocation |
| item | Aktivität | activity | "Angebot" only in "Angebote werden gesammelt" |
| class activity (D-24) | Klassenaktivität; "für die ganze 5A"; "Ganze Klassen, die fix teilnehmen (sie wählen für diese Zeit nichts)" | class activity; "whole class 5A" | |
| extra places of a class activity | "für die ganze 5A, dazu 6 freie Plätze" | "whole class 5A, plus 6 open places" | |
| places | Plätze; in the activity form "Maximale Anzahl an Teilnehmer*innen" | places; in the activity form "Maximum number of participants" | |
| activity of its teachers alone (no places, no class) | "nur Lehrkräfte"; "nur für Lehrkräfte" | "teachers only"; "for teachers only" | a supervision, a duty; not in the catalogue |
| minimum | Mindestzahl; in the activity form "Minimale Anzahl an Teilnehmer*innen" | minimum; in the activity form "Minimum number of participants" | the short word in tables, workbooks, the allocation and mails |
| cancellable below minimum | "Darf ausfallen, wenn die minimale Anzahl an Teilnehmer*innen bei der Zuteilung nicht erreicht wird (keine Stornogebühren oder Ähnliches)" | "May be cancelled if the allocation does not reach the minimum number of participants (no cancellation fees or similar)" | |
| fee | Kosten | cost | Q6 |
| session | Termin | session | |
| period | Einheit, "2. EH" | period, "P2" | Q5 |
| period grid | Stundenraster | timetable | |
| session input mode | "Angabe in" (Einheiten / Uhrzeit) | "Given in" (periods / clock time) | |
| credited minutes | angerechnete Minuten; "die Zeit im Anwesenheitsrahmen" | credited minutes; "the time inside the attendance frame" | a session's clock minutes inside the day's window, breaks included; derived, never entered; the teacher pages do not name them |
| time group (D-05) | Zeitblock; "Wünsche je Zeitblock" | time block | |
| wish, ranking | Wunsch, Wünsche; Wünsche abgeben | choice, choices | |
| choice window | Anmeldezeitraum | registration period | |
| grace week | Nachfrist | late registration | |
| swap window | Tauschzeit | swap period | |
| demand view | Plätze und Bedarf | places and demand | per project day a table, the grades as rows, the day's cells as columns |
| attendance frame (`Frame`, `campaign_day`) | Anwesenheitsrahmen; "2.–6. EH"; "kein Rahmen"; Anwesenheitszeit (teachers) | attendance frame; "no frame"; attendance time (teachers) | the periods in which every student takes part in an activity or is at school on a project day; from its first period's start to its last's end it is the day's window, without one the grid's first period to its last; sessions credit inside it, and the demand counts a framed day per period |
| minimum length of an activity (`campaign_day.min_activity_minutes`) | Mindestlänge einer Aktivität; "Bitte verlängere die Aktivität am … um … Minuten" | minimum length of an activity; "Please lengthen the activity on … by … minutes" | per project day, in credited minutes: what an activity must credit on each day it credits more than 0 on, over all its sessions, or it is refused; no exemption for a night away; teachers-only activities are exempt |
| extra (school-core `isExtra`) | Zusatzangebot; "Zusatzangebot: Anmeldung bei der Lehrkraft" | extra; "Extra: sign up with the teacher" | an activity wholly outside the window on every day: credits nothing, never ranked or assigned by the run, its teachers place students directly |
| demand cell | Feld (einer Einheit oder eines Tags, je Schulstufe) | cell | a period of the frame, or the day's window, for one grade |
| shared places (school-core `poolPlaces`) | "Plätze, die mehreren Schulstufen offenstehen, zählen nur einmal, dort, wo sie am meisten fehlen" | "Places open to several years count once, where they are missing most" | what a grade is offered in a cell: the places of the activities touching it, shared over its classes all at once by their need, each place counted once |
| others' submitted activities (`teachers_see_proposed`) | "Lehrkräfte sehen auch die eingereichten Aktivitäten der anderen" | "Teachers also see the activities others have submitted" | a switch of the registration, off by default; drafts and withdrawn activities stay their own people's |
| offer gate (`lock_new_offers`) | Sperre; "Neue Angebote sperren, sobald das Ziel erreicht ist"; "hilft bei"; "genug Plätze" | lock new offers; "helps with"; "enough places" | a teacher's submission is refused when every cell it serves has reached the target; never an organizer's, never a class activity |
| first submission | Eingereicht am | Submitted on | the first time an activity was submitted; a return and a resubmission keep it |
| review page | Eingereichte Aktivitäten prüfen; "3 von 12"; Überspringen | Review submissions; "3 of 12"; Skip | the submitted activities one after the other, by the first submission |
| class conflict | "Eine Klasse kann zur selben Zeit nur in einer Klassenaktivität sein." | "A class can be in one class activity at a time." | two class activities naming one class with overlapping sessions |
| kept from an activity | "Niemand kann diese Aktivität wählen"; "für niemanden wählbar"; "für die 6. Schulstufe nicht wählbar" | "Nobody can choose this activity"; "nobody can choose it"; "not for Year 6" | a class activity of every class it is open to, or of a grade it names, overlaps it (school-core `blockedBy`); a warning, never a refusal |
| place headroom (`placeHeadroomPercent`) | Ziel; "Plätze über dem Bedarf, in Prozent"; "unter dem Ziel" | target; "extra places to offer (%)"; "short of the target" | the need and 20 % on top by default |
| availability | Verfügbarkeit; verfügbar · nicht verfügbar · nur wenn nötig | availability; available · unavailable · if needed | no reason is ever asked |
| lead, companions | Leitung, leitet; Begleitung, begleitet | lead, leads; companions, accompanies | stored: the creator of a new activity when among its teachers; whoever is added accompanies |
| hand over the lead | "Leitung übergeben an"; "Leitung übergeben" | "Hand the lead over to"; "Hand over the lead" | to a companion; the lead until then stays as a companion |
| companions sought (`catalog_item.companions_wanted`) | Anzahl gewünschter Begleitlehrkräfte (0–8, ohne Leitung); "noch 1 gesucht"; "Begleitung vollständig"; "Begleitung 1 von 2"; Begleitung gesucht; Ich begleite; Austragen | Number of accompanying teachers wanted (0–8, without the lead); "1 still sought"; "Companions complete"; "Companions 1 of 2"; Companions sought; Join as an accompanying teacher; Take me off | how many the lead wants beside them; sought = wanted − companions named; the list per project day a teacher joins from |
| planning overview | Lehrkräfte je Tag; "leitet an keinem Tag etwas" | teachers by day; "leads nothing on any day" | |
| duty to lead (`teacher_detail.lead_duty`) | Leitungspflicht; "keine Leitungspflicht"; "Ohne Leitungspflicht: …" | duty to lead; "no duty to lead" | a mark for the overview alone; from the availability sheet's Leitung column (N: none) or set beside the Kürzel |
| progress during the window | Stand der Anmeldung; "wer sich schon angemeldet hat" | registration status | |
| on-behalf entry | "Für jemanden eintragen" | "Enter for someone" | |
| exemption | Befreiung, befreien; on the activity's page "Nimmt nicht teil", "nimmt doch teil" | exemption, exempt; "Not taking part", "takes part after all" | no reason asked on the activity's page |
| direct placement | "direkt eingeteilt", "direkt einteilen"; "nimmt an Klassenaktivitäten, die sich damit überschneiden, gar nicht teil" | "placed directly", "place"; "takes no part in class activities that overlap this one" | the box of a placement, on by default: out of the whole of every overlapping class activity |
| reclaim | "zurückholen" | "reclaim" | a class activity's teachers, for a student of its classes placed elsewhere |
| overnight | "mit Übernachtung" | "with an overnight stay" | a session over more than one local date |
| allocation run | Berechnung; "Zuteilung berechnen"; "Berechnungen"; "Berechnung als Excel" | calculation; "Calculate allocation" | Q2 |
| seed | Losnummer | draw number | explained once: decides how ties are drawn |
| time limit | Suchaufwand | search effort | a deterministic budget per goal, not elapsed seconds; how long it takes depends on the registration and the server |
| levels L1–L5 | Ziele (in dieser Reihenfolge) | goals (in this order) | each line says what it protects |
| average rank | durchschnittlicher Wunsch | average choice | |
| run status | gültig, vielleicht nicht die beste · keine Einteilung möglich · mit dem Suchaufwand keine gefunden · Fehler in den Daten | valid, maybe not the best · no allocation possible · none found within the search effort · data error | |
| pass (D-20) | Runde ("1. Runde: Anmeldezeitraum, 2. Runde: Nachfrist") | round | |
| fallback place (D-06) | Restplatz | remaining place | "auf einen Restplatz ohne Kosten" |
| deficit | fehlende Minuten | missing minutes | |
| category | Kategorie, Kategorien | category, categories | the school's, one list for every registration; an activity belongs to none, one or several |
| rule (of a registration) | Regel; "Sport: mindestens 1 Aktivität"; "9. Schulstufe, nur 7A" | rule; "Sport: at least 1 activity"; "year 9, only 7A" | only for these; the allocation's hard constraints are Bedingungen (conditions) |
| rule standing | erfüllt; "es fehlt 1 Aktivität"; "1 von 2" | met; "1 activity missing"; "1 of 2" | |
| rule levels | "Schüler\*innen, die nicht alle Regeln erfüllen"; "Fehlende Aktivitäten (Minuten) für Regeln insgesamt" | "students who do not meet all the rules"; "total activities (minutes) missing for rules" | after the missing minutes, before the wishes |
| unplaced students | "Noch nicht vollständig eingeteilt" | "Not fully placed" | Short of minutes on a day or of a rule. |
| the solver | Berechnung (organizers); Rechenmodul (administrators) | calculation service | "Solver" stays in the deploy guide |
| change by hand | von Hand; "Einteilung von Hand ändern" | by hand | |
| change kinds | Tausch · Einteilung durch den Klassenvorstand · Wechsel · Abmeldung | swap · placed by the class teacher · moved · removed | |
| override | "trotzdem"; "Auch wenn die Aktivität voll ist, dann zu wenige bleiben oder eine Regel nicht mehr erfüllt ist (wird vermerkt)" | "anyway" | |
| class teacher | Klassenvorstand (KV), Klassenvorstände | class teacher | |
| grade | Schulstufe | year | |
| roster | Klassenlisten | class lists | Q7 |
| import batch | Import, Importe; Übernehmen; Verwerfen | import; apply; discard | |
| Entra ids | Objekt-ID; Gruppen-ID | object ID; group ID | Entra's own words, administrators only |
| roles | Administration · Organisation · Einsicht | administration · organisation · read-only | |
| account, binding | Konto; zugeordnet | account; linked | |
| signing in | einloggen; Einloggen, Ausloggen | sign in; sign out | |
| button, in the handbooks | Button, Buttons | button, buttons | not Knopf |
| retention purge | Aufbewahrung; "Schuljahr löschen" | retention; "delete school year" | |
| mail templates | E-Mail-Vorlagen | email templates | |
| mail pace, `MAIL_PER_HOUR` | Versand; "höchstens 200 E-Mails pro Stunde" | sending; "at most 200 emails an hour" | |
| pause sending | Versand anhalten, fortsetzen; angehalten | pause, resume sending; paused | |
| mail priority | persönliche E-Mails · an Lehrkräfte · an Schüler\*innen | personal · to teachers · to students | the order they go out in |
| expired mail | nicht mehr gesendet | no longer sent | a reminder whose window ended first |
| attendance | Anwesenheit; anwesend / abwesend / entschuldigt | attendance; present / absent / excused | |
| archive | Abschließen; Abgeschlossen | archive; archived | English says archive, not close: closing is what the registration period does |
| students, participants | Schüler\*innen, Schüler\*in; Teilnehmer\*innen | students; participants | Q3 |
| teachers | Lehrkraft, Lehrkräfte | teacher, teachers | Q4 |
