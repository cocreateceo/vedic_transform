# Journey Domain: shared source, activity registry, completion ledger, curriculum

Date: 2026-09-07
Status: draft for review
Scope: the four data-layer contracts that a 48-day daily planner and a Today
screen will be built on. The planner and the Today screen are NOT in this spec;
they get their own spec once these contracts are approved.

## 1. Why

Three review rounds (external LLM plus in-repo audit, 2026-09-07) converged on
one diagnosis: the app has a strong session engine, a live six-phase journey
model and a six-question onboarding, but nothing that turns them into "what
should this person do today". Today's Practice picks one pillar per day by
round-robin. Onboarding answers other than focus pillars are stored and never
read.

Four gaps in the data layer block any planner:

1. Pillars are the only unit of completion. Meditation and Healing both credit
   `healing-meditation`, so a user who meditates at 7 AM and does Healing at
   9 PM produces one record and the second seal says "already checked in".
2. There is no description of what a person can actually do. Fifteen sessions
   map onto nine pillars through a one-to-one table; six sessions have no
   pillar entry at all; Gratitude and Thoughts route to a journal page.
3. There is no curriculum. Phases recommend two pillars each. Nothing says what
   changes between day 3, day 17 and day 39.
4. Domain data is duplicated between the Next.js app and the Lambdas (phases,
   pillars, journey-day arithmetic in four places), with "keep in sync"
   comments. Adding activities and a curriculum to both copies by hand is how
   drift becomes bugs.

## 2. Product model this spec locks

```
PILLAR        what area of life                 (11, exists)
ACTIVITY      what a person can actually do     (new registry)
CURRICULUM    what they should do on day N      (new, on the 6 existing phases)
DAY PLAN      what THIS person does TODAY       (next spec: planner)
COMPLETION    what they actually did            (new ledger)
```

Rules:

- Pillars are never completion units. Activities are.
- Completion is per occurrence (day + window + activity), not per activity id.
- Curriculum references activity ids, never routes or components.
- An activity describes the curriculum unit; its `destination` describes how
  the app fulfils it. The planner never imports UI code.
- The six phases in `journey-phases.ts` stay exactly as they are. Nothing in
  this spec renames, renumbers or re-ranges them.

## 3. Shared domain source

### 3.1 Location and constraints

New top-level folder `shared/journey-domain/`:

```
shared/journey-domain/
  index.ts            re-exports
  types.ts            PillarSlug, PhaseId, DayWindow, ActivityType, ...
  pillars.ts          moved from src/constants/pillars.ts (data only, no icons)
  phases.ts           moved from src/lib/journey-phases.ts
  journey-day.ts      journeyDayFor(startDate, now) and dateKeyFor(now)
  activities.ts       the activity registry (section 4)
  curriculum.ts       the curriculum table and resolver (section 6)
  *.test.ts           vitest, pure
```

Constraints on every file in the folder:

- Plain TypeScript. No `@/` alias imports, no React, no lucide icons, no
  browser or AWS imports. Relative imports inside the folder only.
- Exports are data, types and pure functions. Nothing reads the clock or the
  environment; callers pass `now`.
- ASCII-only source. A PowerShell rewrite once corrupted a definitions file;
  this folder is read by two build systems and must stay boring.

### 3.2 How each side imports it

- App: add `"@domain/*": ["./shared/journey-domain/*"]` to `tsconfig.json`
  paths and the same alias to `vitest.config.ts`. The `include` glob
  `**/*.ts` already covers the folder.
- Lambdas: relative imports, e.g. `../../shared/journey-domain/phases`. The
  functions folder has no tsconfig; SST bundles each handler with esbuild from
  the repo root, so relative TypeScript imports resolve.
- Vitest: add `shared/**/*.test.ts` to `test.include`.

### 3.3 Spike (first task of the plan)

Before moving anything: create `shared/journey-domain/journey-day.ts`, import
it from `functions/data/checkin.ts` in place of the inline arithmetic, deploy
to the dev stage, and hit the check-in endpoint. If esbuild refuses the
cross-folder import, fall back to a static JSON file under `shared/` consumed
by both sides, and revise section 3.2. Do not proceed to sections 4 to 6
until this spike is green.

### 3.4 Migration of existing duplicates

After the spike, in this order, each its own commit:

1. `journey-day.ts` replaces the arithmetic in `dashboard/page.tsx` (two
   sites), `functions/data/checkin.ts`, `functions/lib/user-context.ts`.
