# Journey Domain Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Land the four data-layer contracts (shared domain source, activity registry, completion ledger, curriculum) that a 48-day daily planner and a Today screen will be built on. User-visible changes are limited to the homepage pillar strip (names, descriptions and order now come from the pillar table) and the phase reflection card, which now opens on the last day of each phase instead of the first day of the next.

**Architecture:** A new `shared/journey-domain/` folder holds pure TypeScript data and functions imported by both the Next.js app (via a `@domain/*` alias) and the Lambdas (via relative paths). A new `ActivityCompletions` DynamoDB table records what a user did per occurrence (day + window + activity), written server-side from the existing check-in and journal handlers plus one new endpoint. Curriculum is a data table on the existing six phases with a pure resolver.

**Tech Stack:** Next.js 15 app router, SST v3 (`sst.aws.Dynamo`, `sst.aws.ApiGatewayV2`), AWS Lambda handlers in `functions/`, DynamoDB via `@aws-sdk/lib-dynamodb`, vitest.

**Spec:** `docs/superpowers/specs/2026-09-07-journey-domain-design.md`

## Global Constraints

- Every file under `shared/journey-domain/` is plain TypeScript: no `@/` alias imports, no React, no lucide, no browser or AWS imports, relative imports inside the folder only, pure functions that take `now` as an argument, ASCII-only source.
- The six phases keep their ids, ordinals, names and ranges exactly: foundation 1-7, cleansing 8-15, integration 16-23, expansion 24-31, manifestation 32-41, completion 42-48.
- Journey day arithmetic stays `floor((now - startDate) / 86400000) + 1`, capped at 48 for display, uncapped in the ledger. Date keys stay UTC `YYYY-MM-DD`.
- The ledger is additive. No existing write path is removed or changed in meaning. Check-ins keep computing karma, streak and badges.
- Every existing practice keeps crediting exactly the pillar it credits today.
- Occurrence id format: `d{journeyDay padded to 2}:{window}:{activityId}`, e.g. `d08:morning:breath-reset`.
- Never rewrite a source file through PowerShell `Set-Content`; use the Edit/Write tools or bash heredocs.
- Deploy only to the dev stage in this plan: `npx sst deploy --stage dev`. Never a bare `npx sst deploy`, never production.
- Commit messages end with `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`.

## Branch

Work on `feature/journey-domain`, created from `feature/guided-practices-v1` (which carries the staged Thought Reset, Gratitude and Healing sessions the registry maps). Task 1 merges `main` into it and cherry-picks the spec commit. Do not touch `hotfix/remove-chatbot` (the production pointer).

## File map

Created:
- `shared/journey-domain/journey-day.ts` - day and date-key arithmetic
- `shared/journey-domain/journey-day.test.ts`
- `shared/journey-domain/phases.ts` - six phases (data + lookups), no UI fields
- `shared/journey-domain/phases.test.ts`
- `shared/journey-domain/pillars.ts` - eleven pillars (data + lookups), no icons
- `shared/journey-domain/pillars.test.ts`
- `shared/journey-domain/activities.ts` - activity registry + lookups
- `shared/journey-domain/activities.test.ts`
- `shared/journey-domain/occurrence.ts` - occurrence id make/parse
- `shared/journey-domain/occurrence.test.ts`
- `shared/journey-domain/curriculum.ts` - curriculum table + resolver
- `shared/journey-domain/curriculum.test.ts`
- `shared/journey-domain/index.ts` - re-exports
- `functions/lib/activity-completion.ts` - ledger validation, write, read
- `functions/lib/activity-completion.test.ts`
- `functions/data/activity-completion.ts` - GET/POST handler
- `functions/data/activity-completion.handler.test.ts`
- `functions/data/checkin.handler.test.ts`
- `src/lib/hooks/use-prescribed-occurrence.ts` - reads `?occ=` for one activity
- `src/components/features/sessions/session-tabs.test.ts` - registry <-> tabs cross-check
- `src/lib/weekly-reflection.test.ts`

Modified:
- `tsconfig.json`, `vitest.config.ts` - `@domain` alias, shared tests
- `sst.config.ts` - `ActivityCompletions` table, two routes, links
- `functions/data/checkin.ts` - journey-day import; ledger write
- `functions/data/journal.ts` - ledger write on gratitude/intention/thought-reset/standalone-gratitude
- `functions/data/reports.ts` - pillars import
- `functions/lib/user-context.ts` - journey-day + phases import
- `src/app/(main)/dashboard/page.tsx` - journey-day import
- `src/lib/journey-phases.ts` - thin wrapper adding Tailwind fields
- `src/constants/pillars.ts` - thin wrapper adding icons/colors
- `src/components/features/landing/transformation-flow.tsx` - derives from pillars
- `src/components/features/sessions/engine/engine-core.ts` - StoredRun fields
- `src/components/features/sessions/engine/guided-session-engine.tsx` - prescription plumbing
- `src/components/features/sessions/{yoga-flow,movement-timer,fasting-timer,mantra-practice,manasic-practice,dinacharya-practice,manifestation-practice}.tsx` - activity fields on check-in
- `src/app/(main)/journal/page.tsx` - activity fields on gratitude/intention save
- `src/lib/weekly-reflection.ts` - reads reflection days from curriculum

Deleted:
- `functions/lib/journey-phases.ts`
- `functions/lib/pillars.ts`

---

### Task 1: Branch, spec, and alias configuration

**Files:**
- Modify: `tsconfig.json` (paths block, line 25)
- Modify: `vitest.config.ts`

**Interfaces:**
- Produces: the `@domain/*` alias resolving to `shared/journey-domain/*` for Next, tsc and vitest; vitest picking up `shared/**/*.test.ts`.

- [ ] **Step 1: Create the branch**

```bash
git checkout feature/guided-practices-v1
git checkout -b feature/journey-domain
git merge main -m "merge: main into journey-domain (cohort poster, chatbot removal, ebook generator)"
git cherry-pick 79b9eba
git log --oneline -3
```

Expected: the last line shows the spec commit "docs(spec): journey domain ..." on top. If the merge reports conflicts, they will be in `src/app/(public)/10x-vedic/register/page.tsx` or `src/app/layout.tsx`; take `main`'s side for both.

- [ ] **Step 2: Add the alias to tsconfig.json**

In `tsconfig.json`, change the `paths` block to:

```json
    "paths": {
      "@/*": [
        "./src/*"
      ],
      "@domain/*": [
        "./shared/journey-domain/*"
      ]
    },
```

- [ ] **Step 3: Add the alias and test glob to vitest.config.ts**

Replace the file with:

```ts
import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@domain": path.resolve(__dirname, "shared/journey-domain"),
    },
  },
  test: {
    environment: "node",
    include: [
      "src/**/*.test.ts",
      "functions/**/*.test.ts",
      "shared/**/*.test.ts",
    ],
    globals: false,
  },
});
```

- [ ] **Step 4: Verify nothing broke**

Run: `npx tsc --noEmit && npm test`
Expected: tsc exits 0; vitest reports the existing suites passing (no new files yet).

- [ ] **Step 5: Commit**

```bash
git add tsconfig.json vitest.config.ts
git commit -m "chore(domain): @domain alias and shared test glob for shared/journey-domain

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 2: Spike - journey-day in the shared folder, imported by a Lambda, deployed to dev

This is spec section 3.3. Do not start Task 3 until the dev deploy answers the check-in call.

**Files:**
- Create: `shared/journey-domain/journey-day.ts`
- Create: `shared/journey-domain/journey-day.test.ts`
- Modify: `functions/data/checkin.ts` (lines 1-8 imports; lines 73-81 journey day)

**Interfaces:**
- Produces:
  - `TOTAL_JOURNEY_DAYS = 48`, `DAY_MS = 86400000`
  - `journeyDayFor(startDate: string | Date | null | undefined, now: Date): number` - uncapped, 0 when no valid start or `now` before start or invalid
  - `displayJourneyDay(startDate, now): number` - capped at 48
  - `dateKeyFor(now: Date): string` - UTC `YYYY-MM-DD`

- [ ] **Step 1: Write the failing test**

`shared/journey-domain/journey-day.test.ts`:

```ts
import { describe, expect, test } from "vitest";
import {
  DAY_MS,
  TOTAL_JOURNEY_DAYS,
  dateKeyFor,
  displayJourneyDay,
  journeyDayFor,
} from "./journey-day";

const NOW = new Date("2026-09-10T12:00:00Z");
const daysAgo = (n: number) => new Date(NOW.getTime() - n * DAY_MS).toISOString();

describe("journeyDayFor", () => {
  test("start today is day 1", () => {
    expect(journeyDayFor(daysAgo(0), NOW)).toBe(1);
  });
  test("start seven days ago is day 8", () => {
    expect(journeyDayFor(daysAgo(7), NOW)).toBe(8);
  });
  test("is uncapped past 48", () => {
    expect(journeyDayFor(daysAgo(60), NOW)).toBe(61);
  });
  test("accepts a Date start", () => {
    expect(journeyDayFor(new Date(daysAgo(2)), NOW)).toBe(3);
  });
  test("returns 0 for missing, invalid, or future start", () => {
    expect(journeyDayFor(null, NOW)).toBe(0);
    expect(journeyDayFor(undefined, NOW)).toBe(0);
    expect(journeyDayFor("not a date", NOW)).toBe(0);
    expect(journeyDayFor(daysAgo(-3), NOW)).toBe(0);
  });
  test("returns 0 when now is invalid", () => {
    expect(journeyDayFor(daysAgo(3), new Date("garbage"))).toBe(0);
  });
  test("partial days floor, matching the four call sites it replaces", () => {
    const start = new Date(NOW.getTime() - 1.9 * DAY_MS).toISOString();
    expect(journeyDayFor(start, NOW)).toBe(2);
  });
});

describe("displayJourneyDay", () => {
  test("caps at TOTAL_JOURNEY_DAYS", () => {
    expect(displayJourneyDay(daysAgo(60), NOW)).toBe(TOTAL_JOURNEY_DAYS);
    expect(displayJourneyDay(daysAgo(10), NOW)).toBe(11);
  });
});