2. `phases.ts` replaces `src/lib/journey-phases.ts` and
   `functions/lib/journey-phases.ts`. The UI-only fields (`tone`,
   `bannerGradient`) stay in a thin `src/lib/journey-phases.ts` that
   re-exports the shared data and adds the Tailwind strings.
3. `pillars.ts` becomes the single source for slug, id, name, sanskritName,
   karmaPointsBase, defaultDurationMinutes. `src/constants/pillars.ts` keeps
   icon, color, bgColor and re-exports the rest. `functions/lib/pillars.ts` is
   deleted.
4. `TransformationFlow` on the homepage derives its list from `pillars.ts`.
   The hand-written list with different names and order goes away.

Journey day semantics are unchanged: `floor((now - startDate) / 86400000) + 1`,
capped at 48 for display, uncapped in the ledger. Date keys stay UTC
`YYYY-MM-DD` to match `checkinDate`. Local-timezone day boundaries are a known
limitation carried forward, not fixed here.

## 4. Activity registry

### 4.1 Type

```ts
export type DayWindow = "morning" | "daytime" | "evening" | "anytime";
export type ActivityType = "guided" | "reflection" | "lifestyle" | "checkin" | "assessment";

export interface JourneyActivity {
  id: ActivityId;               // stable, kebab-case, never reused
  title: string;
  pillar?: PillarSlug;          // the pillar this activity CREDITS (karma, streak, badges)
  type: ActivityType;
  windows: DayWindow[];         // where the planner may place it
  durations: number[];          // minutes, ascending; [0] means untimed
  destination:
    | { kind: "session"; practice: string }     // /sessions?practice=<practice>
    | { kind: "journal"; action: "gratitude" | "intention" }
    | { kind: "route"; href: string }
    | { kind: "inline" };                       // completed from the Today card, no screen
  availableFrom?: { phase?: PhaseId; day?: number }; // registry-level floor; curriculum may raise, never lower
}
```

`pillar` is optional because the Dosha Quiz credits nothing today and that
stays true. Every other existing practice credits a pillar today and the
registry MUST preserve that credit exactly, or karma and streaks change
silently for existing users.

### 4.2 Registry v1

Durations and credits are read from the session definitions on
`feature/guided-practices-v1` and from the bespoke components on `main`.

| id | pillar credited | type | windows | durations | destination |
|---|---|---|---|---|---|
| morning-core | morning-initiation | guided | morning | 6, 12, 20 | session: morning-routine |
| dinacharya | morning-initiation | checkin | morning | 5 | session: dinacharya |
| breath-reset | breathing-meditation | guided | anytime | 3, 6, 10 | session: breathing |
| meditation | healing-meditation | guided | morning, evening | 5, 10, 20 | session: meditation |
| healing | healing-meditation | guided | evening | 5, 10, 20 | session: healing |
| yoga-nidra | healing-meditation | guided | evening | 10, 20, 30 | session: nidra |
| thought-reset | thoughts-intention | reflection | anytime | 3, 5, 10 | session: thought-reset |
| intention | thoughts-intention | reflection | morning | 3 | journal: intention |
| gratitude | gratitude | reflection | evening | 3, 5, 10 | session: gratitude |
| gratitude-journal | gratitude | reflection | evening | 3 | journal: gratitude |
| movement | movement | guided | morning, daytime | 15 | session: movement |
| yoga-flow | movement | guided | morning, daytime | 15 | session: yoga |
| fasting-window | nutrition-fasting | lifestyle | daytime | 0 | session: fasting |
| mindful-meal | nutrition-fasting | lifestyle | daytime | 0 | inline |
| sandhya | sandhya-meditation | guided | morning, evening | 12 | session: sandhya |
| brahman | brahman-connection | guided | evening | 5, 10, 15 | session: brahman |
| mantra | brahman-connection | guided | anytime | 11 | session: mantra |
| manasic-puja | brahman-connection | guided | morning, evening | 5, 10 | session: manasic |
| manifestation | divine-manifestation | reflection | morning, evening | 7 | session: manifestation |
| sleep-prep | sleep-optimization | guided | evening | 10, 20, 30 | session: sleep |
| weekly-reflection | (none) | reflection | evening | 5 | route: /dashboard |
| dosha-quiz | (none) | assessment | anytime | 3 | session: dosha |

`mindful-meal` is the only activity with no existing screen. It exists so the
curriculum can prescribe a lifestyle action for Nutrition on days the fasting
timer is not the right ask. It completes from the Today card (section 5.5).

`weekly-reflection` wraps the existing phase-boundary reflection card on the
dashboard so the curriculum can schedule it (section 6.2). It gets its own
screen later; the route destination is a placeholder that already works.

Note for the content owner: Meditation credits `healing-meditation`, not
`breathing-meditation`, because that is what the session does today. Changing
that is a product decision, made by editing one row here, not a code change.

### 4.3 Invariants (tested)

- Ids unique; every `pillar` exists in `pillars.ts`; every `destination.practice`
  exists in the sessions index (test imports the session-tabs list of keys and
  slugs, so a renamed practice fails the test).
- `durations` ascending, all integers, at most one zero.
- `windows` non-empty; `anytime` never combined with another window.
- Every SESSION_PILLAR constant and every `pillarSlug` in a session definition
  matches the registry row that points at that practice (credit preservation).

## 5. Completion ledger

### 5.1 Concepts kept separate

| Record | Meaning | Stays where it is |
|---|---|---|
| Session run | user entered a guided experience; resumable state | browser StoredRun |
| Check-in | user reported on a pillar; drives karma, streak, badges | DailyCheckins |
| Journal entry | user wrote something | JournalEntries and friends |
| Activity completion | user did a curriculum unit | NEW: ActivityCompletions |

The ledger is additive. No existing write path is removed or changed in
meaning. The check-in handler keeps computing karma, streak and badges.

### 5.2 Table

`ActivityCompletions` in `sst.config.ts`:

```
fields:       userId: string, sk: string
primaryIndex: { hashKey: "userId", rangeKey: "sk" }
```

`sk = "${dateKey}#${occurrenceId}"`. Today's completions is one Query:
`userId = :u AND begins_with(sk, :dateKey)`. No GSI, no filter scan. Do not
copy the DailyCheckins shape (random id, user index, client-side date filter).

### 5.3 Record

```ts
interface ActivityCompletion {
  userId: string;
  sk: string;                 // dateKey#occurrenceId
  dateKey: string;            // UTC YYYY-MM-DD
  journeyDay: number;         // uncapped; 0 if no journey
  phaseId: PhaseId;
  occurrenceId: string;       // section 5.4
  activityId: ActivityId;
  window: DayWindow;
  source: "session" | "journal" | "checkin" | "inline";
  runId?: string;             // engine run, when source is session
  durationMinutes?: number;
  occurredAt: string;         // ISO
}
```

### 5.4 Occurrence id

`d{journeyDay padded 2}:{window}:{activityId}`, e.g. `d08:morning:breath-reset`.

- Prescribed occurrences come from the planner (next spec) and are carried
  into the session via a query parameter `?occ=` that the engine stores in
  StoredRun and posts at seal.
- Unprescribed completions (Practice library, journal page) use window
  `anytime` and the current journey day: `d08:anytime:thought-reset`. A second
  unprescribed completion of the same activity on the same day is a no-op.
- The same activity prescribed twice in one day gets two occurrences because
  the window differs (`morning` and `evening`). That is the point of the id.
- Users with no journey get `d00:anytime:<activityId>`.

### 5.5 Write paths

One server-side function, `recordCompletion(input)` in
`functions/lib/activity-completion.ts`, used by three handlers:

1. `POST /data/checkin` accepts optional `activityId`, `occurrenceId`,
   `runId`. When present, it writes the ledger row after the check-in logic,
   inside the same request. Guided practices already post a check-in at seal;
   they add the three fields. No second client call.
2. `POST /data/journal` (thought-reset, standalone-gratitude, gratitude,
   intention ops) accepts the same optional fields and writes the ledger row.
3. New `POST /data/activity-completion` for activities whose destination is
   `inline` (`mindful-meal`) or `route` (`weekly-reflection`), and any future
   lifestyle action with no session. Body: `{ activityId, occurrenceId }`.
   Validates the activity exists and its destination kind is one of those
   two; rejects `session` and `journal` activities with 400 so the client
   cannot bypass a practice.

`recordCompletion` derives `pillar`, `window`, `journeyDay`, `phaseId` from
the registry and the journey record; the client sends ids only.

### 5.6 Idempotency

`PutItem` with `ConditionExpression: attribute_not_exists(sk)`. On the
conditional failure the handler returns 200 with `{ alreadyRecorded: true }`.
This composes with the existing seal idempotency key (`{runId}:{op}`) on the
Morning release: a retried seal hits the same occurrence and is a no-op.

### 5.7 Read path