describe("dateKeyFor", () => {
  test("is the UTC calendar date", () => {
    expect(dateKeyFor(new Date("2026-09-10T23:59:59Z"))).toBe("2026-09-10");
    expect(dateKeyFor(new Date("2026-09-10T00:00:01Z"))).toBe("2026-09-10");
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run shared/journey-domain/journey-day.test.ts`
Expected: FAIL, cannot resolve `./journey-day`.

- [ ] **Step 3: Implement**

`shared/journey-domain/journey-day.ts`:

```ts
// Journey-day arithmetic. One definition for the app and the Lambdas.
//
// Day 1 is the start date. Days are UTC calendar boundaries, matching the
// `checkinDate` keys already stored in DailyCheckins. Local-timezone day
// boundaries are a known limitation, deliberately not fixed here.

export const TOTAL_JOURNEY_DAYS = 48;
export const DAY_MS = 86_400_000;

function startMs(startDate: string | Date | null | undefined): number | null {
  if (!startDate) return null;
  const ms =
    startDate instanceof Date ? startDate.getTime() : new Date(startDate).getTime();
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Uncapped, 1-based journey day at `now`. Returns 0 when there is no valid
 * start date, when `now` is invalid, or when `now` is before the start.
 */
export function journeyDayFor(
  startDate: string | Date | null | undefined,
  now: Date,
): number {
  const s = startMs(startDate);
  const n = now.getTime();
  if (s === null || !Number.isFinite(n)) return 0;
  return Math.max(0, Math.floor((n - s) / DAY_MS) + 1);
}

/** Journey day capped at 48, for display and phase lookups. */
export function displayJourneyDay(
  startDate: string | Date | null | undefined,
  now: Date,
): number {
  return Math.min(journeyDayFor(startDate, now), TOTAL_JOURNEY_DAYS);
}

/** UTC calendar key, `YYYY-MM-DD`, matching DailyCheckins.checkinDate. */
export function dateKeyFor(now: Date): string {
  return now.toISOString().slice(0, 10);
}
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run shared/journey-domain/journey-day.test.ts`
Expected: PASS, 9 tests.

- [ ] **Step 5: Import it from the check-in Lambda**

In `functions/data/checkin.ts`:

Add after the `events` import (line 6):

```ts
import { displayJourneyDay } from '../../shared/journey-domain/journey-day';
```

Delete line 8: `const TOTAL_JOURNEY_DAYS = 48;`

Replace the block (lines 73-81):

```ts
  const activeJourney = (journeysRes.Items || []).find((j: any) => j.isActive);
  let journeyDay = 0;
  if (activeJourney?.startDate) {
    journeyDay = Math.min(
      Math.floor(
        (Date.now() - new Date(activeJourney.startDate).getTime()) / 86400000,
      ) + 1,
      TOTAL_JOURNEY_DAYS,
    );
  }
```

with:

```ts
  const activeJourney = (journeysRes.Items || []).find((j: any) => j.isActive);
  const journeyDay = displayJourneyDay(activeJourney?.startDate ?? null, new Date());
```

- [ ] **Step 6: Typecheck**

Run: `npx tsc --noEmit`
Expected: exit 0.

- [ ] **Step 7: Deploy to dev and hit the endpoint**

Run: `npx sst deploy --stage dev`
Expected: finishes with the Api URL printed. If it fails with "Access is denied" on pulumi, delete `%APPDATA%\sst\bin\pulumi*.exe` and retry.

Then, with a dev-stage account (register one via `POST {API}/auth/register` with `{ "email", "password", "name" }` if none exists; the login response field holding the JWT is defined in `functions/auth/login.ts`):

```bash
API="<Api URL from the deploy output>"
TOKEN="<jwt from POST $API/auth/login>"
curl -s "$API/data/checkin" -H "Authorization: Bearer $TOKEN"
```

Expected: `{"checkins":[...],"completedPillars":[...]}` with HTTP 200. That proves esbuild bundled the cross-folder import. If the deploy fails on the import, stop, record the esbuild error in the task notes, and switch the shared folder to a JSON-data layout before continuing (spec 3.3 fallback). Do not proceed on a red spike.

- [ ] **Step 8: Commit**

```bash
git add shared/journey-domain/journey-day.ts shared/journey-domain/journey-day.test.ts functions/data/checkin.ts
git commit -m "feat(domain): shared journey-day arithmetic, spiked through the check-in Lambda

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 3: Replace the remaining journey-day arithmetic

**Files:**
- Modify: `src/app/(main)/dashboard/page.tsx` (lines 69-88)
- Modify: `functions/lib/user-context.ts` (lines 17-18, 279-288)

**Interfaces:**
- Consumes: `journeyDayFor`, `displayJourneyDay`, `TOTAL_JOURNEY_DAYS` from Task 2.

- [ ] **Step 1: Dashboard**

In `src/app/(main)/dashboard/page.tsx` add the import:

```ts
import { displayJourneyDay, journeyDayFor } from "@domain/journey-day";
```

Replace lines 69-75:

```ts
          const startMs = new Date(journeyData.journey.startDate).getTime();
          const day = Math.min(
            Math.floor((new Date().getTime() - startMs) / (1000 * 60 * 60 * 24)) + 1,
            48,
          );
          setCurrentDay(day);
```

with:

```ts
          const startDate: string = journeyData.journey.startDate;
          setCurrentDay(displayJourneyDay(startDate, new Date()));
```

Replace the loop body (lines 82-88):

```ts
          for (const r of rows) {
            if (!r.checkinDate) continue;
            const t = new Date(r.checkinDate).getTime();
            if (!Number.isFinite(t)) continue;
            const d = Math.floor((t - startMs) / (1000 * 60 * 60 * 24)) + 1;
            if (d >= 1 && d <= 48) days.add(d);
          }
```

with:

```ts
          for (const r of rows) {
            if (!r.checkinDate) continue;
            const d = journeyDayFor(startDate, new Date(r.checkinDate));
            if (d >= 1 && d <= 48) days.add(d);
          }
```

- [ ] **Step 2: user-context Lambda**

In `functions/lib/user-context.ts` replace lines 17-18:

```ts
const TOTAL_JOURNEY_DAYS = 48;
const DAY_MS = 86400000;
```

with:

```ts
import {
  DAY_MS,
  TOTAL_JOURNEY_DAYS,
  displayJourneyDay,
} from '../../shared/journey-domain/journey-day';
```

(Move it up next to the other imports.) Then replace lines 279-288:

```ts
  let journeyDay = 0;
  let journeyStatus: 'not-started' | 'active' | 'completed' = 'not-started';
  if (activeJourney?.startDate) {
    journeyDay = Math.min(
      Math.floor(
        (now.getTime() - new Date(activeJourney.startDate).getTime()) / DAY_MS,
      ) + 1,
      TOTAL_JOURNEY_DAYS,
    );
    journeyStatus = journeyDay >= TOTAL_JOURNEY_DAYS ? 'completed' : 'active';
```

with:

```ts
  let journeyDay = 0;
  let journeyStatus: 'not-started' | 'active' | 'completed' = 'not-started';
  if (activeJourney?.startDate) {
    journeyDay = displayJourneyDay(activeJourney.startDate, now);
    journeyStatus = journeyDay >= TOTAL_JOURNEY_DAYS ? 'completed' : 'active';
```

`DAY_MS` is still used at lines 168 and 303; keep those.

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit && npm test && grep -rn "86400000\|1000 \* 60 \* 60 \* 24" src functions --include=*.ts --include=*.tsx | grep -v node_modules | grep -i "start"`
Expected: tsc 0, tests pass, the grep prints nothing (no journey-day arithmetic left outside the shared file).

- [ ] **Step 4: Commit**

```bash
git add "src/app/(main)/dashboard/page.tsx" functions/lib/user-context.ts
git commit -m "refactor(domain): dashboard and user-context use shared journey-day

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 4: Shared phases

**Files:**
- Create: `shared/journey-domain/phases.ts`
- Create: `shared/journey-domain/phases.test.ts`
- Modify: `src/lib/journey-phases.ts` (replace whole file)
- Modify: `functions/lib/user-context.ts` (line 15 import)
- Delete: `functions/lib/journey-phases.ts`

**Interfaces:**
- Produces (shared): `PhaseId`, `JourneyPhase { id, ordinal, name, range, description, recommendedPillars, completionPhrase }`, `ALL_PHASES`, `getJourneyPhase(day)`, `isPhaseTransitionDay(day)`, `phaseLastDays(): number[]`.
- Produces (app wrapper): same names plus `tone` and `bannerGradient` on every phase, so all existing `@/lib/journey-phases` consumers compile unchanged.

- [ ] **Step 1: Write the failing test**

`shared/journey-domain/phases.test.ts`:

```ts
import { describe, expect, test } from "vitest";
import {
  ALL_PHASES,
  getJourneyPhase,
  isPhaseTransitionDay,
  phaseLastDays,
} from "./phases";

describe("phases", () => {
  test("six phases with the locked ranges and no gaps", () => {
    expect(ALL_PHASES.map((p) => [p.id, ...p.range])).toEqual([
      ["foundation", 1, 7],
      ["cleansing", 8, 15],
      ["integration", 16, 23],
      ["expansion", 24, 31],
      ["manifestation", 32, 41],
      ["completion", 42, 48],
    ]);
    for (let i = 1; i < ALL_PHASES.length; i++) {
      expect(ALL_PHASES[i].range[0]).toBe(ALL_PHASES[i - 1].range[1] + 1);
    }
  });
  test("day lookups", () => {
    expect(getJourneyPhase(1).id).toBe("foundation");
    expect(getJourneyPhase(15).id).toBe("cleansing");
    expect(getJourneyPhase(48).id).toBe("completion");
    expect(getJourneyPhase(49).id).toBe("completed");
    expect(getJourneyPhase(0).id).toBe("foundation");
    expect(getJourneyPhase(Number.NaN).id).toBe("foundation");
  });
  test("transition days are phase starts", () => {
    expect([1, 8, 16, 24, 32, 42].every(isPhaseTransitionDay)).toBe(true);
    expect(isPhaseTransitionDay(7)).toBe(false);
  });
  test("phaseLastDays", () => {
    expect(phaseLastDays()).toEqual([7, 15, 23, 31, 41, 48]);
  });
  test("every phase has a completion phrase", () => {
    for (const p of ALL_PHASES) expect(p.completionPhrase.length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run shared/journey-domain/phases.test.ts`
Expected: FAIL, cannot resolve `./phases`.

- [ ] **Step 3: Implement the shared file**

`shared/journey-domain/phases.ts`:

```ts
// The six-phase arc of the 48-day journey. One definition for the app and
// the Lambdas. UI-only fields (Tailwind tones, gradients) live in the app
// wrapper at src/lib/journey-phases.ts, never here.

export type PhaseId =
  | "foundation"
  | "cleansing"
  | "integration"
  | "expansion"
  | "manifestation"
  | "completion"
  | "completed";

export interface JourneyPhase {
  id: PhaseId;
  /** Sequential ordinal 1..6; `completed` is 7. */
  ordinal: number;
  name: string;
  /** Inclusive day range; `completed` is [49, Infinity]. */
  range: [number, number];
  description: string;
  /** Pillar slugs emphasised on the Pillars page during this phase. */
  recommendedPillars: string[];
  /** Short grounded phrase for the focus-complete card. */
  completionPhrase: string;
}

const PHASES: JourneyPhase[] = [
  {
    id: "foundation",
    ordinal: 1,
    name: "Foundation",
    range: [1, 7],
    description: "Lay down rhythm - wake, breath, hydration.",
    recommendedPillars: ["morning-initiation", "sleep-optimization"],
    completionPhrase: "Rhythm established.",
  },
  {
    id: "cleansing",
    ordinal: 2,
    name: "Cleansing",
    range: [8, 15],
    description: "Lighten the system - diet, pranayama, gratitude.",
    recommendedPillars: ["breathing-meditation", "nutrition-fasting"],
    completionPhrase: "Breath cleared.",
  },
  {
    id: "integration",
    ordinal: 3,
    name: "Integration",
    range: [16, 23],
    description: "Deepen practices, layer in healing meditation.",
    recommendedPillars: ["healing-meditation", "movement"],
    completionPhrase: "Healing deepened.",
  },
  {
    id: "expansion",
    ordinal: 4,
    name: "Expansion",
    range: [24, 31],
    description: "Sandhya, Brahman connection, sustained focus.",
    recommendedPillars: ["sandhya-meditation", "brahman-connection"],
    completionPhrase: "Awareness widened.",
  },
  {
    id: "manifestation",
    ordinal: 5,
    name: "Manifestation",
    range: [32, 41],
    description: "Channel intentions outward; teach what you know.",
    recommendedPillars: ["divine-manifestation", "gratitude"],
    completionPhrase: "Intention set.",
  },
  {
    id: "completion",
    ordinal: 6,
    name: "Completion",
    range: [42, 48],
    description: "Reflect, integrate, prepare the next mandala.",
    recommendedPillars: ["thoughts-intention", "movement"],
    completionPhrase: "Mandala complete.",
  },
];

const COMPLETED: JourneyPhase = {
  id: "completed",
  ordinal: 7,
  name: "Completed",
  range: [49, Infinity],
  description: "Mandala walked end to end.",
  recommendedPillars: [],
  completionPhrase: "Mandala walked.",
};

export const ALL_PHASES: readonly JourneyPhase[] = PHASES;

/** Phase for a 1-based day. Day <= 0 or NaN returns the first phase. */
export function getJourneyPhase(day: number): JourneyPhase {
  if (!Number.isFinite(day) || day <= 0) return PHASES[0];
  for (const p of PHASES) {
    if (day >= p.range[0] && day <= p.range[1]) return p;
  }
  return COMPLETED;
}

/** True on the first day of any phase. */
export function isPhaseTransitionDay(day: number): boolean {
  return PHASES.some((p) => p.range[0] === day);
}

/** The last day of each phase, ascending: [7, 15, 23, 31, 41, 48]. */
export function phaseLastDays(): number[] {
  return PHASES.map((p) => p.range[1]);
}
```

Note the two descriptions that had an em dash in the old files now use a plain hyphen (ASCII-only rule). The Daily Brief and dashboard show these strings; the change is one character.

- [ ] **Step 4: Run the test**

Run: `npx vitest run shared/journey-domain/phases.test.ts`
Expected: PASS.

- [ ] **Step 5: Replace the app file with a wrapper**

`src/lib/journey-phases.ts` becomes:

```ts
// App-side view of the shared phases: the same data plus the Tailwind
// tones and gradients the dashboard and pillar page paint with. The data
// itself lives in shared/journey-domain/phases.ts.

import {
  ALL_PHASES as DOMAIN_PHASES,
  getJourneyPhase as domainPhase,
  isPhaseTransitionDay,
  phaseLastDays,
  type JourneyPhase as DomainPhase,
  type PhaseId,
} from "@domain/phases";

export type { PhaseId };
export { isPhaseTransitionDay, phaseLastDays };

export interface JourneyPhase extends DomainPhase {
  /** Subtle background tone for chips/badges. */
  tone: string;
  /** Full-weight gradient for the dashboard banner. */
  bannerGradient: string;
}

const UI: Record<PhaseId, { tone: string; bannerGradient: string }> = {
  foundation: {
    tone: "bg-amber-50 text-amber-800 border-amber-200",
    bannerGradient: "from-amber-500 to-orange-500",
  },
  cleansing: {
    tone: "bg-sky-50 text-sky-800 border-sky-200",
    bannerGradient: "from-sky-500 to-cyan-500",
  },
  integration: {
    tone: "bg-violet-50 text-violet-800 border-violet-200",
    bannerGradient: "from-violet-500 to-indigo-500",
  },
  expansion: {
    tone: "bg-pink-50 text-pink-800 border-pink-200",
    bannerGradient: "from-pink-500 to-rose-500",
  },
  manifestation: {
    tone: "bg-emerald-50 text-emerald-800 border-emerald-200",
    bannerGradient: "from-emerald-500 to-teal-500",
  },
  completion: {
    tone: "bg-orange-50 text-orange-900 border-orange-300",
    bannerGradient: "from-amber-600 to-amber-900",
  },
  completed: {
    tone: "bg-gradient-to-r from-amber-50 to-violet-50 text-amber-900 border-amber-200",
    bannerGradient: "from-amber-500 via-orange-500 to-violet-500",
  },
};

function withUi(p: DomainPhase): JourneyPhase {
  return { ...p, ...UI[p.id] };
}

export const ALL_PHASES: JourneyPhase[] = DOMAIN_PHASES.map(withUi);

export function getJourneyPhase(day: number): JourneyPhase {
  return withUi(domainPhase(day));
}
```

- [ ] **Step 6: Point the Lambda at the shared file and delete the mirror**

In `functions/lib/user-context.ts` line 15 change:

```ts
import { getJourneyPhase, type PhaseId } from './journey-phases';
```

to:

```ts
import { getJourneyPhase, type PhaseId } from '../../shared/journey-domain/phases';
```

Then: `git rm functions/lib/journey-phases.ts`

- [ ] **Step 7: Verify**

Run: `npx tsc --noEmit && npm test && grep -rn "journey-phases" functions --include=*.ts | grep -v node_modules`
Expected: tsc 0, all tests pass, grep prints nothing.

- [ ] **Step 8: Commit**

```bash
git add shared/journey-domain/phases.ts shared/journey-domain/phases.test.ts src/lib/journey-phases.ts functions/lib/user-context.ts
git commit -m "refactor(domain): one shared phases table; app wrapper keeps the Tailwind fields

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 5: Shared pillars

**Files:**
- Create: `shared/journey-domain/pillars.ts`
- Create: `shared/journey-domain/pillars.test.ts`
- Modify: `src/constants/pillars.ts` (replace whole file)
- Modify: `functions/data/checkin.ts` (line 4 import)
- Modify: `functions/data/reports.ts` (line 4 import)
- Delete: `functions/lib/pillars.ts`

**Interfaces:**
- Produces (shared): `PillarSlug` union, `PillarCategory`, `PillarData { id, slug, name, sanskritName, description, category, defaultDurationMinutes, karmaPointsBase }`, `PILLAR_DATA`, `PILLAR_SLUGS`, `TOTAL_PILLARS`, `isPillarSlug(v)`, `getPillarData(slug)`, `resolvePillar({ pillarId?, pillarSlug? })`.
- Produces (app wrapper): unchanged exports `PILLARS`, `Pillar`, `PillarCategory`, `getPillarBySlug`, `getPillarsByCategory`, `TOTAL_JOURNEY_DAYS`.

- [ ] **Step 1: Write the failing test**

`shared/journey-domain/pillars.test.ts`:

```ts
import { describe, expect, test } from "vitest";
import {
  PILLAR_DATA,
  PILLAR_SLUGS,
  TOTAL_PILLARS,
  getPillarData,
  isPillarSlug,
  resolvePillar,
} from "./pillars";

describe("pillars", () => {
  test("eleven pillars, ids 1..11 in order, unique slugs", () => {
    expect(TOTAL_PILLARS).toBe(11);
    expect(PILLAR_DATA.map((p) => p.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(new Set(PILLAR_SLUGS).size).toBe(11);
  });
  test("karma and durations match the values the backend awarded before", () => {
    expect(getPillarData("sandhya-meditation")?.karmaPointsBase).toBe(20);
    expect(getPillarData("nutrition-fasting")?.defaultDurationMinutes).toBe(0);
    expect(getPillarData("sleep-optimization")?.defaultDurationMinutes).toBe(0);
  });
  test("resolvePillar accepts slug, numeric id, and legacy slug-under-pillarId", () => {
    expect(resolvePillar({ pillarSlug: "movement" })?.id).toBe(5);
    expect(resolvePillar({ pillarId: 5 })?.slug).toBe("movement");
    expect(resolvePillar({ pillarId: "movement" })?.id).toBe(5);
    expect(resolvePillar({ pillarSlug: "nope" })).toBeNull();
    expect(resolvePillar({})).toBeNull();
  });
  test("isPillarSlug", () => {
    expect(isPillarSlug("gratitude")).toBe(true);
    expect(isPillarSlug("Gratitude")).toBe(false);
    expect(isPillarSlug(7)).toBe(false);
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run shared/journey-domain/pillars.test.ts`
Expected: FAIL, cannot resolve `./pillars`.

- [ ] **Step 3: Implement the shared file**

`shared/journey-domain/pillars.ts`:

```ts
// The eleven pillars: data only. Icons, colours and hero images live in
// the app wrapper at src/constants/pillars.ts.

export type PillarSlug =
  | "morning-initiation"
  | "nutrition-fasting"
  | "thoughts-intention"
  | "breathing-meditation"
  | "movement"
  | "healing-meditation"
  | "gratitude"
  | "sandhya-meditation"
  | "brahman-connection"
  | "divine-manifestation"
  | "sleep-optimization";

export type PillarCategory = "body" | "mind" | "spirit";

export interface PillarData {
  id: number;
  slug: PillarSlug;
  name: string;
  sanskritName: string;
  description: string;
  category: PillarCategory;
  defaultDurationMinutes: number;
  karmaPointsBase: number;
}

export const PILLAR_DATA: readonly PillarData[] = [
  { id: 1, slug: "morning-initiation", name: "5 AM Initiation", sanskritName: "Brahma Muhurta", description: "Activate clarity, discipline & emotional balance", category: "body", defaultDurationMinutes: 10, karmaPointsBase: 15 },
  { id: 2, slug: "nutrition-fasting", name: "Vedic Nutrition + Fasting", sanskritName: "Ahara Vidhi", description: "Plant-forward meals, aligned to circadian rhythm", category: "body", defaultDurationMinutes: 0, karmaPointsBase: 10 },
  { id: 3, slug: "thoughts-intention", name: "Thoughts & Intention Reset", sanskritName: "Sankalpa", description: "Replace negative patterns, build mental strength", category: "mind", defaultDurationMinutes: 5, karmaPointsBase: 12 },
  { id: 4, slug: "breathing-meditation", name: "Breathing + Meditation", sanskritName: "Pranayama", description: "Stabilize stress hormones, activate focus", category: "mind", defaultDurationMinutes: 15, karmaPointsBase: 15 },
  { id: 5, slug: "movement", name: "Movement Everyday", sanskritName: "Vyayama", description: "Yoga, walking, strength for metabolism", category: "body", defaultDurationMinutes: 30, karmaPointsBase: 12 },
  { id: 6, slug: "healing-meditation", name: "Healing Meditation", sanskritName: "Dhyana", description: "Inner rewiring through meditation", category: "mind", defaultDurationMinutes: 20, karmaPointsBase: 15 },
  { id: 7, slug: "gratitude", name: "Gratitude Practice", sanskritName: "Kritajnata", description: "Strengthen positive neural pathways", category: "mind", defaultDurationMinutes: 5, karmaPointsBase: 10 },
  { id: 8, slug: "sandhya-meditation", name: "Sandhya Meditation", sanskritName: "Sandhyavandana", description: "Align body rhythms with nature (3x daily)", category: "spirit", defaultDurationMinutes: 15, karmaPointsBase: 20 },
  { id: 9, slug: "brahman-connection", name: "Connection to Brahman", sanskritName: "Brahma Sambandha", description: "Expand consciousness, connect with universal energy", category: "spirit", defaultDurationMinutes: 10, karmaPointsBase: 15 },
  { id: 10, slug: "divine-manifestation", name: "Divine Manifestation", sanskritName: "Sankalpa Shakti", description: "Set intentions and manifest your highest goals", category: "spirit", defaultDurationMinutes: 10, karmaPointsBase: 12 },
  { id: 11, slug: "sleep-optimization", name: "Sleep Optimization", sanskritName: "Nidra", description: "Deep rest for cellular repair", category: "body", defaultDurationMinutes: 0, karmaPointsBase: 10 },
];

export const PILLAR_SLUGS: readonly PillarSlug[] = PILLAR_DATA.map((p) => p.slug);
export const TOTAL_PILLARS = PILLAR_DATA.length;

const BY_SLUG = new Map<string, PillarData>(PILLAR_DATA.map((p) => [p.slug, p]));
const BY_ID = new Map<number, PillarData>(PILLAR_DATA.map((p) => [p.id, p]));

export function isPillarSlug(value: unknown): value is PillarSlug {
  return typeof value === "string" && BY_SLUG.has(value);
}

export function getPillarData(slug: string): PillarData | undefined {
  return BY_SLUG.get(slug);
}

/**
 * Resolves the loose shapes clients send: a slug, a numeric id, or (legacy)
 * a slug under the `pillarId` key. Null when nothing matches.
 */
export function resolvePillar(input: {
  pillarId?: unknown;
  pillarSlug?: unknown;
}): PillarData | null {
  if (typeof input.pillarSlug === "string" && BY_SLUG.has(input.pillarSlug)) {
    return BY_SLUG.get(input.pillarSlug)!;
  }
  if (typeof input.pillarId === "number" && BY_ID.has(input.pillarId)) {
    return BY_ID.get(input.pillarId)!;
  }
  if (typeof input.pillarId === "string" && BY_SLUG.has(input.pillarId)) {
    return BY_SLUG.get(input.pillarId)!;
  }
  return null;
}
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run shared/journey-domain/pillars.test.ts`
Expected: PASS.

- [ ] **Step 5: Replace the app constants with a wrapper**

`src/constants/pillars.ts` becomes:

```ts
import {
  Sunrise,
  Utensils,
  Brain,
  Wind,
  PersonStanding,
  Heart,
  Sun,
  HandHeart,
  Infinity,
  Sparkles,
  Moon,
} from "lucide-react";
import {
  PILLAR_DATA,
  type PillarCategory,
  type PillarData,
  type PillarSlug,
} from "@domain/pillars";

export { TOTAL_JOURNEY_DAYS } from "@domain/journey-day";
export type { PillarCategory, PillarSlug };

export interface Pillar extends PillarData {
  icon: typeof Sunrise;
  color: string;
  bgColor: string;
  /** Hero image path served from /public - used on rich pillar cards. */
  image: string;
}

type PillarUi = Pick<Pillar, "icon" | "color" | "bgColor" | "image">;

const UI: Record<PillarSlug, PillarUi> = {
  "morning-initiation": { icon: Sunrise, color: "#FFD700", bgColor: "bg-yellow-500/20", image: "/images/pillars/pillar-morning-initiation.jpg" },
  "nutrition-fasting": { icon: Utensils, color: "#4CAF50", bgColor: "bg-green-500/20", image: "/images/pillars/pillar-nutrition-fasting.jpg" },
  "thoughts-intention": { icon: Brain, color: "#9C27B0", bgColor: "bg-purple-500/20", image: "/images/pillars/pillar-thoughts-intention.jpg" },
  "breathing-meditation": { icon: Wind, color: "#00BCD4", bgColor: "bg-cyan-500/20", image: "/images/pillars/pillar-breathing-meditation.jpg" },
  "movement": { icon: PersonStanding, color: "#FF5722", bgColor: "bg-orange-500/20", image: "/images/pillars/pillar-movement.jpg" },
  "healing-meditation": { icon: Heart, color: "#E91E63", bgColor: "bg-pink-500/20", image: "/images/pillars/pillar-healing-meditation.jpg" },
  "gratitude": { icon: HandHeart, color: "#8BC34A", bgColor: "bg-lime-500/20", image: "/images/pillars/pillar-gratitude.jpg" },
  "sandhya-meditation": { icon: Sun, color: "#FFC107", bgColor: "bg-amber-500/20", image: "/images/pillars/pillar-sandhya-meditation.jpg" },
  "brahman-connection": { icon: Infinity, color: "#673AB7", bgColor: "bg-violet-500/20", image: "/images/pillars/pillar-brahman-connection.jpg" },
  "divine-manifestation": { icon: Sparkles, color: "#A855F7", bgColor: "bg-purple-500/20", image: "/images/pillars/pillar-divine-manifestation.jpg" },
  "sleep-optimization": { icon: Moon, color: "#3F51B5", bgColor: "bg-indigo-500/20", image: "/images/pillars/pillar-sleep-optimization.jpg" },
};

export const PILLARS: Pillar[] = PILLAR_DATA.map((p) => ({ ...p, ...UI[p.slug] }));

export const getPillarBySlug = (slug: string): Pillar | undefined =>
  PILLARS.find((p) => p.slug === slug);

export const getPillarsByCategory = (category: PillarCategory): Pillar[] =>
  PILLARS.filter((p) => p.category === category);
```

- [ ] **Step 6: Point the Lambdas at the shared file and delete the mirror**

`functions/data/checkin.ts` line 4:

```ts
import { resolvePillar } from '../../shared/journey-domain/pillars';
```

`functions/data/reports.ts` line 4:

```ts
import { TOTAL_PILLARS } from '../../shared/journey-domain/pillars';
```

Then: `git rm functions/lib/pillars.ts`

- [ ] **Step 7: Verify**

Run: `npx tsc --noEmit && npm test && npm run lint`
Expected: tsc 0, tests pass, lint reports no new errors (warnings about pre-existing `any` are fine).

- [ ] **Step 8: Commit**

```bash
git add shared/journey-domain/pillars.ts shared/journey-domain/pillars.test.ts src/constants/pillars.ts functions/data/checkin.ts functions/data/reports.ts
git commit -m "refactor(domain): one shared pillars table; app wrapper keeps icons and colours

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 6: Homepage flow derives from the pillars

**Files:**
- Modify: `src/components/features/landing/transformation-flow.tsx` (lines 3-21)

- [ ] **Step 1: Replace the hand-written list**

Replace lines 3-21 (the lucide import and the `flowSteps` const) with:

```ts
import { PILLARS } from "@/constants/pillars";

// One list, in the canonical pillar order. The names and order on the
// homepage journey strip and the pillar grid can no longer disagree.
const flowSteps = PILLARS.map((p) => ({
  name: p.name,
  desc: p.description,
  icon: p.icon,
  color: p.color,
}));
```

Keep the `useEffect, useRef, useState` import on line 3. The rest of the component reads `flowSteps[i].name/desc/icon/color` and needs no change.

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit && npm run lint`
Expected: exit 0. Then `npm run dev` and open `http://localhost:3000/`: the journey strip shows eleven steps in the order 5 AM Initiation, Vedic Nutrition + Fasting, Thoughts & Intention Reset, Breathing + Meditation, Movement Everyday, Healing Meditation, Gratitude Practice, Sandhya Meditation, Connection to Brahman, Divine Manifestation, Sleep Optimization, matching the pillar grid lower on the page. Stop the dev server afterwards (a leftover process on port 3000 breaks later runs).

- [ ] **Step 3: Commit**

```bash
git add src/components/features/landing/transformation-flow.tsx
git commit -m "fix(site): homepage journey strip derives from the canonical pillar list

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 7: Activity registry

**Files:**
- Create: `shared/journey-domain/activities.ts`
- Create: `shared/journey-domain/activities.test.ts`
- Create: `src/components/features/sessions/session-tabs.test.ts`

**Interfaces:**
- Produces: `ActivityId` (string union), `DayWindow`, `ActivityType`, `ActivityDestination`, `JourneyActivity`, `ACTIVITIES`, `ACTIVITY_IDS`, `getActivity(id: string): JourneyActivity | undefined`, `isActivityId(v): v is ActivityId`, `activityForPractice(token: string | null | undefined): JourneyActivity | undefined`.

- [ ] **Step 1: Write the failing registry test**

`shared/journey-domain/activities.test.ts`:

```ts
import { describe, expect, test } from "vitest";
import {
  ACTIVITIES,
  ACTIVITY_IDS,
  activityForPractice,
  getActivity,
  isActivityId,
} from "./activities";
import { PILLAR_SLUGS } from "./pillars";

describe("activity registry invariants", () => {
  test("ids are unique kebab-case", () => {
    expect(new Set(ACTIVITY_IDS).size).toBe(ACTIVITIES.length);
    for (const id of ACTIVITY_IDS) expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
  });
  test("every credited pillar exists", () => {
    for (const a of ACTIVITIES) {
      if (a.pillar) expect(PILLAR_SLUGS).toContain(a.pillar);
    }
  });
  test("durations ascend, are integers, and have at most one zero", () => {
    for (const a of ACTIVITIES) {
      expect(a.durations.length).toBeGreaterThan(0);
      for (let i = 0; i < a.durations.length; i++) {
        expect(Number.isInteger(a.durations[i])).toBe(true);
        if (i > 0) expect(a.durations[i]).toBeGreaterThan(a.durations[i - 1]);
      }
      expect(a.durations.filter((d) => d === 0).length).toBeLessThanOrEqual(1);
    }
  });
  test("windows are non-empty and anytime stands alone", () => {
    for (const a of ACTIVITIES) {
      expect(a.windows.length).toBeGreaterThan(0);
      if (a.windows.includes("anytime")) expect(a.windows).toEqual(["anytime"]);
    }
  });
  test("session destinations use unique practice tokens", () => {
    const tokens = ACTIVITIES.flatMap((a) =>
      a.destination.kind === "session" ? [a.destination.practice] : [],
    );
    expect(new Set(tokens).size).toBe(tokens.length);
  });
  test("credit preservation: the pillar each existing practice credits today", () => {
    const expected: Record<string, string | undefined> = {
      "morning-routine": "morning-initiation",
      dinacharya: "morning-initiation",
      breathing: "breathing-meditation",
      meditation: "healing-meditation",
      healing: "healing-meditation",
      nidra: "healing-meditation",
      "thought-reset": "thoughts-intention",
      "gratitude-practice": "gratitude",
      movement: "movement",
      yoga: "movement",
      fasting: "nutrition-fasting",
      sandhya: "sandhya-meditation",
      brahman: "brahman-connection",
      mantra: "brahman-connection",
      manasic: "brahman-connection",
      manifestation: "divine-manifestation",
      sleep: "sleep-optimization",
      dosha: undefined,
    };
    for (const [token, pillar] of Object.entries(expected)) {
      expect(activityForPractice(token)?.pillar, token).toBe(pillar);
    }
  });
  test("lookups", () => {
    expect(getActivity("breath-reset")?.durations).toEqual([3, 6, 10]);
    expect(getActivity("nope")).toBeUndefined();
    expect(isActivityId("mindful-meal")).toBe(true);
    expect(isActivityId("Mindful Meal")).toBe(false);
    expect(activityForPractice(null)).toBeUndefined();
    expect(activityForPractice("gratitude-practice")?.id).toBe("gratitude");
  });
  test("mindful-meal and weekly-reflection are the only non-session, non-journal activities", () => {
    const ids = ACTIVITIES.filter(
      (a) => a.destination.kind === "inline" || a.destination.kind === "route",
    ).map((a) => a.id);
    expect(ids.sort()).toEqual(["mindful-meal", "weekly-reflection"]);
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run shared/journey-domain/activities.test.ts`
Expected: FAIL, cannot resolve `./activities`.

- [ ] **Step 3: Implement the registry**

`shared/journey-domain/activities.ts`:

```ts
// The activity registry: what a person can actually do, one row per
// schedulable unit. Pillars are what an activity CREDITS (karma, streak,
// badges), never what it is. Curriculum and the planner reference ids from
// this file only; the `destination` says how the app fulfils an activity.
//
// Durations and credits mirror the session definitions and the bespoke
// practice components. Changing a credit here changes karma for users:
// treat every `pillar` value as a product decision.

import type { PhaseId } from "./phases";
import type { PillarSlug } from "./pillars";

export type DayWindow = "morning" | "daytime" | "evening" | "anytime";

export type ActivityType =
  | "guided"
  | "reflection"
  | "lifestyle"
  | "checkin"
  | "assessment";

export type ActivityDestination =
  | { kind: "session"; practice: string }
  | { kind: "journal"; action: "gratitude" | "intention" }
  | { kind: "route"; href: string }
  | { kind: "inline" };

export type ActivityId =
  | "morning-core"
  | "dinacharya"
  | "breath-reset"
  | "meditation"
  | "healing"
  | "yoga-nidra"
  | "thought-reset"
  | "intention"
  | "gratitude"
  | "gratitude-journal"
  | "movement"
  | "yoga-flow"
  | "fasting-window"
  | "mindful-meal"
  | "sandhya"
  | "brahman"
  | "mantra"
  | "manasic-puja"
  | "manifestation"
  | "sleep-prep"
  | "weekly-reflection"
  | "dosha-quiz";

export interface JourneyActivity {
  id: ActivityId;
  title: string;
  /** The pillar this activity credits. Absent for activities that credit nothing. */
  pillar?: PillarSlug;
  type: ActivityType;
  /** Windows the planner may place it in. `anytime` is always alone. */
  windows: DayWindow[];
  /** Minutes, ascending. A single 0 means untimed. */
  durations: number[];
  destination: ActivityDestination;
  /** Registry-level floor. The curriculum may raise it, never lower it. */
  availableFrom?: { phase?: PhaseId; day?: number };
}

const session = (practice: string): ActivityDestination => ({ kind: "session", practice });

export const ACTIVITIES: readonly JourneyActivity[] = [
  { id: "morning-core", title: "Morning Practice", pillar: "morning-initiation", type: "guided", windows: ["morning"], durations: [6, 12, 20], destination: session("morning-routine") },
  { id: "dinacharya", title: "Dinacharya Checklist", pillar: "morning-initiation", type: "checkin", windows: ["morning"], durations: [5], destination: session("dinacharya") },
  { id: "breath-reset", title: "Breath Reset", pillar: "breathing-meditation", type: "guided", windows: ["anytime"], durations: [3, 6, 10], destination: session("breathing") },
  { id: "meditation", title: "Meditation", pillar: "healing-meditation", type: "guided", windows: ["morning", "evening"], durations: [5, 10, 20], destination: session("meditation") },
  { id: "healing", title: "Healing Practice", pillar: "healing-meditation", type: "guided", windows: ["evening"], durations: [5, 10, 20], destination: session("healing") },
  { id: "yoga-nidra", title: "Yoga Nidra", pillar: "healing-meditation", type: "guided", windows: ["evening"], durations: [10, 20, 30], destination: session("nidra") },
  { id: "thought-reset", title: "Thought Reset", pillar: "thoughts-intention", type: "reflection", windows: ["anytime"], durations: [3, 5, 10], destination: session("thought-reset") },
  { id: "intention", title: "Set an Intention", pillar: "thoughts-intention", type: "reflection", windows: ["morning"], durations: [3], destination: { kind: "journal", action: "intention" } },
  { id: "gratitude", title: "Gratitude Practice", pillar: "gratitude", type: "reflection", windows: ["evening"], durations: [3, 5, 10], destination: session("gratitude-practice") },
  { id: "gratitude-journal", title: "Gratitude Journal", pillar: "gratitude", type: "reflection", windows: ["evening"], durations: [3], destination: { kind: "journal", action: "gratitude" } },
  { id: "movement", title: "Movement", pillar: "movement", type: "guided", windows: ["morning", "daytime"], durations: [15], destination: session("movement") },
  { id: "yoga-flow", title: "Yoga Flow", pillar: "movement", type: "guided", windows: ["morning", "daytime"], durations: [15], destination: session("yoga") },
  { id: "fasting-window", title: "Fasting Window", pillar: "nutrition-fasting", type: "lifestyle", windows: ["daytime"], durations: [0], destination: session("fasting") },
  { id: "mindful-meal", title: "One Mindful Meal", pillar: "nutrition-fasting", type: "lifestyle", windows: ["daytime"], durations: [0], destination: { kind: "inline" } },
  { id: "sandhya", title: "Sandhya", pillar: "sandhya-meditation", type: "guided", windows: ["morning", "evening"], durations: [12], destination: session("sandhya") },
  { id: "brahman", title: "Connection to Brahman", pillar: "brahman-connection", type: "guided", windows: ["evening"], durations: [5, 10, 15], destination: session("brahman") },
  { id: "mantra", title: "Mantra Japa", pillar: "brahman-connection", type: "guided", windows: ["anytime"], durations: [11], destination: session("mantra") },
  { id: "manasic-puja", title: "Manasic Puja", pillar: "brahman-connection", type: "guided", windows: ["morning", "evening"], durations: [5, 10], destination: session("manasic") },
  { id: "manifestation", title: "Manifestation", pillar: "divine-manifestation", type: "reflection", windows: ["morning", "evening"], durations: [7], destination: session("manifestation") },
  { id: "sleep-prep", title: "Sleep Preparation", pillar: "sleep-optimization", type: "guided", windows: ["evening"], durations: [10, 20, 30], destination: session("sleep") },
  { id: "weekly-reflection", title: "Phase Reflection", type: "reflection", windows: ["evening"], durations: [5], destination: { kind: "route", href: "/dashboard" } },
  { id: "dosha-quiz", title: "Dosha Quiz", type: "assessment", windows: ["anytime"], durations: [3], destination: session("dosha") },
];

export const ACTIVITY_IDS: readonly ActivityId[] = ACTIVITIES.map((a) => a.id);

const BY_ID = new Map<string, JourneyActivity>(ACTIVITIES.map((a) => [a.id, a]));
const BY_PRACTICE = new Map<string, JourneyActivity>(
  ACTIVITIES.flatMap((a) =>
    a.destination.kind === "session" ? [[a.destination.practice, a] as const] : [],
  ),
);

export function isActivityId(value: unknown): value is ActivityId {
  return typeof value === "string" && BY_ID.has(value);
}

export function getActivity(id: string): JourneyActivity | undefined {
  return BY_ID.get(id);
}

/** The activity a `?practice=<token>` session fulfils, if any. */
export function activityForPractice(
  token: string | null | undefined,
): JourneyActivity | undefined {
  return token ? BY_PRACTICE.get(token) : undefined;
}
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run shared/journey-domain/activities.test.ts`
Expected: PASS.

- [ ] **Step 5: Write the cross-check against the sessions index and the definitions**

`src/components/features/sessions/session-tabs.test.ts`:

```ts
// Ties the registry to the code it points at: every session destination is a
// real ?practice= token, and every engine definition credits the pillar the
// registry says it does. A renamed practice or a changed pillarSlug fails
// here before it silently changes karma for users.
import { describe, expect, test } from "vitest";
import { ACTIVITIES, activityForPractice } from "@domain/activities";
import { SESSION_TABS } from "./session-tabs";
import { MEDITATION_SESSION } from "./definitions/meditation";
import { NIDRA_SESSION } from "./definitions/nidra";
import { SLEEP_SESSION } from "./definitions/sleep";
import { SANDHYA_SESSION } from "./definitions/sandhya";
import { BRAHMAN_SESSION } from "./definitions/brahman";
import { MORNING_SESSION } from "./definitions/morning";
import { THOUGHT_RESET_SESSION } from "./definitions/thought-reset";
import { STANDALONE_GRATITUDE_SESSION } from "./definitions/standalone-gratitude";
import { HEALING_SESSION } from "./definitions/healing";

describe("registry <-> sessions index", () => {
  test("every session destination is a real practice token", () => {
    const tokens = new Set(SESSION_TABS.map((t) => t.key ?? t.slug));
    for (const a of ACTIVITIES) {
      if (a.destination.kind === "session") {
        expect(tokens.has(a.destination.practice), a.id).toBe(true);
      }
    }
  });
  test("engine definitions credit the registry pillar", () => {
    const pairs: [string, { pillarSlug?: string }][] = [
      ["meditation", MEDITATION_SESSION],
      ["nidra", NIDRA_SESSION],
      ["sleep", SLEEP_SESSION],
      ["sandhya", SANDHYA_SESSION],
      ["brahman", BRAHMAN_SESSION],
      ["morning-routine", MORNING_SESSION],
      ["thought-reset", THOUGHT_RESET_SESSION],
      ["gratitude-practice", STANDALONE_GRATITUDE_SESSION],
      ["healing", HEALING_SESSION],
    ];
    for (const [token, def] of pairs) {
      expect(activityForPractice(token)?.pillar, token).toBe(def.pillarSlug);
    }
  });
});
```

- [ ] **Step 6: Run it**

Run: `npx vitest run src/components/features/sessions/session-tabs.test.ts`
Expected: PASS. If importing `./session-tabs` fails in the node environment because a transitive import touches `window` at module scope, add at the top of the test:

```ts
import { vi } from "vitest";
vi.mock("next/navigation", () => ({ useSearchParams: () => null, useRouter: () => ({ push() {} }) }));
```

and re-run. If a different module is the culprit, mock that module the same way; the test must import the real `SESSION_TABS`.

- [ ] **Step 7: Commit**

```bash
git add shared/journey-domain/activities.ts shared/journey-domain/activities.test.ts src/components/features/sessions/session-tabs.test.ts
git commit -m "feat(domain): activity registry mapping every existing practice, with credit-preservation tests

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 8: Occurrence ids and the shared index

**Files:**
- Create: `shared/journey-domain/occurrence.ts`
- Create: `shared/journey-domain/occurrence.test.ts`
- Create: `shared/journey-domain/index.ts`

**Interfaces:**
- Produces: `makeOccurrenceId(journeyDay: number, window: DayWindow, activityId: ActivityId): string`, `parseOccurrenceId(value: unknown): { journeyDay: number; window: DayWindow; activityId: ActivityId } | null`.

- [ ] **Step 1: Write the failing test**

`shared/journey-domain/occurrence.test.ts`:

```ts
import { describe, expect, test } from "vitest";
import { makeOccurrenceId, parseOccurrenceId } from "./occurrence";

describe("occurrence ids", () => {
  test("format pads the day to two digits", () => {
    expect(makeOccurrenceId(8, "morning", "breath-reset")).toBe("d08:morning:breath-reset");
    expect(makeOccurrenceId(48, "evening", "sleep-prep")).toBe("d48:evening:sleep-prep");
    expect(makeOccurrenceId(0, "anytime", "thought-reset")).toBe("d00:anytime:thought-reset");
    expect(makeOccurrenceId(120, "anytime", "mantra")).toBe("d120:anytime:mantra");
  });
  test("round trip", () => {
    expect(parseOccurrenceId("d08:morning:breath-reset")).toEqual({
      journeyDay: 8,
      window: "morning",
      activityId: "breath-reset",
    });
  });
  test("rejects malformed, unknown window, unknown activity, non-string", () => {
    expect(parseOccurrenceId("8:morning:breath-reset")).toBeNull();
    expect(parseOccurrenceId("d8:morning:breath-reset")).toBeNull();
    expect(parseOccurrenceId("d08:noon:breath-reset")).toBeNull();
    expect(parseOccurrenceId("d08:morning:not-an-activity")).toBeNull();
    expect(parseOccurrenceId(42)).toBeNull();
    expect(parseOccurrenceId(null)).toBeNull();
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run shared/journey-domain/occurrence.test.ts`
Expected: FAIL, cannot resolve `./occurrence`.

- [ ] **Step 3: Implement**

`shared/journey-domain/occurrence.ts`:

```ts
// An occurrence is one prescribed (or ad-hoc) instance of an activity on
// one journey day in one window. Completion is recorded per occurrence, so
// the same activity can be done morning and evening and both count.

import { isActivityId, type ActivityId, type DayWindow } from "./activities";

const WINDOWS: readonly DayWindow[] = ["morning", "daytime", "evening", "anytime"];
const PATTERN = /^d(\d{2,}):(morning|daytime|evening|anytime):([a-z][a-z0-9-]*)$/;

export interface ParsedOccurrence {
  journeyDay: number;
  window: DayWindow;
  activityId: ActivityId;
}

export function makeOccurrenceId(
  journeyDay: number,
  window: DayWindow,
  activityId: ActivityId,
): string {
  const day = String(Math.max(0, Math.floor(journeyDay))).padStart(2, "0");
  return `d${day}:${window}:${activityId}`;
}

export function parseOccurrenceId(value: unknown): ParsedOccurrence | null {
  if (typeof value !== "string") return null;
  const m = PATTERN.exec(value);
  if (!m) return null;
  const window = m[2] as DayWindow;
  if (!WINDOWS.includes(window)) return null;
  if (!isActivityId(m[3])) return null;
  return { journeyDay: Number(m[1]), window, activityId: m[3] };
}
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run shared/journey-domain/occurrence.test.ts`
Expected: PASS.

- [ ] **Step 5: Add the index**

`shared/journey-domain/index.ts`:

```ts
export * from "./journey-day";
export * from "./phases";
export * from "./pillars";
export * from "./activities";
export * from "./occurrence";
```

(`curriculum` is added to this list in Task 15.)

- [ ] **Step 6: Commit**

```bash
git add shared/journey-domain/occurrence.ts shared/journey-domain/occurrence.test.ts shared/journey-domain/index.ts
git commit -m "feat(domain): occurrence ids (day:window:activity) and the shared index

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 9: Ledger table and the recordCompletion library

**Files:**
- Modify: `sst.config.ts` (after the `focusPillars` table, line 232)
- Create: `functions/lib/activity-completion.ts`
- Create: `functions/lib/activity-completion.test.ts`

**Interfaces:**
- Produces:
  - `CompletionValidationError extends Error`
  - `CompletionFields { activityId: ActivityId; occurrenceId: string | null; runId: string | null }`
  - `parseCompletionFields(body: Record<string, unknown>): CompletionFields | null` - null when the caller sent neither `activityId` nor `occurrenceId`; throws `CompletionValidationError` on malformed input
  - `CompletionSource = 'session' | 'journal' | 'checkin' | 'inline'`
  - `sourceForCheckin(activityId: ActivityId): 'session' | 'checkin'`
  - `ActivityCompletion` record type (spec 5.3)
  - `recordCompletion({ userId, fields, source, durationMinutes?, now? }): Promise<{ recorded: boolean; completion: ActivityCompletion }>`
  - `listCompletions(userId: string, dateKey: string): Promise<ActivityCompletion[]>`
- Plan-level refinement of spec 5.5: `journeyDay` and `phaseId` come from the occurrence id when the client sends one (the planner derived that day from the journey record already). When the client sends only `activityId`, the server reads the active journey, computes today's day, and builds `d{day}:anytime:{activityId}`. Routes that call this must link `Journeys`.

- [ ] **Step 1: Declare the table**

In `sst.config.ts`, after the `focusPillars` declaration (ends line 232), add:

```ts
    // Activity completion ledger: one row per (user, date, occurrence).
    // Keyed so "today's completions" is a single Query with begins_with.
    const activityCompletions = new sst.aws.Dynamo("ActivityCompletions", {
      fields: {
        userId: "string",
        sk: "string",
      },
      primaryIndex: { hashKey: "userId", rangeKey: "sk" },
    });
```

- [ ] **Step 2: Write the failing library test**

`functions/lib/activity-completion.test.ts`:

```ts
import { beforeEach, describe, expect, test, vi } from "vitest";

const send = vi.fn();

vi.mock("sst", () => ({
  Resource: {
    ActivityCompletions: { name: "ActivityCompletions" },
    Journeys: { name: "Journeys" },
  },
}));

vi.mock("./utils", () => ({
  db: { send: (...a: unknown[]) => send(...a) },
}));

import {
  CompletionValidationError,
  listCompletions,
  parseCompletionFields,
  recordCompletion,
  sourceForCheckin,
} from "./activity-completion";

const NOW = new Date("2026-09-10T12:00:00Z");

beforeEach(() => send.mockReset());

describe("parseCompletionFields", () => {
  test("null when the caller sent no ledger fields", () => {
    expect(parseCompletionFields({ pillarSlug: "movement" })).toBeNull();
  });
  test("accepts activityId alone", () => {
    expect(parseCompletionFields({ activityId: "movement" })).toEqual({
      activityId: "movement",
      occurrenceId: null,
      runId: null,
    });
  });
  test("accepts a matching occurrence and runId", () => {
    expect(
      parseCompletionFields({
        activityId: "meditation",
        occurrenceId: "d03:morning:meditation",
        runId: "run-1",
      }),
    ).toEqual({ activityId: "meditation", occurrenceId: "d03:morning:meditation", runId: "run-1" });
  });
  test("rejects unknown activity, malformed occurrence, mismatched occurrence, disallowed window", () => {
    expect(() => parseCompletionFields({ activityId: "nope" })).toThrow(CompletionValidationError);
    expect(() => parseCompletionFields({ activityId: "meditation", occurrenceId: "x" })).toThrow(CompletionValidationError);
    expect(() => parseCompletionFields({ activityId: "meditation", occurrenceId: "d03:morning:healing" })).toThrow(CompletionValidationError);
    expect(() => parseCompletionFields({ activityId: "healing", occurrenceId: "d03:morning:healing" })).toThrow(CompletionValidationError);
  });
  test("anytime is always an allowed window", () => {
    expect(parseCompletionFields({ activityId: "healing", occurrenceId: "d03:anytime:healing" })?.occurrenceId).toBe("d03:anytime:healing");
  });
});

describe("sourceForCheckin", () => {
  test("session for practices, checkin otherwise", () => {
    expect(sourceForCheckin("meditation")).toBe("session");
    expect(sourceForCheckin("gratitude-journal")).toBe("checkin");
  });
});

describe("recordCompletion", () => {
  test("writes a conditional put with derived fields", async () => {
    send.mockResolvedValueOnce({});
    const r = await recordCompletion({
      userId: "user-a",
      fields: { activityId: "meditation", occurrenceId: "d08:morning:meditation", runId: "run-1" },
      source: "session",
      durationMinutes: 10,
      now: NOW,
    });
    expect(r.recorded).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
    const input = send.mock.calls[0][0].input;
    expect(input.TableName).toBe("ActivityCompletions");
    expect(input.ConditionExpression).toBe("attribute_not_exists(sk)");
    expect(input.Item).toEqual({
      userId: "user-a",
      sk: "2026-09-10#d08:morning:meditation",
      dateKey: "2026-09-10",
      journeyDay: 8,
      phaseId: "cleansing",
      occurrenceId: "d08:morning:meditation",
      activityId: "meditation",
      window: "morning",
      source: "session",
      runId: "run-1",
      durationMinutes: 10,
      occurredAt: "2026-09-10T12:00:00.000Z",
    });
  });
  test("a second write for the same occurrence is a no-op", async () => {
    const e = Object.assign(new Error("cond"), { name: "ConditionalCheckFailedException" });
    send.mockRejectedValueOnce(e);
    const r = await recordCompletion({
      userId: "user-a",
      fields: { activityId: "meditation", occurrenceId: "d08:morning:meditation", runId: null },
      source: "session",
      now: NOW,
    });
    expect(r.recorded).toBe(false);
  });
  test("other errors propagate", async () => {
    send.mockRejectedValueOnce(new Error("boom"));
    await expect(
      recordCompletion({
        userId: "user-a",
        fields: { activityId: "meditation", occurrenceId: "d08:morning:meditation", runId: null },
        source: "session",
        now: NOW,
      }),
    ).rejects.toThrow("boom");
  });
  test("without an occurrence it reads the journey and builds an anytime occurrence", async () => {
    const start = new Date(NOW.getTime() - 4 * 86400000).toISOString();
    send.mockResolvedValueOnce({ Items: [{ isActive: true, startDate: start }] }); // Journeys query
    send.mockResolvedValueOnce({}); // Put
    const r = await recordCompletion({
      userId: "user-a",
      fields: { activityId: "thought-reset", occurrenceId: null, runId: null },
      source: "journal",
      now: NOW,
    });
    expect(send.mock.calls[0][0].input.TableName).toBe("Journeys");
    expect(r.completion.occurrenceId).toBe("d05:anytime:thought-reset");
    expect(r.completion.journeyDay).toBe(5);
  });
  test("no journey gives day 0", async () => {
    send.mockResolvedValueOnce({ Items: [] });
    send.mockResolvedValueOnce({});
    const r = await recordCompletion({
      userId: "user-a",
      fields: { activityId: "dosha-quiz", occurrenceId: null, runId: null },
      source: "session",
      now: NOW,
    });
    expect(r.completion.occurrenceId).toBe("d00:anytime:dosha-quiz");
  });
});

describe("listCompletions", () => {
  test("queries the user's rows for one date", async () => {
    send.mockResolvedValueOnce({ Items: [{ sk: "2026-09-10#d08:morning:meditation" }] });
    const rows = await listCompletions("user-a", "2026-09-10");
    const input = send.mock.calls[0][0].input;
    expect(input.KeyConditionExpression).toBe("userId = :u AND begins_with(sk, :d)");
    expect(input.ExpressionAttributeValues).toEqual({ ":u": "user-a", ":d": "2026-09-10#" });
    expect(rows).toHaveLength(1);
  });
});
```

- [ ] **Step 3: Run it to verify it fails**

Run: `npx vitest run functions/lib/activity-completion.test.ts`
Expected: FAIL, cannot resolve `./activity-completion`.

- [ ] **Step 4: Implement the library**

`functions/lib/activity-completion.ts`:

```ts
// The activity completion ledger: validation, one write path, one read.
//
// Every handler that can complete an activity (check-in, journal, the
// inline endpoint) calls recordCompletion. The ledger is additive: it never
// replaces a check-in or a journal row, and never touches karma or streaks.

import { Resource } from 'sst';
import { PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { db } from './utils';
import {
  getActivity,
  type ActivityId,
  type DayWindow,
} from '../../shared/journey-domain/activities';
import { makeOccurrenceId, parseOccurrenceId } from '../../shared/journey-domain/occurrence';
import { getJourneyPhase, type PhaseId } from '../../shared/journey-domain/phases';
import { dateKeyFor, journeyDayFor } from '../../shared/journey-domain/journey-day';

export class CompletionValidationError extends Error {}

export type CompletionSource = 'session' | 'journal' | 'checkin' | 'inline';

export interface CompletionFields {
  activityId: ActivityId;
  occurrenceId: string | null;
  runId: string | null;
}

export interface ActivityCompletion {
  userId: string;
  sk: string;
  dateKey: string;
  journeyDay: number;
  phaseId: PhaseId;
  occurrenceId: string;
  activityId: ActivityId;
  window: DayWindow;
  source: CompletionSource;
  runId?: string;
  durationMinutes?: number;
  occurredAt: string;
}

/**
 * Reads the optional ledger fields off a request body. Returns null when
 * the caller sent none (legacy clients keep working). Throws on anything
 * malformed so the handler can answer 400 before writing anything.
 */
export function parseCompletionFields(
  body: Record<string, unknown>,
): CompletionFields | null {
  const { activityId, occurrenceId, runId } = body;
  if (activityId === undefined && occurrenceId === undefined) return null;

  const activity = typeof activityId === 'string' ? getActivity(activityId) : undefined;
  if (!activity) throw new CompletionValidationError('Unknown activityId');

  let occ: string | null = null;
  if (occurrenceId !== undefined && occurrenceId !== null) {
    const parsed = parseOccurrenceId(occurrenceId);
    if (!parsed) throw new CompletionValidationError('Malformed occurrenceId');
    if (parsed.activityId !== activity.id)
      throw new CompletionValidationError('occurrenceId does not match activityId');
    const allowed =
      parsed.window === 'anytime' ||
      activity.windows.includes('anytime') ||
      activity.windows.includes(parsed.window);
    if (!allowed) throw new CompletionValidationError('Window not allowed for this activity');
    occ = occurrenceId as string;
  }

  return {
    activityId: activity.id,
    occurrenceId: occ,
    runId: typeof runId === 'string' && runId.length > 0 ? runId : null,
  };
}

/** Practices are `session`; everything else arriving via check-in is `checkin`. */
export function sourceForCheckin(activityId: ActivityId): 'session' | 'checkin' {
  return getActivity(activityId)?.destination.kind === 'session' ? 'session' : 'checkin';
}

async function currentJourneyDay(userId: string, now: Date): Promise<number> {
  const res = await db.send(new QueryCommand({
    TableName: Resource.Journeys.name,
    IndexName: 'userId-index',
    KeyConditionExpression: 'userId = :u',
    ExpressionAttributeValues: { ':u': userId },
  }));
  const active = (res.Items || []).find((j: any) => j.isActive);
  return journeyDayFor(active?.startDate ?? null, now);
}

export async function recordCompletion(args: {
  userId: string;
  fields: CompletionFields;
  source: CompletionSource;
  durationMinutes?: number | null;
  now?: Date;
}): Promise<{ recorded: boolean; completion: ActivityCompletion }> {
  const now = args.now ?? new Date();
  const { activityId, runId } = args.fields;

  const occurrenceId =
    args.fields.occurrenceId ??
    makeOccurrenceId(await currentJourneyDay(args.userId, now), 'anytime', activityId);
  const parsed = parseOccurrenceId(occurrenceId)!;
  const dateKey = dateKeyFor(now);

  const completion: ActivityCompletion = {
    userId: args.userId,
    sk: `${dateKey}#${occurrenceId}`,
    dateKey,
    journeyDay: parsed.journeyDay,
    phaseId: getJourneyPhase(parsed.journeyDay).id,
    occurrenceId,
    activityId,
    window: parsed.window,
    source: args.source,
    ...(runId ? { runId } : {}),
    ...(args.durationMinutes ? { durationMinutes: args.durationMinutes } : {}),
    occurredAt: now.toISOString(),
  };

  try {
    await db.send(new PutCommand({
      TableName: Resource.ActivityCompletions.name,
      Item: completion,
      ConditionExpression: 'attribute_not_exists(sk)',
    }));
    return { recorded: true, completion };
  } catch (e: any) {
    if (e?.name === 'ConditionalCheckFailedException') return { recorded: false, completion };
    throw e;
  }
}

export async function listCompletions(
  userId: string,
  dateKey: string,
): Promise<ActivityCompletion[]> {
  const res = await db.send(new QueryCommand({
    TableName: Resource.ActivityCompletions.name,
    KeyConditionExpression: 'userId = :u AND begins_with(sk, :d)',
    ExpressionAttributeValues: { ':u': userId, ':d': `${dateKey}#` },
  }));
  return (res.Items || []) as ActivityCompletion[];
}
```

- [ ] **Step 5: Run the test**

Run: `npx vitest run functions/lib/activity-completion.test.ts`
Expected: PASS, 12 tests.

- [ ] **Step 6: Typecheck**

Run: `npx tsc --noEmit`
Expected: exit 0. (`Resource.ActivityCompletions` types are generated by SST on the next deploy; if tsc complains about it, run `npx sst types --stage dev` or fall back to `(Resource as any).ActivityCompletions.name` in the two places, and remove the cast after Task 17's deploy.)

- [ ] **Step 7: Commit**

```bash
git add sst.config.ts functions/lib/activity-completion.ts functions/lib/activity-completion.test.ts
git commit -m "feat(ledger): ActivityCompletions table and recordCompletion library

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 10: Check-in handler writes the ledger

**Files:**
- Modify: `functions/data/checkin.ts` (POST branch, lines 217-258 and the final `return ok`)
- Modify: `sst.config.ts` (line 469 `checkinLink`)
- Create: `functions/data/checkin.handler.test.ts`

**Interfaces:**
- Consumes: `parseCompletionFields`, `recordCompletion`, `sourceForCheckin`, `CompletionValidationError` from Task 9.
- Produces: `POST /data/checkin` accepts optional `activityId`, `occurrenceId`, `runId`; the response gains `completionRecorded: boolean | undefined` on both the dedupe path and the full path.

- [ ] **Step 1: Write the failing handler test**

`functions/data/checkin.handler.test.ts`:

```ts
// The check-in handler must write the ledger on BOTH branches: the normal
// path and the same-pillar-same-day dedupe path. Meditation then Healing on
// one day is one check-in and two completions.
import { beforeEach, describe, expect, test, vi } from "vitest";

const send = vi.fn();

vi.mock("sst", () => ({
  Resource: {
    DailyCheckins: { name: "DailyCheckins" },
    Streaks: { name: "Streaks" },
    KarmaTransactions: { name: "KarmaTransactions" },
    UserBadges: { name: "UserBadges" },
    Journeys: { name: "Journeys" },
    ActivityCompletions: { name: "ActivityCompletions" },
  },
}));

vi.mock("../lib/utils", () => ({
  db: { send: (...a: unknown[]) => send(...a) },
  CORS_HEADERS: {},
  ok: (body: unknown) => ({ statusCode: 200, headers: {}, body: JSON.stringify(body) }),
  err: (statusCode: number, error: string) => ({ statusCode, headers: {}, body: JSON.stringify({ error }) }),
  parseBody: (e: { body?: string }) => JSON.parse(e.body ?? "{}"),
  generateId: () => "generated-id",
  getUserFromEvent: async () => ({ id: "user-a" }),
}));

vi.mock("../lib/events", () => ({ emit: () => Promise.resolve(), EventType: { CHECKIN_COMPLETED: "x" } }));

import { handler } from "./checkin";

function post(body: Record<string, unknown>) {
  return handler({ requestContext: { http: { method: "POST" } }, headers: {}, body: JSON.stringify(body) });
}

const putsTo = (table: string) =>
  send.mock.calls.filter((c) => c[0]?.input?.TableName === table && c[0]?.constructor?.name === "PutCommand");

beforeEach(() => send.mockReset());

describe("check-in + ledger", () => {
  test("legacy body without ledger fields writes no ledger row", async () => {
    send.mockResolvedValueOnce({ Items: [] }); // dedupe query
    send.mockResolvedValue({ Items: [] });     // everything after
    const res = await post({ pillarSlug: "movement" });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).completionRecorded).toBeUndefined();
    expect(putsTo("ActivityCompletions")).toHaveLength(0);
  });

  test("dedupe path still writes the ledger row", async () => {
    send.mockResolvedValueOnce({ Items: [{ id: "existing" }] }); // dedupe hit
    send.mockResolvedValueOnce({});                               // ledger put
    const res = await post({
      pillarSlug: "healing-meditation",
      activityId: "healing",
      occurrenceId: "d03:evening:healing",
    });
    const body = JSON.parse(res.body);
    expect(body.alreadyCheckedIn).toBe(true);
    expect(body.completionRecorded).toBe(true);
    expect(putsTo("ActivityCompletions")).toHaveLength(1);
    expect(putsTo("ActivityCompletions")[0][0].input.Item.source).toBe("session");
  });

  test("bad ledger fields are a 400 before any write", async () => {
    const res = await post({ pillarSlug: "movement", activityId: "not-real" });
    expect(res.statusCode).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run functions/data/checkin.handler.test.ts`
Expected: the second and third tests FAIL (no `completionRecorded`, no 400).

- [ ] **Step 3: Implement**

In `functions/data/checkin.ts` add the import:

```ts
import {
  CompletionValidationError,
  parseCompletionFields,
  recordCompletion,
  sourceForCheckin,
} from '../lib/activity-completion';
```

In the POST branch, immediately after `const { pillarId, pillarSlug, durationMinutes, notes, moodBefore, moodAfter } = body;` add:

```ts
    // Optional ledger fields (activityId, occurrenceId, runId). Validated
    // before any write so a bad request never half-completes.
    let completionFields;
    try {
      completionFields = parseCompletionFields(body);
    } catch (e) {
      if (e instanceof CompletionValidationError) return err(400, e.message);
      throw e;
    }
    const ledger = async (): Promise<boolean | undefined> => {
      if (!completionFields) return undefined;
      const r = await recordCompletion({
        userId: user.id,
        fields: completionFields,
        source: sourceForCheckin(completionFields.activityId),
        durationMinutes: typeof durationMinutes === 'number' ? durationMinutes : null,
        now,
      });
      return r.recorded;
    };
```

Move `const now = new Date();` above this block (it is currently declared after the pillar resolution; the ledger closure needs it).

In the dedupe branch change the return to:

```ts
      return ok({
        success: true,
        checkinId: existing.Items![0].id,
        karmaAwarded: 0,
        alreadyCheckedIn: true,
        streakEvent: null,
        streak: null,
        completionRecorded: await ledger(),
      });
```

In the final return add the field:

```ts
    return ok({
      success: true,
      checkinId: id,
      karmaAwarded: pillar.karmaPointsBase,
      streakEvent,
      streak: streakAfter,
      newBadges: newBadges.map((b) => ({
        id: b.id,
        name: b.name,
        description: b.description,
        karmaBonus: b.karmaBonus,
      })),
      completionRecorded: await ledger(),
    });
```

- [ ] **Step 4: Link the table**

In `sst.config.ts` line 469:

```ts
    const checkinLink = [dailyCheckins, streaks, karmaTransactions, userBadges, journeys, jwtSecret, events, activityCompletions];
```

- [ ] **Step 5: Run the tests**

Run: `npx vitest run functions/data/checkin.handler.test.ts && npx tsc --noEmit`
Expected: PASS, tsc 0.

- [ ] **Step 6: Commit**

```bash
git add functions/data/checkin.ts functions/data/checkin.handler.test.ts sst.config.ts
git commit -m "feat(ledger): check-in handler records activity completions on both branches

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 11: Journal handler writes the ledger

**Files:**
- Modify: `functions/data/journal.ts` (POST branch)
- Modify: `sst.config.ts` (line 516 `journalLink`)
- Modify: `functions/data/journal.handler.test.ts` (append a describe block)

**Interfaces:**
- Consumes: Task 9 library.
- Produces: `POST /data/journal` ops `gratitude`, `intention`, `thought-reset`, `standalone-gratitude` accept optional `activityId`, `occurrenceId`, `runId`; every success response gains `completionRecorded`.

- [ ] **Step 1: Write the failing test**

Append to `functions/data/journal.handler.test.ts` (inside the file, after the existing describes). Also add `Journeys: { name: "Journeys" }` and `ActivityCompletions: { name: "ActivityCompletions" }` to the `Resource` mock at the top of that file.

```ts
describe("journal + ledger", () => {
  test("gratitude with ledger fields writes the row after the journal write", async () => {
    send.mockResolvedValueOnce({ Items: [] }); // existing-entry query
    send.mockResolvedValueOnce({});            // gratitude put
    send.mockResolvedValueOnce({});            // ledger put
    const res = await post({
      type: "gratitude",
      gratitude1: "sun",
      activityId: "gratitude-journal",
      occurrenceId: "d06:evening:gratitude-journal",
    });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).completionRecorded).toBe(true);
    const ledger = send.mock.calls[2][0].input;
    expect(ledger.TableName).toBe("ActivityCompletions");
    expect(ledger.Item.source).toBe("journal");
  });
  test("intention without ledger fields is unchanged", async () => {
    send.mockResolvedValueOnce({ Items: [] });
    send.mockResolvedValueOnce({});
    const res = await post({ type: "intention", intentionText: "steady" });
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(res.body).completionRecorded).toBeUndefined();
    expect(send).toHaveBeenCalledTimes(2);
  });
  test("bad ledger fields are a 400 before any write", async () => {
    const res = await post({ type: "intention", intentionText: "x", activityId: "nope" });
    expect(res.statusCode).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run functions/data/journal.handler.test.ts`
Expected: the three new tests FAIL.

- [ ] **Step 3: Implement**

In `functions/data/journal.ts` add the import:

```ts
import {
  CompletionValidationError,
  parseCompletionFields,
  recordCompletion,
} from '../lib/activity-completion';
```

In the POST branch, right after `const today = todayIso();`, add:

```ts
    // Optional ledger fields. Validated up front; written only after the
    // journal write succeeds (never on a 409 conflict).
    let completionFields;
    try {
      completionFields = parseCompletionFields(body);
    } catch (e) {
      if (e instanceof CompletionValidationError) return err(400, e.message);
      throw e;
    }
    const ledger = async (): Promise<boolean | undefined> => {
      if (!completionFields) return undefined;
      const r = await recordCompletion({
        userId: user.id,
        fields: completionFields,
        source: 'journal',
        now: new Date(now),
      });
      return r.recorded;
    };
```

Then, in the `gratitude`, `intention`, `thought-reset` and `standalone-gratitude` ops, change every success return so the body carries the ledger result. The pattern for each `okIdem(...)` success site:

```ts
return okIdem({ success: true, id, upserted: true, completionRecorded: await ledger() }, true);
```

and likewise for the `okIdem({ success: true, id, upserted: true }, false)` and `okIdem({ success: true, id }, false)` sites. Do not touch the `IDEMPOTENCY_CONFLICT` returns or the `manifestation` and `entry` ops. There are three sites in `gratitude`, three in `intention`, and the success sites in `thought-reset` and `standalone-gratitude` (read the ops; each has a replay site and a put site).

- [ ] **Step 4: Link the tables**

In `sst.config.ts` line 516:

```ts
    const journalLink = [gratitudeEntries, intentions, manifestations, journalEntries, jwtSecret, journeys, activityCompletions];
```

- [ ] **Step 5: Run the tests**

Run: `npx vitest run functions/data/journal.handler.test.ts && npx tsc --noEmit`
Expected: all journal tests PASS (the pre-existing ones too), tsc 0.

- [ ] **Step 6: Commit**

```bash
git add functions/data/journal.ts functions/data/journal.handler.test.ts sst.config.ts
git commit -m "feat(ledger): journal handler records completions for gratitude, intention, thought-reset, standalone-gratitude

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 12: The activity-completion endpoint

**Files:**
- Create: `functions/data/activity-completion.ts`
- Create: `functions/data/activity-completion.handler.test.ts`
- Modify: `sst.config.ts` (after the journal routes)

**Interfaces:**
- Produces: `GET /data/activity-completion?date=YYYY-MM-DD` returning `{ completions }`; `POST /data/activity-completion` with `{ activityId, occurrenceId? }` for `inline` and `route` activities only.

- [ ] **Step 1: Write the failing test**

`functions/data/activity-completion.handler.test.ts`:

```ts
import { beforeEach, describe, expect, test, vi } from "vitest";

const send = vi.fn();

vi.mock("sst", () => ({
  Resource: {
    ActivityCompletions: { name: "ActivityCompletions" },
    Journeys: { name: "Journeys" },
  },
}));

vi.mock("../lib/utils", () => ({
  db: { send: (...a: unknown[]) => send(...a) },
  CORS_HEADERS: {},
  ok: (body: unknown) => ({ statusCode: 200, headers: {}, body: JSON.stringify(body) }),
  err: (statusCode: number, error: string) => ({ statusCode, headers: {}, body: JSON.stringify({ error }) }),
  parseBody: (e: { body?: string }) => JSON.parse(e.body ?? "{}"),
  getUserFromEvent: async () => ({ id: "user-a" }),
}));

import { handler } from "./activity-completion";

const get = (qs?: Record<string, string>) =>
  handler({ requestContext: { http: { method: "GET" } }, queryStringParameters: qs, headers: {} });
const post = (body: Record<string, unknown>) =>
  handler({ requestContext: { http: { method: "POST" } }, headers: {}, body: JSON.stringify(body) });

beforeEach(() => send.mockReset());

describe("GET", () => {
  test("lists the given date", async () => {
    send.mockResolvedValueOnce({ Items: [{ sk: "2026-09-01#d01:morning:morning-core" }] });
    const res = await get({ date: "2026-09-01" });
    expect(JSON.parse(res.body).completions).toHaveLength(1);
    expect(send.mock.calls[0][0].input.ExpressionAttributeValues[":d"]).toBe("2026-09-01#");
  });
  test("ignores a malformed date and uses today", async () => {
    send.mockResolvedValueOnce({ Items: [] });
    await get({ date: "yesterday" });
    expect(send.mock.calls[0][0].input.ExpressionAttributeValues[":d"]).toMatch(/^\d{4}-\d{2}-\d{2}#$/);
  });
});

describe("POST", () => {
  test("records an inline activity", async () => {
    send.mockResolvedValueOnce({});
    const res = await post({ activityId: "mindful-meal", occurrenceId: "d03:daytime:mindful-meal" });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.recorded).toBe(true);
    expect(body.completion.source).toBe("inline");
  });
  test("records a route activity", async () => {
    send.mockResolvedValueOnce({});
    const res = await post({ activityId: "weekly-reflection", occurrenceId: "d07:evening:weekly-reflection" });
    expect(res.statusCode).toBe(200);
  });
  test("refuses session and journal activities", async () => {
    expect((await post({ activityId: "meditation" })).statusCode).toBe(400);
    expect((await post({ activityId: "intention" })).statusCode).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });
  test("requires activityId", async () => {
    expect((await post({})).statusCode).toBe(400);
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run functions/data/activity-completion.handler.test.ts`
Expected: FAIL, cannot resolve `./activity-completion`.

- [ ] **Step 3: Implement the handler**

`functions/data/activity-completion.ts`:

```ts
import { ok, err, CORS_HEADERS, getUserFromEvent, parseBody } from '../lib/utils';
import {
  CompletionValidationError,
  listCompletions,
  parseCompletionFields,
  recordCompletion,
} from '../lib/activity-completion';
import { getActivity } from '../../shared/journey-domain/activities';
import { dateKeyFor } from '../../shared/journey-domain/journey-day';

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

export async function handler(event: any) {
  if (event.requestContext?.http?.method === 'OPTIONS')
    return { statusCode: 200, headers: CORS_HEADERS, body: '' };

  const user = await getUserFromEvent(event);
  if (!user) return err(401, 'Unauthorized');

  const method = event.requestContext?.http?.method;

  if (method === 'GET') {
    const raw = event.queryStringParameters?.date;
    const date = typeof raw === 'string' && DATE_KEY.test(raw) ? raw : dateKeyFor(new Date());
    return ok({ completions: await listCompletions(user.id, date) });
  }

  if (method === 'POST') {
    const body = parseBody(event);
    let fields;
    try {
      fields = parseCompletionFields(body);
    } catch (e) {
      if (e instanceof CompletionValidationError) return err(400, e.message);
      throw e;
    }
    if (!fields) return err(400, 'activityId is required');

    // Only activities with no practice screen complete here. Sessions and
    // journal activities complete through their own handlers, so a client
    // cannot mark a meditation done without meditating.
    const kind = getActivity(fields.activityId)!.destination.kind;
    if (kind !== 'inline' && kind !== 'route') {
      return err(400, 'This activity is completed through its practice, not directly');
    }

    const r = await recordCompletion({ userId: user.id, fields, source: 'inline' });
    return ok({ success: true, recorded: r.recorded, completion: r.completion });
  }

  return err(405, 'Method not allowed');
}
```

- [ ] **Step 4: Add the routes**

In `sst.config.ts`, after the `POST /data/journal` route block (ends line 525), add:

```ts
    // Activity completion ledger (read today's rows; complete screenless activities)
    const activityCompletionLink = [activityCompletions, journeys, jwtSecret];
    api.route("GET /data/activity-completion", {
      handler: "functions/data/activity-completion.handler",
      link: activityCompletionLink,
    });
    api.route("POST /data/activity-completion", {
      handler: "functions/data/activity-completion.handler",
      link: activityCompletionLink,
    });
```

- [ ] **Step 5: Run the tests**

Run: `npx vitest run functions/data/activity-completion.handler.test.ts && npx tsc --noEmit`
Expected: PASS, tsc 0.

- [ ] **Step 6: Commit**

```bash
git add functions/data/activity-completion.ts functions/data/activity-completion.handler.test.ts sst.config.ts
git commit -m "feat(ledger): GET/POST /data/activity-completion

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 13: Engine carries the prescription to the seal

**Files:**
- Modify: `src/components/features/sessions/engine/engine-core.ts` (StoredRun, lines 102-126)
- Modify: `src/components/features/sessions/engine/guided-session-engine.tsx` (imports; refs near line 161; `persistRun` near line 293; `startRun` near line 526; check-in body near line 672)
- Modify: `src/components/features/sessions/engine/engine-core.test.ts` (one added test)

**Interfaces:**
- Consumes: `activityForPractice` from Task 7, `parseOccurrenceId` from Task 8.
- Produces: the engine's seal check-in body carries `activityId`, `occurrenceId` (when prescribed), `runId`. `StoredRun` gains optional `activityId` and `occurrenceId`.

- [ ] **Step 1: Extend StoredRun and its validator**

In `engine-core.ts` add to the `StoredRun` interface after `runId?: string;`:

```ts
  /** Activity this run fulfils (registry id). Set at start, kept on resume. */
  activityId?: string;
  /** Prescribed occurrence (`?occ=`) this run fulfils, if any. */
  occurrenceId?: string;
```

Open `validateStoredRunEnvelope` in the same file. If it checks field types on `run`, add: `activityId` and `occurrenceId`, when present, must be strings, else the envelope is invalid. If it only checks `schemaVersion`, `owner`, `sessionDefinitionId` and the numeric fields, no change is needed.

Add to `engine-core.test.ts`, next to the existing envelope tests:

```ts
test("stored run keeps activityId and occurrenceId through the envelope", () => {
  const run = {
    variantId: "standard",
    stepIndex: 0,
    stepAccumulated: 0,
    moodBefore: null,
    savedAtMs: 1,
    activityId: "meditation",
    occurrenceId: "d03:morning:meditation",
  };
  const env = makeStoredRunEnvelope("user-a", "meditation", run);
  const back = validateStoredRunEnvelope(JSON.stringify(env), "user-a", "meditation");
  expect(back?.run.activityId).toBe("meditation");
  expect(back?.run.occurrenceId).toBe("d03:morning:meditation");
});
```

Match the real signature of `validateStoredRunEnvelope` in that file (it may take the parsed object rather than a string; the existing tests show which).

Run: `npx vitest run src/components/features/sessions/engine/engine-core.test.ts`
Expected: PASS.

- [ ] **Step 2: Read the prescription in the engine**

In `guided-session-engine.tsx` add imports:

```ts
import { useSearchParams } from "next/navigation";
import { activityForPractice } from "@domain/activities";
import { parseOccurrenceId } from "@domain/occurrence";
```

Next to `runIdRef` (line 161) add:

```ts
  // What this run fulfils. From the URL on a fresh start (?activity=,
  // ?occ=, or derived from ?practice=), from StoredRun on resume.
  const searchParams = useSearchParams();
  const prescriptionRef = useRef<{ activityId: string | null; occurrenceId: string | null }>({
    activityId: null,
    occurrenceId: null,
  });
```

In `startRun`, right after `runIdRef.current = ...;` add:

```ts
      // Every ?practice= token maps to exactly one activity, so the activity
      // is derived from the token; a separate ?activity= param is not read.
      const practice = searchParams?.get("practice") ?? null;
      const urlOcc = searchParams?.get("occ");
      const activityId = resume?.activityId ?? activityForPractice(practice)?.id ?? null;
      const parsedOcc = parseOccurrenceId(urlOcc);
      const occurrenceId =
        resume?.occurrenceId ??
        (parsedOcc && parsedOcc.activityId === activityId ? urlOcc! : null);
      prescriptionRef.current = { activityId, occurrenceId };
```

In `persistRun`, add to the `run` object after `runId: runIdRef.current || undefined,`:

```ts
        activityId: prescriptionRef.current.activityId ?? undefined,
        occurrenceId: prescriptionRef.current.occurrenceId ?? undefined,
```

In the seal check-in task, change the body to:

```ts
            body: JSON.stringify({
              pillarSlug: definition.pillarSlug,
              durationMinutes: Math.max(1, Math.round(totalPracticedRef.current / 60)),
              moodBefore: moodLabel(moodBefore),
              moodAfter: moodLabel(moodAfter),
              ...(prescriptionRef.current.activityId
                ? {
                    activityId: prescriptionRef.current.activityId,
                    occurrenceId: prescriptionRef.current.occurrenceId ?? undefined,
                    runId: runIdRef.current,
                  }
                : {}),
            }),
```

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit && npm run lint && npm test`
Expected: all green.

Then `npm run dev`, sign in, open `http://localhost:3000/sessions?practice=meditation&occ=d01:morning:meditation`, start the 5-minute variant, use the skip control to reach the end, seal. In the browser devtools Network tab the `checkin` request body must contain `"activityId":"meditation"`, `"occurrenceId":"d01:morning:meditation"` and a `runId`. Open `http://localhost:3000/sessions?practice=meditation` (no `occ`), seal again: the body has `activityId` and `runId` and no `occurrenceId`. Stop the dev server.

- [ ] **Step 4: Commit**

```bash
git add src/components/features/sessions/engine/engine-core.ts src/components/features/sessions/engine/engine-core.test.ts src/components/features/sessions/engine/guided-session-engine.tsx
git commit -m "feat(sessions): engine carries activityId/occurrenceId/runId to the seal check-in

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 14: Bespoke practices and the Journal page send activity fields

**Files:**
- Create: `src/lib/hooks/use-prescribed-occurrence.ts`
- Modify: `src/components/features/sessions/yoga-flow.tsx`, `movement-timer.tsx`, `fasting-timer.tsx`, `mantra-practice.tsx`, `manasic-practice.tsx`, `dinacharya-practice.tsx`, `manifestation-practice.tsx`
- Modify: `src/app/(main)/journal/page.tsx` (gratitude save near line 188, intention save near line 217)

**Interfaces:**
- Produces: `usePrescribedOccurrence(activityId: ActivityId): string | undefined` - the `?occ=` value only when it parses and names that activity.

- [ ] **Step 1: The hook**

`src/lib/hooks/use-prescribed-occurrence.ts`:

```ts
"use client";

import { useSearchParams } from "next/navigation";
import type { ActivityId } from "@domain/activities";
import { parseOccurrenceId } from "@domain/occurrence";

/**
 * The prescribed occurrence for one activity, read from `?occ=`. Returns
 * undefined unless the value parses and names exactly this activity, so a
 * page with two forms (Journal) never sends the wrong activity's occurrence.
 */
export function usePrescribedOccurrence(activityId: ActivityId): string | undefined {
  const params = useSearchParams();
  const occ = params?.get("occ") ?? null;
  const parsed = parseOccurrenceId(occ);
  return parsed && parsed.activityId === activityId ? (occ as string) : undefined;
}
```

- [ ] **Step 2: Each bespoke practice**

For each file, add near the existing `const SESSION_PILLAR = "..."` a registry id, import the hook, call it inside the component, and add the two fields to the check-in body. The id per file:

| file | ACTIVITY_ID |
|---|---|
| yoga-flow.tsx | "yoga-flow" |
| movement-timer.tsx | "movement" |
| fasting-timer.tsx | "fasting-window" |
| mantra-practice.tsx | "mantra" |
| manasic-practice.tsx | "manasic-puja" |
| dinacharya-practice.tsx | "dinacharya" |
| manifestation-practice.tsx | "manifestation" |

Example, `yoga-flow.tsx`:

```ts
import { usePrescribedOccurrence } from "@/lib/hooks/use-prescribed-occurrence";
import type { ActivityId } from "@domain/activities";

const SESSION_PILLAR = "movement";
const ACTIVITY_ID: ActivityId = "yoga-flow";
```

inside the component, before the check-in callback:

```ts
  const occurrenceId = usePrescribedOccurrence(ACTIVITY_ID);
```

and in the check-in body:

```ts
      body: JSON.stringify({
        pillarSlug: SESSION_PILLAR,
        durationMinutes: totalMin,
        moodBefore: moodLabel(moodBefore),
        moodAfter: moodLabel(moodAfter),
        activityId: ACTIVITY_ID,
        occurrenceId,
      }),
```

Where the check-in fires inside a `useEffect` or `useCallback`, add `occurrenceId` to its dependency array. For `fasting-timer.tsx` and `dinacharya-practice.tsx` the body is currently `{ pillarSlug: SESSION_PILLAR }`; it becomes `{ pillarSlug: SESSION_PILLAR, activityId: ACTIVITY_ID, occurrenceId }`.

- [ ] **Step 3: Journal page**

In `src/app/(main)/journal/page.tsx`, inside the inner page component that owns the forms, add:

```ts
import { usePrescribedOccurrence } from "@/lib/hooks/use-prescribed-occurrence";
...
  const gratitudeOcc = usePrescribedOccurrence("gratitude-journal");
  const intentionOcc = usePrescribedOccurrence("intention");
```

Gratitude save body becomes:

```ts
        body: JSON.stringify({
          type: "gratitude",
          gratitude1: g1 || null,
          gratitude2: g2 || null,
          gratitude3: g3 || null,
          activityId: "gratitude-journal",
          occurrenceId: gratitudeOcc,
        }),
```

Intention save body becomes:

```ts
        body: JSON.stringify({
          type: "intention",
          intentionText,
          activityId: "intention",
          occurrenceId: intentionOcc,
        }),
```

(Keep the variable name the page already uses for the intention text.) Leave `creditPillar` untouched: it sends no activity fields, so it writes no ledger row and there is no double count.

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit && npm run lint && npm test`
Expected: green. Then `npm run dev`, open `/journal?occ=d05:morning:intention`, save an intention: the Network body contains `"activityId":"intention","occurrenceId":"d05:morning:intention"`. Save a gratitude entry on the same URL: its body contains `"activityId":"gratitude-journal"` and no `occurrenceId`. Stop the dev server.

- [ ] **Step 5: Commit**

```bash
git add src/lib/hooks/use-prescribed-occurrence.ts src/components/features/sessions "src/app/(main)/journal/page.tsx"
git commit -m "feat(sessions): bespoke practices and the Journal page send activity fields

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 15: Curriculum table and resolver

**Files:**
- Create: `shared/journey-domain/curriculum.ts`
- Create: `shared/journey-domain/curriculum.test.ts`
- Modify: `shared/journey-domain/index.ts`

**Interfaces:**
- Produces: `Priority`, `PRIORITY_RANK`, `CurriculumEntry { activityId, window, priority, durationIndex? }`, `PhaseCurriculum`, `CURRICULUM`, `resolveCurriculum(journeyDay: number): CurriculumEntry[]`, `reflectionDays(): number[]`, `plannedMinutes(entry): number`.

- [ ] **Step 1: Write the failing test**

`shared/journey-domain/curriculum.test.ts`:

```ts
import { describe, expect, test } from "vitest";
import {
  CURRICULUM,
  PRIORITY_RANK,
  plannedMinutes,
  reflectionDays,
  resolveCurriculum,
  type CurriculumEntry,
} from "./curriculum";
import { ALL_PHASES } from "./phases";
import { getActivity } from "./activities";

const ids = (entries: CurriculumEntry[]) => entries.map((e) => e.activityId).sort();
const find = (entries: CurriculumEntry[], id: string) => entries.find((e) => e.activityId === id);

describe("curriculum invariants", () => {
  test("six phases in phase order with matching ids", () => {
    expect(CURRICULUM.map((c) => c.phaseId)).toEqual(ALL_PHASES.map((p) => p.id));
  });
  test("every entry references a real activity, an allowed window, and a valid durationIndex", () => {
    for (const phase of CURRICULUM) {
      const all = [
        ...phase.defaults,
        ...phase.introductions.map((i) => i.entry),
        ...phase.specialDays.flatMap((s) => s.entries),
      ];
      for (const e of all) {
        const a = getActivity(e.activityId);
        expect(a, e.activityId).toBeDefined();
        const ok = a!.windows.includes("anytime") || a!.windows.includes(e.window);
        expect(ok, `${e.activityId} in ${e.window}`).toBe(true);
        expect(e.durationIndex ?? 0).toBeLessThan(a!.durations.length);
      }
    }
  });
  test("every introduction lies inside its phase range", () => {
    for (const phase of CURRICULUM) {
      const range = ALL_PHASES.find((p) => p.id === phase.phaseId)!.range;
      for (const i of phase.introductions) {
        expect(i.fromDay).toBeGreaterThanOrEqual(range[0]);
        expect(i.fromDay).toBeLessThanOrEqual(range[1]);
      }
    }
  });
  test("days 1-48: at least one required, at most two, planned required minutes <= 15", () => {
    for (let day = 1; day <= 48; day++) {
      const required = resolveCurriculum(day).filter((e) => e.priority === "required");
      expect(required.length, `day ${day}`).toBeGreaterThanOrEqual(1);
      expect(required.length, `day ${day}`).toBeLessThanOrEqual(2);
      const minutes = required.reduce((s, e) => s + plannedMinutes(e), 0);
      expect(minutes, `day ${day}`).toBeLessThanOrEqual(15);
    }
  });
  test("no duplicate (activity, window) pairs on any day", () => {
    for (let day = 1; day <= 49; day++) {
      const keys = resolveCurriculum(day).map((e) => `${e.activityId}|${e.window}`);
      expect(new Set(keys).size, `day ${day}`).toBe(keys.length);
    }
  });
  test("reflection days are the last day of each phase", () => {
    expect(reflectionDays()).toEqual([7, 15, 23, 31, 41, 48]);
  });
});

describe("resolveCurriculum", () => {
  test("day 1 is morning-core and sleep-prep only", () => {
    expect(ids(resolveCurriculum(1))).toEqual(["morning-core", "sleep-prep"]);
  });
  test("day 2 adds breath-reset in the daytime window", () => {
    expect(find(resolveCurriculum(2), "breath-reset")?.window).toBe("daytime");
    expect(find(resolveCurriculum(1), "breath-reset")).toBeUndefined();
  });
  test("day 7 has the phase reflection; day 8 does not", () => {
    expect(find(resolveCurriculum(7), "weekly-reflection")?.priority).toBe("core");
    expect(find(resolveCurriculum(8), "weekly-reflection")).toBeUndefined();
  });
  test("day 8 carries forward intention from Foundation, keeps Cleansing's own priorities", () => {
    const day8 = resolveCurriculum(8);
    expect(find(day8, "intention")?.priority).toBe("recommended");
    expect(find(day8, "breath-reset")?.priority).toBe("core");
    expect(find(day8, "thought-reset")).toBeUndefined();
  });
  test("introductions land on their day", () => {
    expect(find(resolveCurriculum(11), "meditation")).toBeUndefined();
    expect(find(resolveCurriculum(12), "meditation")?.priority).toBe("recommended");
    expect(find(resolveCurriculum(16), "healing")?.priority).toBe("core");
    expect(find(resolveCurriculum(24), "sandhya")?.window).toBe("evening");
    expect(find(resolveCurriculum(32), "manifestation")?.window).toBe("morning");
  });
  test("a later phase may demote a carried activity", () => {
    expect(find(resolveCurriculum(20), "healing")?.priority).toBe("core");
    expect(find(resolveCurriculum(24), "healing")?.priority).toBe("recommended");
  });
  test("day 48 has the reflection; day 49 resolves to Completion defaults without it", () => {
    expect(find(resolveCurriculum(48), "weekly-reflection")).toBeDefined();
    const day49 = resolveCurriculum(49);
    expect(find(day49, "weekly-reflection")).toBeUndefined();
    expect(find(day49, "morning-core")?.priority).toBe("required");
  });
  test("day 0 behaves like day 1", () => {
    expect(ids(resolveCurriculum(0))).toEqual(ids(resolveCurriculum(1)));
  });
  test("plannedMinutes honours durationIndex", () => {
    expect(plannedMinutes({ activityId: "morning-core", window: "morning", priority: "required" })).toBe(6);
    expect(plannedMinutes({ activityId: "morning-core", window: "morning", priority: "required", durationIndex: 1 })).toBe(12);
  });
  test("priority rank orders required first", () => {
    expect(PRIORITY_RANK.required).toBeLessThan(PRIORITY_RANK.core);
    expect(PRIORITY_RANK.core).toBeLessThan(PRIORITY_RANK.recommended);
    expect(PRIORITY_RANK.recommended).toBeLessThan(PRIORITY_RANK.optional);
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run shared/journey-domain/curriculum.test.ts`
Expected: FAIL, cannot resolve `./curriculum`.

- [ ] **Step 3: Implement**

`shared/journey-domain/curriculum.ts`:

```ts
// The 48-day curriculum: what is prescribed on day N of phase P, before any
// user profile is applied. Data, not conditionals. The planner (next spec)
// fits this into the user's minutes using the priority semantics below.
//
// Resolution for a day:
//   own     = phase.defaults + introductions reached + specialDays for the day,
//             de-duplicated by (activity, window), highest priority wins
//   carried = introductions from EARLIER phases, for activities the current
//             phase does not mention at all (so a later phase can demote or
//             drop an activity by naming it, or inherit it by staying silent)
//   result  = own + carried

import { getActivity, type ActivityId, type DayWindow } from "./activities";
import { ALL_PHASES, getJourneyPhase, type PhaseId } from "./phases";

export type Priority = "required" | "core" | "recommended" | "optional";

export const PRIORITY_RANK: Record<Priority, number> = {
  required: 0,
  core: 1,
  recommended: 2,
  optional: 3,
};

export interface CurriculumEntry {
  activityId: ActivityId;
  window: DayWindow;
  priority: Priority;
  /** Index into the activity's `durations`; default 0 (shortest). */
  durationIndex?: number;
}

export interface PhaseCurriculum {
  phaseId: PhaseId;
  defaults: CurriculumEntry[];
  introductions: { fromDay: number; entry: CurriculumEntry }[];
  specialDays: { day: number; entries: CurriculumEntry[] }[];
}

const e = (
  activityId: ActivityId,
  window: DayWindow,
  priority: Priority,
  durationIndex?: number,
): CurriculumEntry =>
  durationIndex === undefined
    ? { activityId, window, priority }
    : { activityId, window, priority, durationIndex };

const reflection = (day: number) => ({
  day,
  entries: [e("weekly-reflection", "evening", "core")],
});

export const CURRICULUM: readonly PhaseCurriculum[] = [
  {
    phaseId: "foundation",
    defaults: [
      e("morning-core", "morning", "required"),
      e("sleep-prep", "evening", "core"),
    ],
    introductions: [
      { fromDay: 2, entry: e("breath-reset", "daytime", "core") },
      { fromDay: 3, entry: e("mindful-meal", "daytime", "recommended") },
      { fromDay: 4, entry: e("movement", "daytime", "recommended") },
      { fromDay: 5, entry: e("intention", "morning", "recommended") },
      { fromDay: 6, entry: e("gratitude", "evening", "recommended") },
    ],
    specialDays: [reflection(7)],
  },
  {
    phaseId: "cleansing",
    defaults: [
      e("morning-core", "morning", "required"),
      e("breath-reset", "daytime", "core"),
      e("mindful-meal", "daytime", "core"),
      e("sleep-prep", "evening", "core"),
      e("gratitude", "evening", "recommended"),
      e("movement", "daytime", "recommended"),
    ],
    introductions: [
      { fromDay: 9, entry: e("fasting-window", "daytime", "recommended") },
      { fromDay: 10, entry: e("thought-reset", "daytime", "core") },
      { fromDay: 12, entry: e("meditation", "morning", "recommended", 0) },
    ],
    specialDays: [reflection(15)],
  },
  {
    phaseId: "integration",
    defaults: [
      e("morning-core", "morning", "required"),
      e("thought-reset", "daytime", "core"),
      e("breath-reset", "daytime", "recommended"),
      e("mindful-meal", "daytime", "core"),
      e("movement", "daytime", "recommended"),
      e("gratitude", "evening", "core"),
      e("sleep-prep", "evening", "recommended"),
    ],
    introductions: [
      { fromDay: 16, entry: e("healing", "evening", "core") },
      { fromDay: 18, entry: e("meditation", "morning", "core", 1) },
      { fromDay: 20, entry: e("yoga-nidra", "evening", "optional") },
    ],
    specialDays: [reflection(23)],
  },
  {
    phaseId: "expansion",
    defaults: [
      e("morning-core", "morning", "required"),
      e("meditation", "morning", "core", 1),
      e("thought-reset", "daytime", "recommended"),
      e("mindful-meal", "daytime", "core"),
      e("movement", "daytime", "recommended"),
      e("healing", "evening", "recommended"),
      e("gratitude", "evening", "core"),
      e("sleep-prep", "evening", "recommended"),
    ],
    introductions: [
      { fromDay: 24, entry: e("sandhya", "evening", "core") },
      { fromDay: 27, entry: e("brahman", "evening", "core") },
      { fromDay: 29, entry: e("mantra", "daytime", "optional") },
    ],
    specialDays: [reflection(31)],
  },
  {
    phaseId: "manifestation",
    defaults: [
      e("morning-core", "morning", "required", 1),
      e("sandhya", "evening", "core"),
      e("meditation", "morning", "core", 1),
      e("thought-reset", "daytime", "recommended"),
      e("mindful-meal", "daytime", "core"),
      e("movement", "daytime", "recommended"),
      e("brahman", "evening", "recommended"),
      e("gratitude", "evening", "core"),
      e("sleep-prep", "evening", "recommended"),
    ],
    introductions: [
      { fromDay: 32, entry: e("manifestation", "morning", "core") },
      { fromDay: 36, entry: e("manasic-puja", "evening", "optional") },
    ],
    specialDays: [reflection(41)],
  },
  {
    phaseId: "completion",
    defaults: [
      e("morning-core", "morning", "required", 1),
      e("manifestation", "morning", "core"),
      e("meditation", "morning", "core", 2),
      e("thought-reset", "daytime", "recommended"),
      e("mindful-meal", "daytime", "core"),
      e("movement", "daytime", "core"),
      e("sandhya", "evening", "core"),
      e("brahman", "evening", "recommended"),
      e("gratitude", "evening", "core"),
      e("sleep-prep", "evening", "core"),
    ],
    introductions: [],
    specialDays: [reflection(48)],
  },
];

const BY_PHASE = new Map<PhaseId, PhaseCurriculum>(CURRICULUM.map((c) => [c.phaseId, c]));

function dedupe(entries: CurriculumEntry[]): CurriculumEntry[] {
  const best = new Map<string, CurriculumEntry>();
  for (const entry of entries) {
    const key = `${entry.activityId}|${entry.window}`;
    const prior = best.get(key);
    if (!prior || PRIORITY_RANK[entry.priority] < PRIORITY_RANK[prior.priority]) {
      best.set(key, entry);
    }
  }
  return Array.from(best.values());
}

/** Prescribed entries for a 1-based journey day. Day 49+ resolves to Completion's defaults. */
export function resolveCurriculum(journeyDay: number): CurriculumEntry[] {
  const day = Number.isFinite(journeyDay) && journeyDay > 0 ? Math.floor(journeyDay) : 1;
  const phase = getJourneyPhase(day);
  const phaseId: PhaseId = phase.id === "completed" ? "completion" : phase.id;
  const current = BY_PHASE.get(phaseId)!;
  const inJourney = phase.id !== "completed";

  const own = dedupe([
    ...current.defaults,
    ...current.introductions.filter((i) => i.fromDay <= day).map((i) => i.entry),
    ...(inJourney
      ? current.specialDays.filter((s) => s.day === day).flatMap((s) => s.entries)
      : []),
  ]);
  const mentioned = new Set(own.map((entry) => entry.activityId));

  const currentOrdinal = ALL_PHASES.find((p) => p.id === phaseId)!.ordinal;
  const carried = dedupe(
    CURRICULUM.filter((c) => ALL_PHASES.find((p) => p.id === c.phaseId)!.ordinal < currentOrdinal)
      .flatMap((c) => c.introductions.map((i) => i.entry))
      .filter((entry) => !mentioned.has(entry.activityId)),
  );

  return [...own, ...carried];
}

/** Days carrying the phase reflection, ascending. */
export function reflectionDays(): number[] {
  return CURRICULUM.flatMap((c) =>
    c.specialDays
      .filter((s) => s.entries.some((entry) => entry.activityId === "weekly-reflection"))
      .map((s) => s.day),
  ).sort((a, b) => a - b);
}

/** Minutes this entry plans for, per its durationIndex. */
export function plannedMinutes(entry: CurriculumEntry): number {
  const durations = getActivity(entry.activityId)?.durations ?? [0];
  return durations[Math.min(entry.durationIndex ?? 0, durations.length - 1)];
}
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run shared/journey-domain/curriculum.test.ts`
Expected: PASS. If "no duplicate (activity, window) pairs" fails for a day, a carried introduction shares an activity with an own entry in a different window; the `mentioned` filter is by activity id, so this should not happen. Fix the data, not the resolver.

- [ ] **Step 5: Export from the index**

Add to `shared/journey-domain/index.ts`:

```ts
export * from "./curriculum";
```

- [ ] **Step 6: Commit**

```bash
git add shared/journey-domain/curriculum.ts shared/journey-domain/curriculum.test.ts shared/journey-domain/index.ts
git commit -m "feat(domain): six-phase curriculum table with defaults, introductions, special days and a pure resolver

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 16: Weekly reflection reads its days from the curriculum

**Files:**
- Modify: `src/lib/weekly-reflection.ts` (guard near line 62; `pickEndedPhase` lines 179-196)
- Create: `src/lib/weekly-reflection.test.ts`

**Interfaces:**
- Consumes: `reflectionDays()` from Task 15.
- Behaviour change (spec 6.2): the reflection window opens on the LAST day of a phase and stays open two more days (7-9, 15-17, 23-25, 31-33, 41-43, 48-50), instead of the first three days of the next phase.

- [ ] **Step 1: Write the failing test**

`src/lib/weekly-reflection.test.ts`:

```ts
import { describe, expect, test } from "vitest";
import { computeWeeklyReflection } from "./weekly-reflection";

const START = "2026-08-01T00:00:00.000Z";
const args = (currentDay: number) => ({
  currentDay,
  startDate: START,
  checkins: [],
  moodLogs: [],
});

describe("weekly reflection window", () => {
  test("opens on the last day of a phase and stays for two more days", () => {
    expect(computeWeeklyReflection(args(6))).toBeNull();
    expect(computeWeeklyReflection(args(7))?.phaseEnded.id).toBe("foundation");
    expect(computeWeeklyReflection(args(9))?.phaseEnded.id).toBe("foundation");
    expect(computeWeeklyReflection(args(10))).toBeNull();
    expect(computeWeeklyReflection(args(23))?.phaseEnded.id).toBe("integration");
    expect(computeWeeklyReflection(args(48))?.phaseEnded.id).toBe("completion");
    expect(computeWeeklyReflection(args(50))?.phaseEnded.id).toBe("completion");
    expect(computeWeeklyReflection(args(51))).toBeNull();
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run src/lib/weekly-reflection.test.ts`
Expected: FAIL (day 7 returns null, day 8 returns foundation under the old rule).

- [ ] **Step 3: Implement**

In `src/lib/weekly-reflection.ts` add the import:

```ts
import { reflectionDays } from "@domain/curriculum";
```

Change the guard `if (!startDate || currentDay < 8) return null;` to `if (!startDate || currentDay < 7) return null;`.

Replace the whole `pickEndedPhase` function with:

```ts
/**
 * The phase whose reflection is open on `currentDay`. Reflection days come
 * from the curriculum (the last day of each phase); each stays open for
 * that day and the two after it.
 */
function pickEndedPhase(currentDay: number): JourneyPhase | null {
  for (const day of reflectionDays()) {
    if (currentDay >= day && currentDay <= day + 2) return getJourneyPhase(day);
  }
  return null;
}
```

Update the comment near the top of the file that lists days "8, 15, 22, 31, 41, 49" to "7, 15, 23, 31, 41, 48".

- [ ] **Step 4: Run the tests**

Run: `npx vitest run src/lib/weekly-reflection.test.ts && npx tsc --noEmit && npm test`
Expected: all green.

- [ ] **Step 5: Commit**

```bash
git add src/lib/weekly-reflection.ts src/lib/weekly-reflection.test.ts
git commit -m "refactor(dashboard): phase reflection days come from the curriculum

Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>"
```

---

### Task 17: Dev-stage deploy and end-to-end smoke

**Files:** none new.

- [ ] **Step 1: Full local verification**

Run: `npx tsc --noEmit && npm run lint && npm test && npm run build`
Expected: all exit 0. The build proves the `@domain` alias works under Next's bundler.

- [ ] **Step 2: Deploy**

Run: `npx sst deploy --stage dev`
Expected: success, with the `ActivityCompletions` table created and the two new routes listed. If `Resource.ActivityCompletions` was cast to `any` in Task 9 step 6, remove the cast now, re-run `npx tsc --noEmit`, and commit the cleanup.

- [ ] **Step 3: API smoke - Meditation then Healing on one day**

```bash
API="<dev Api URL>"
TOKEN="<jwt for a dev-stage account with an active journey; POST $API/data/journey {\"action\":\"start\"} if needed>"
H=(-H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json")

curl -s -X POST "$API/data/checkin" "${H[@]}" \
  -d '{"pillarSlug":"healing-meditation","durationMinutes":5,"activityId":"meditation","occurrenceId":"d01:morning:meditation","runId":"smoke-1"}'
# expect: "alreadyCheckedIn" absent or false, "completionRecorded":true

curl -s -X POST "$API/data/checkin" "${H[@]}" \
  -d '{"pillarSlug":"healing-meditation","durationMinutes":5,"activityId":"healing","occurrenceId":"d01:evening:healing","runId":"smoke-2"}'
# expect: "alreadyCheckedIn":true,"completionRecorded":true

curl -s -X POST "$API/data/checkin" "${H[@]}" \
  -d '{"pillarSlug":"healing-meditation","activityId":"healing","occurrenceId":"d01:evening:healing"}'
# expect: "completionRecorded":false   (idempotent)

curl -s -X POST "$API/data/activity-completion" "${H[@]}" -d '{"activityId":"mindful-meal"}'
# expect: "recorded":true and an occurrenceId ending in ":anytime:mindful-meal"

curl -s -X POST "$API/data/activity-completion" "${H[@]}" -d '{"activityId":"meditation"}'
# expect: HTTP 400

curl -s "$API/data/activity-completion" "${H[@]}"
# expect: three completions (meditation, healing, mindful-meal)

curl -s "$API/data/checkin" "${H[@]}"
# expect: completedPillars contains "healing-meditation" once
```

Record the actual responses in the task notes. Any mismatch is a bug to fix before the next step, not a note.

- [ ] **Step 4: UI smoke on the dev site**

Using the `verify` skill (Playwright), against the dev CloudFront URL printed by the deploy: sign in, open `/sessions?practice=meditation&occ=d01:morning:meditation`, run the 5-minute variant to the end with the skip control, seal, and confirm the completion screen shows the mood shift. Then `GET /data/activity-completion` for that account shows a `source: "session"` row with a `runId`.

- [ ] **Step 5: Commit any fixes, then hand off**

```bash
git status
git log --oneline feature/guided-practices-v1..HEAD
```

Expected: a clean tree and one commit per task above. Do not merge or deploy to production. The next step is the planner spec.

---

## Self-review against the spec

- 3.1 folder and constraints: Tasks 2, 4, 5, 7, 8, 15 (ASCII-only, relative imports, pure).
- 3.2 aliases: Task 1. 3.3 spike: Task 2. 3.4 migrations 1-4: Tasks 3, 4, 5, 6.
- 4.1 type, 4.2 registry, 4.3 invariants: Task 7 (session token for the Gratitude session is `gratitude-practice`, matching the sessions index; the spec table wrote `gratitude`).
- 5.2 table, 5.3 record, 5.4 occurrence ids, 5.6 idempotency, 5.7 read: Tasks 8, 9, 12. 5.5 write paths 1-3: Tasks 10, 11, 12. 5.8 streak decision: unchanged behaviour, no task needed.
- 6.1 shape, 6.2 resolver and reflection days, 6.3 content, 6.4 invariants: Tasks 15, 16.
- 7 engine and bespoke and journal page: Tasks 13, 14.
- 8 tests and smoke: every task plus Task 17.
- Deviation noted in Task 9: journey day for a prescribed occurrence comes from the occurrence id, not a journey query; the journey is read only when the client sends no occurrence.
- Deviation noted in Task 13: the engine derives the activity from `?practice=` (one token, one activity) and reads only `?occ=`; the spec's `?activity=` parameter is redundant and not read.