`GET /data/activity-completion?date=YYYY-MM-DD` (default today) returns
`{ completions: ActivityCompletion[] }` for that user and date. This is the
only read the planner and Today need. There is no cross-store bridge read:
every completion source writes the ledger from the day this ships, so there
is nothing to stitch. Days before the ledger existed have no completions;
Progress screens keep using check-ins for history.

### 5.8 Streak decision

Streak, karma and badges stay on check-ins for now. Every guided completion
already fires a check-in, so a user who completes a prescribed activity still
extends their streak. Two divergences are accepted and documented:

- `mindful-meal` (inline) writes a ledger row and NO check-in, so it does not
  extend a streak. Acceptable: lifestyle actions were never streak-bearing.
- A journal-page gratitude entry writes a ledger row but, as today, no
  check-in. Unchanged behaviour.

Moving streak onto the ledger is a later decision, after the planner ships
and the ledger has real data.

## 6. Curriculum

### 6.1 Shape

Curriculum is data, not conditionals. It answers "what is prescribed on day N
of phase P" before any user profile is applied.

```ts
export type Priority = "required" | "core" | "recommended" | "optional";

interface CurriculumEntry {
  activityId: ActivityId;
  window: DayWindow;           // resolves 'anytime' registry activities to a slot
  priority: Priority;
  durationIndex?: number;      // index into activity.durations; default 0 (shortest)
}

interface PhaseCurriculum {
  phaseId: PhaseId;
  defaults: CurriculumEntry[];                       // every day of the phase
  introductions: { fromDay: number; entry: CurriculumEntry }[]; // joins on that day and stays
  specialDays: { day: number; entries: CurriculumEntry[] }[];    // that day only
}

export const CURRICULUM: PhaseCurriculum[];          // exactly six, in phase order
```

Priority semantics for the planner (next spec), fixed here so content is
authored against them:

- `required`: always in the plan, even at 15 minutes. At most two per day.
- `core`: dropped only when required entries alone exceed the budget.
- `recommended`: filled in while budget remains.
- `optional`: shown as "if you have time"; never counted against completion.

### 6.2 Resolver

```ts
resolveCurriculum(journeyDay: number): CurriculumEntry[]
```

Pure. Finds the phase, takes `defaults`, adds every introduction of the
current phase whose `fromDay <= journeyDay`; for activities the current
phase does not mention at all, carries the entry from the most recent
earlier phase that mentions it (defaults or introductions), so a later
phase's demotion or promotion sticks, adds `specialDays` for that exact day,
then de-duplicates by `(activityId, window)` keeping the highest priority.
Day 49 and later resolve to the Completion phase's defaults so post-journey
users still get a day.

The phase reflection is scheduled on the LAST day of each phase (7, 15, 23,
31, 41, 48) as a `weekly-reflection` special-day entry. Today
`weekly-reflection.ts` fires on the first day of the next phase with a
two-day grace window; it is changed to read the special days from the
curriculum and keep the same grace window, so the trigger list and the
curriculum cannot disagree.

### 6.3 Content v1

Windows: M morning, D daytime, E evening. Duration index 0 unless noted.
This is the proposal to edit; the structure is the contract.

**Foundation, days 1-7.** Establish rhythm.

| entry | window | priority | from day |
|---|---|---|---|
| morning-core | M | required | 1 |
| sleep-prep | E | core | 1 |
| breath-reset | D | core | 2 |
| mindful-meal | D | recommended | 3 |
| movement | D | recommended | 4 |
| intention | M | recommended | 5 |
| gratitude | E | recommended | 6 |
| weekly-reflection | E | core | day 7 only |

**Cleansing, days 8-15.** Lighten the system.

Defaults: morning-core M required, breath-reset D core, mindful-meal D core,
sleep-prep E core, gratitude E recommended, movement D recommended.
Introductions: fasting-window D recommended from day 9; thought-reset D core
from day 10; meditation M recommended (durationIndex 0) from day 12.
Special: weekly-reflection E core on day 15.

**Integration, days 16-23.** Deepen, add healing.

Defaults: morning-core M required, thought-reset D core, breath-reset D
recommended, mindful-meal D core, movement D recommended, gratitude E core,
sleep-prep E recommended.
Introductions: healing E core from day 16; meditation M core (durationIndex 1)
from day 18; yoga-nidra E optional from day 20.
Special: weekly-reflection E core on day 23.

**Expansion, days 24-31.** Sandhya and Brahman.

Defaults: morning-core M required, meditation M core (durationIndex 1),
thought-reset D recommended, mindful-meal D core, movement D recommended,
healing E recommended, gratitude E core, sleep-prep E recommended.
Introductions: sandhya E core from day 24; brahman E core from day 27;
mantra D optional from day 29.
Special: weekly-reflection E core on day 31.

**Manifestation, days 32-41.** Intention outward.

Defaults: morning-core M required (durationIndex 1), sandhya E core,
meditation M core (durationIndex 1), thought-reset D recommended,
mindful-meal D core, movement D recommended, brahman E recommended,
gratitude E core, sleep-prep E recommended.
Introductions: manifestation M core from day 32; manasic-puja E optional from
day 36.
Special: weekly-reflection E core on day 41.

**Completion, days 42-48.** Integrate and prepare the next mandala.

Defaults: morning-core M required (durationIndex 1), manifestation M core,
meditation M core (durationIndex 2), thought-reset D recommended, mindful-meal
D core, movement D core, sandhya E core, brahman E recommended, gratitude E
core, sleep-prep E core.
Special: weekly-reflection E core on day 48; the Day 48 ceremony is a later
spec and hooks the same day.

Dosha Quiz, Dinacharya, Yoga Flow and Gratitude Journal are not in the
curriculum. They stay reachable from the Practice library and complete as
unprescribed occurrences.

### 6.4 Invariants (tested)

- Six phases, ranges identical to `phases.ts`, no gaps.
- Every `activityId` exists in the registry; every `window` is one the
  activity allows (or the activity is `anytime`); every `durationIndex` is in
  range.
- At most two `required` entries resolve on any day 1-48.
- Every introduction `fromDay` lies inside its phase's range.
- Every activity in the registry with `availableFrom` is never resolved before
  it (curriculum may only raise the floor).
- Days 1-48 each resolve to at least one `required` entry, and the planned
  durations (per `durationIndex`) of the `required` entries on any day sum to
  15 minutes or less (the Essential budget must always be satisfiable).

## 7. What consumes this, and what does not change

- The planner and Today (next spec) consume `resolveCurriculum`, the
  registry, the onboarding profile and the ledger read. Nothing else in the
  app changes behaviour when this spec ships.
- Today's Practice keeps its round-robin until the planner replaces it.
- Session engine gains one thing: it reads `?occ=` and `?activity=` from the
  URL, stores them in StoredRun, and includes them in its seal check-in body.
  Bespoke practices on `main` (fasting, movement, yoga, mantra, manasic,
  dinacharya) add the same two fields to their existing check-in call.
- Journal page gratitude and intention forms send `activityId` on save.

## 8. Testing

- `shared/journey-domain/*.test.ts`: registry and curriculum invariants
  (sections 4.3 and 6.4), resolver examples for days 1, 2, 7, 8, 12, 16, 24,
  32, 48 and 49, and journey-day arithmetic against the four call sites it
  replaces.
- `functions/lib/activity-completion.test.ts`: idempotent put, derived
  fields, inline-only guard on the new endpoint, occurrence id format.
- Handler tests for check-in and journal: optional fields absent leaves
  behaviour byte-identical; present writes exactly one ledger row.
- Dev-stage smoke after the spike (3.3) and after 5.5: seal Meditation then
  Healing on the same day, read `/data/activity-completion`, expect two rows
  and one check-in.

## 9. Out of scope, decided elsewhere

- Planner and time-budget fitting; Today screen; navigation; immersive
  session layout; Day 48 ceremony. Next specs, in that order.
- Moving streak or karma onto the ledger (5.8).
- Local-timezone day boundaries (3.4).
- Backfilling completions for days before the ledger existed.

## 10. Build order for the implementation plan

1. Spike 3.3.
2. Shared folder and migrations 3.4 (four commits).
3. Registry 4 with invariant tests.
4. Ledger table, `recordCompletion`, endpoint, handler changes, engine and
   bespoke-practice fields (5).
5. Curriculum data and resolver with tests (6).
6. Dev-stage smoke (8), then the planner spec.

## 11. Contract for the planner (added after the final review)

- Completions are matched to a plan by `(dateKey, activityId, window)`, never by the full occurrence id. The journey day inside an occurrence id is what the client sent when the plan was generated; the server stores it but does not verify it, and a seal after UTC midnight legitimately carries yesterday's day under today's dateKey.
- The planner computes the journey day with `journeyDayFor` (uncapped), matching what the ledger's fallback stores for unprescribed completions after day 48.
- `weekly-reflection` completions arrive with `source: "inline"` (the enum has no `route` value); readers must not infer the destination kind from `source`.
