/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: "vedic-transform",
      removal: input?.stage === "production" ? "retain" : "remove",
      home: "aws",
      providers: {
        aws: {
          region: "us-east-1",
        },
      },
    };
  },
  async run() {
    // ── Secrets ──────────────────────────────────────────────────────
    const jwtSecret = new sst.Secret("JwtSecret");
    const anthropicApiKey = new sst.Secret("AnthropicApiKey");
    // VAPID keys for Web Push (P0-1). Generate once with
    // `npx web-push generate-vapid-keys` and set via `sst secret set`.
    const vapidPublicKey = new sst.Secret("VapidPublicKey");
    const vapidPrivateKey = new sst.Secret("VapidPrivateKey");
    // Google OAuth Client ID. Web-only; no client secret needed for the
    // Google Identity Services (GIS) flow. Set via:
    //   sst secret set GoogleClientId <client-id>.apps.googleusercontent.com --stage production
    const googleClientId = new sst.Secret("GoogleClientId");

    // ── DynamoDB Tables ─────────────────────────────────────────────

    const users = new sst.aws.Dynamo("Users", {
      fields: {
        id: "string",
        email: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "email-index": {
          hashKey: "email",
        },
      },
    });

    const journeys = new sst.aws.Dynamo("Journeys", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    const pillars = new sst.aws.Dynamo("Pillars", {
      fields: {
        id: "string",
      },
      primaryIndex: { hashKey: "id" },
    });

    const dailyCheckins = new sst.aws.Dynamo("DailyCheckins", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    const karmaTransactions = new sst.aws.Dynamo("KarmaTransactions", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    const streaks = new sst.aws.Dynamo("Streaks", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    const badges = new sst.aws.Dynamo("Badges", {
      fields: {
        id: "string",
      },
      primaryIndex: { hashKey: "id" },
    });

    const userBadges = new sst.aws.Dynamo("UserBadges", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    const gratitudeEntries = new sst.aws.Dynamo("GratitudeEntries", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    const intentions = new sst.aws.Dynamo("Intentions", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    const manifestations = new sst.aws.Dynamo("Manifestations", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    // Generic free-prose journal entries. Gratitude, Intentions and
    // Manifestations are three specialised workflows — each upserts per day or
    // carries goal state — so none of them can hold an ordinary written entry
    // without changing its meaning. This is the Journal's general writing
    // surface; Training reflections are its first contextual caller, carried as
    // optional `source`/`chapterSlug`/`promptIndex` metadata rather than a
    // separate Training-owned table.
    const journalEntries = new sst.aws.Dynamo("JournalEntries", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    const moodLogs = new sst.aws.Dynamo("MoodLogs", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    const selfAssessments = new sst.aws.Dynamo("SelfAssessments", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    const goalTasks = new sst.aws.Dynamo("GoalTasks", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    const focusPillars = new sst.aws.Dynamo("FocusPillars", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    // Activity completion ledger: one row per (user, date, occurrence).
    // Keyed so "today's completions" is a single Query with begins_with.
    const activityCompletions = new sst.aws.Dynamo("ActivityCompletions", {
      fields: {
        userId: "string",
        sk: "string",
      },
      primaryIndex: { hashKey: "userId", rangeKey: "sk" },
    });

    const userInsights = new sst.aws.Dynamo("UserInsights", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    const reminderSettings = new sst.aws.Dynamo("ReminderSettings", {
      fields: {
        userId: "string",
      },
      primaryIndex: { hashKey: "userId" },
    });

    const contentProgress = new sst.aws.Dynamo("ContentProgress", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    const notifications = new sst.aws.Dynamo("Notifications", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    // Web Push subscriptions (P0-1). One row per (user, device).
    const pushSubscriptions = new sst.aws.Dynamo("PushSubscriptions", {
      fields: {
        id: "string",
        userId: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": {
          hashKey: "userId",
        },
      },
    });

    // Anonymous dosha-test results (P0-4). 90-day TTL via the `ttl`
    // attribute (epoch seconds) — DynamoDB reaps rows in the background.
    const anonymousDoshaResults = new sst.aws.Dynamo("AnonymousDoshaResults", {
      fields: {
        id: "string",
      },
      primaryIndex: { hashKey: "id" },
      ttl: "ttl",
    });

    // Event log — fire-and-forget rows written by functions/lib/events.ts.
    // Foundation for analytics + admin audit. Schema:
    //   id, userId, eventType ('auth.register' | 'checkin.completed' | ...)
    //   props (free-form JSON), createdAt (ISO)
    // Two GSIs so we can scan by user OR by eventType without a full table
    // scan once volume is non-trivial.
    const events = new sst.aws.Dynamo("Events", {
      fields: {
        id: "string",
        userId: "string",
        eventType: "string",
      },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "userId-index": { hashKey: "userId" },
        "eventType-index": { hashKey: "eventType" },
      },
    });

    // Live cohorts and classes behind /events. Keyed by a slug, so saving
    // the same event again updates it rather than adding a duplicate date.
    const liveEvents = new sst.aws.Dynamo("LiveEvents", {
      fields: { id: "string" },
      primaryIndex: { hashKey: "id" },
    });

    // Referral attribution — code == referrer's user id; one row per signup.
    const referrals = new sst.aws.Dynamo("Referrals", {
      fields: { id: "string", referrerUserId: "string" },
      primaryIndex: { hashKey: "id" },
      globalIndexes: { "referrerUserId-index": { hashKey: "referrerUserId" } },
    });

    // Cohort membership — cohortId is the YYYY-MM of the user's journey start
    // ("New Moon cohort"). One row per member; lazily assigned on first fetch.
    const cohortMembers = new sst.aws.Dynamo("CohortMembers", {
      fields: { id: "string", cohortId: "string", userId: "string" },
      primaryIndex: { hashKey: "id" },
      globalIndexes: {
        "cohortId-index": { hashKey: "cohortId" },
        "userId-index": { hashKey: "userId" },
      },
    });

    // Newsletter signups — public email capture from footer/blog/landing.
    // Email is the partition key (idempotent re-subscribe). Consumed later
    // by whatever sends the actual letters (SES campaign, Resend, etc.).
    const newsletterSubscribers = new sst.aws.Dynamo("NewsletterSubscribers", {
      fields: { email: "string" },
      primaryIndex: { hashKey: "email" },
    });

    // Live-cohort class registrations (10x Vedic). email+cohortId PK makes
    // re-registration idempotent; the GSI serves the admin roster list.
    const classRegistrations = new sst.aws.Dynamo("ClassRegistrations", {
      fields: { email: "string", cohortId: "string" },
      primaryIndex: { hashKey: "email", rangeKey: "cohortId" },
      globalIndexes: {
        "cohortId-index": { hashKey: "cohortId" },
      },
    });

    // Subscriptions (M1, scaffold). One row per user; absence = free tier.
    // A future payment-gateway webhook flips plan/status/currentPeriodEnd.
    const subscriptions = new sst.aws.Dynamo("Subscriptions", {
      fields: { userId: "string" },
      primaryIndex: { hashKey: "userId" },
    });

    // ── API Gateway ─────────────────────────────────────────────────
    // Explicit CORS allowlist. Add any new deployed origin (custom domain,
    // preview deploy, etc.) here — wildcards leak the API to any site.
    const allowedOrigins = [
      "http://localhost:3000",
      "http://localhost:3001",
      "https://d3l6jfw1mfhlf1.cloudfront.net",     // production site
      "https://d1yh6dvtm1f8n4.cloudfront.net",     // dev (staging) stage site
      "https://d2yt8u6w9380sb.cloudfront.net",     // practices (feature staging) stage site
      "https://10x.vedics.net",                    // custom domain
    ];

    const api = new sst.aws.ApiGatewayV2("Api", {
      cors: {
        allowOrigins: allowedOrigins,
        allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowHeaders: ["Content-Type", "Authorization", "Idempotency-Key"],
        allowCredentials: false,
        maxAge: "1 day",
      },
    });

    // ── Auth Routes ─────────────────────────────────────────────────
    // `events` linked here so register/login/me can emit auth.* analytics
    // events (functions/lib/events.ts is no-op when the Events resource
    // isn't bound, so unbound handlers are still safe).
    const authLink = [users, jwtSecret, events];

    api.route("POST /auth/register", {
      handler: "functions/auth/register.handler",
      link: [...authLink, referrals, karmaTransactions],
    });

    api.route("GET /data/referral", {
      handler: "functions/data/referral.handler",
      link: [referrals, jwtSecret],
    });

    api.route("GET /data/cohort", {
      handler: "functions/data/cohort.handler",
      link: [cohortMembers, journeys, jwtSecret],
    });

    api.route("POST /auth/login", {
      handler: "functions/auth/login.handler",
      link: authLink,
    });

    // Password reset: emails a one-hour, single-use link through SES.
    const resetEnv = { EMAIL_PROVIDER: "ses", APP_URL: "https://10x.vedics.net" };
    const sesSend = [{ actions: ["ses:SendEmail", "ses:SendRawEmail"], resources: ["*"] }];
    api.route("POST /auth/forgot", {
      handler: "functions/auth/password-reset.forgot",
      link: [users, jwtSecret],
      environment: resetEnv,
      permissions: sesSend,
    });
    api.route("POST /auth/reset", {
      handler: "functions/auth/password-reset.reset",
      link: [users, jwtSecret],
    });

    api.route("GET /auth/me", {
      handler: "functions/auth/me.handler",
      link: authLink,
    });

    // Google sign-in (GIS credential verification + create/find user)
    api.route("POST /auth/google", {
      handler: "functions/auth/google.handler",
      link: [users, jwtSecret, googleClientId, events],
    });

    // ── Admin routes (Wedge A) ───────────────────────────────────
    // Gated by Users.role === 'admin'. See docs/ADMIN_BOOTSTRAP.md.
    const adminLink = [users, jwtSecret, events,
      journeys, streaks, focusPillars, dailyCheckins, moodLogs,
      gratitudeEntries, intentions, manifestations, selfAssessments,
      karmaTransactions];
    api.route("GET /admin/users", {
      handler: "functions/data/admin-users.handler",
      link: adminLink,
    });
    api.route("GET /admin/users/{userId}", {
      handler: "functions/data/admin-users.handler",
      link: adminLink,
    });
    // Events: public listing + calendar file; admin create-or-update.
    for (const r of ["GET /events", "GET /events/{id}/calendar"]) {
      api.route(r, { handler: "functions/data/live-events.handler", link: [liveEvents] });
    }
    api.route("POST /admin/events", {
      handler: "functions/data/live-events.handler",
      link: [users, jwtSecret, liveEvents],
    });
    api.route("GET /admin/class-registrations", {
      handler: "functions/data/admin-class-registrations.handler",
      link: [users, jwtSecret, classRegistrations],
    });

    // ── Data Routes ─────────────────────────────────────────────────

    // User profile
    const userLink = [users, jwtSecret];
    api.route("GET /data/user", {
      handler: "functions/data/user.handler",
      link: userLink,
    });
    api.route("PATCH /data/user", {
      handler: "functions/data/user.handler",
      link: userLink,
    });

    // Journey
    const journeyLink = [journeys, streaks, jwtSecret, events];
    api.route("GET /data/journey", {
      handler: "functions/data/journey.handler",
      link: journeyLink,
    });
    api.route("POST /data/journey", {
      handler: "functions/data/journey.handler",
      link: journeyLink,
    });

    // Checkin
    const checkinLink = [dailyCheckins, streaks, karmaTransactions, userBadges, journeys, jwtSecret, events, activityCompletions];
    api.route("GET /data/checkin", {
      handler: "functions/data/checkin.handler",
      link: checkinLink,
    });
    api.route("POST /data/checkin", {
      handler: "functions/data/checkin.handler",
      link: checkinLink,
    });

    // Karma Shield purchase (P0-5)
    const buyShieldLink = [streaks, karmaTransactions, jwtSecret];
    api.route("POST /data/streaks/buy-shield", {
      handler: "functions/data/buy-shield.handler",
      link: buyShieldLink,
    });

    // Goals
    const goalsLink = [goalTasks, jwtSecret];
    api.route("GET /data/goals", {
      handler: "functions/data/goals.handler",
      link: goalsLink,
    });
    api.route("POST /data/goals", {
      handler: "functions/data/goals.handler",
      link: goalsLink,
    });
    api.route("PATCH /data/goals", {
      handler: "functions/data/goals.handler",
      link: goalsLink,
    });
    api.route("DELETE /data/goals", {
      handler: "functions/data/goals.handler",
      link: goalsLink,
    });

    // Focus Pillars
    const focusPillarsLink = [focusPillars, jwtSecret];
    api.route("GET /data/focus-pillars", {
      handler: "functions/data/focus-pillars.handler",
      link: focusPillarsLink,
    });
    api.route("POST /data/focus-pillars", {
      handler: "functions/data/focus-pillars.handler",
      link: focusPillarsLink,
    });

    // Journal (gratitude, intentions, manifestations)
    const journalLink = [gratitudeEntries, intentions, manifestations, journalEntries, jwtSecret, journeys, activityCompletions];
    api.route("GET /data/journal", {
      handler: "functions/data/journal.handler",
      link: journalLink,
    });
    api.route("POST /data/journal", {
      handler: "functions/data/journal.handler",
      link: journalLink,
    });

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
    api.route("DELETE /data/activity-completion", {
      handler: "functions/data/activity-completion.handler",
      link: activityCompletionLink,
    });
    api.route("PATCH /data/journal", {
      handler: "functions/data/journal.handler",
      link: journalLink,
    });
    api.route("DELETE /data/journal", {
      handler: "functions/data/journal.handler",
      link: journalLink,
    });

    // Mood
    const moodLink = [moodLogs, jwtSecret];
    api.route("GET /data/mood", {
      handler: "functions/data/mood.handler",
      link: moodLink,
    });
    api.route("POST /data/mood", {
      handler: "functions/data/mood.handler",
      link: moodLink,
    });

    // Assessment
    const assessmentLink = [selfAssessments, jwtSecret];
    api.route("GET /data/assessment", {
      handler: "functions/data/assessment.handler",
      link: assessmentLink,
    });
    api.route("POST /data/assessment", {
      handler: "functions/data/assessment.handler",
      link: assessmentLink,
    });

    // Insights
    // Insights are computed live from check-ins / streaks / karma / journey
    // state. UserInsights is no longer read or written; kept linked so the
    // no-op POST/PATCH paths don't break if anything still references it.
    const insightsLink = [
      userInsights,
      dailyCheckins,
      streaks,
      journeys,
      karmaTransactions,
      jwtSecret,
    ];
    api.route("GET /data/insights", {
      handler: "functions/data/insights.handler",
      link: insightsLink,
    });
    api.route("POST /data/insights", {
      handler: "functions/data/insights.handler",
      link: insightsLink,
    });
    api.route("PATCH /data/insights", {
      handler: "functions/data/insights.handler",
      link: insightsLink,
    });

    // Reminders
    const remindersLink = [reminderSettings, jwtSecret];
    api.route("GET /data/reminders", {
      handler: "functions/data/reminders.handler",
      link: remindersLink,
    });
    api.route("PUT /data/reminders", {
      handler: "functions/data/reminders.handler",
      link: remindersLink,
    });

    // Reports
    const reportsLink = [journeys, dailyCheckins, karmaTransactions, streaks, userBadges, jwtSecret];
    api.route("GET /data/reports", {
      handler: "functions/data/reports.handler",
      link: reportsLink,
    });

    // Notifications
    const notificationsLink = [notifications, jwtSecret];
    api.route("GET /data/notifications", {
      handler: "functions/data/notifications.handler",
      link: notificationsLink,
    });
    api.route("PATCH /data/notifications", {
      handler: "functions/data/notifications.handler",
      link: notificationsLink,
    });

    // Content Progress
    const contentProgressLink = [contentProgress, jwtSecret];
    api.route("GET /data/content-progress", {
      handler: "functions/data/content-progress.handler",
      link: contentProgressLink,
    });
    api.route("POST /data/content-progress", {
      handler: "functions/data/content-progress.handler",
      link: contentProgressLink,
    });

    // Achievements
    const achievementsLink = [userBadges, karmaTransactions, jwtSecret];
    api.route("GET /data/achievements", {
      handler: "functions/data/achievements.handler",
      link: achievementsLink,
    });

    // ── Daily Brief (Phase 2 wedge) ─────────────────────────────
    // GET-only. Live-composes a personalized one-liner from the User Context
    // Pack — fans out across 11 per-user tables. Template-only in V1; the AI
    // swap-in replaces composeBrief() without changing the route shape.
    // See docs/superpowers/specs/2026-05-19-user-context-pack-and-daily-brief-design.md
    const dailyBriefLink = [
      users,
      journeys,
      streaks,
      focusPillars,
      dailyCheckins,
      moodLogs,
      gratitudeEntries,
      intentions,
      manifestations,
      selfAssessments,
      karmaTransactions,
      jwtSecret,
      events,
      anthropicApiKey, // Wedge C: AI swap-in for the daily brief
    ];
    api.route("GET /data/daily-brief", {
      handler: "functions/data/daily-brief.handler",
      link: dailyBriefLink,
    });

    // ── Chat (AI Assistant) ─────────────────────────────────────
    api.route("POST /chat", {
      handler: "functions/chat/chat.handler",
      link: [jwtSecret, anthropicApiKey],
    });

    // ── Public Dosha Test (P0-4) ────────────────────────────────
    // No auth — anyone can take the test and share their result link.
    api.route("POST /data/dosha-test/anonymous", {
      handler: "functions/data/dosha-test-anonymous.handler",
      link: [anonymousDoshaResults, events],
    });
    api.route("GET /data/dosha-test/anonymous", {
      handler: "functions/data/dosha-test-anonymous.handler",
      link: [anonymousDoshaResults, events],
    });

    // ── Newsletter (public, no auth) ────────────────────────────
    api.route("POST /newsletter/subscribe", {
      handler: "functions/data/newsletter.handler",
      link: [newsletterSubscribers, events],
    });

    // ── Live-cohort registration (public, no auth) ──────────────
    api.route("POST /class-registration", {
      handler: "functions/data/class-registration.handler",
      link: [classRegistrations],
    });

    // ── Web Push (P0-1) ─────────────────────────────────────────
    const pushLink = [pushSubscriptions, jwtSecret];
    api.route("POST /data/push/subscribe", {
      handler: "functions/data/push-subscribe.handler",
      link: pushLink,
    });
    api.route("DELETE /data/push/subscribe", {
      handler: "functions/data/push-subscribe.handler",
      link: pushLink,
    });
    api.route("POST /data/push/test", {
      handler: "functions/data/push-test.handler",
      link: [pushSubscriptions, vapidPublicKey, vapidPrivateKey, jwtSecret],
    });

    // Public, token-signed unsubscribe link embedded in every lifecycle email.
    api.route("GET /data/email/unsubscribe", {
      handler: "functions/data/email-unsubscribe.handler",
      link: [reminderSettings, jwtSecret],
    });

    // Subscription / entitlement (M1, scaffold). Checkout returns 501 until a
    // payment gateway is wired (PAYMENTS_PROVIDER defaults to "none").
    api.route("GET /data/subscription", {
      handler: "functions/data/subscription.handler",
      link: [subscriptions, jwtSecret],
    });
    api.route("POST /data/subscription/checkout", {
      handler: "functions/data/subscription.handler",
      link: [subscriptions, jwtSecret],
    });

    // Cron senders — each runs every 15 min and fans out by user-local time.
    const cronLink = [
      pushSubscriptions,
      reminderSettings,
      journeys,
      streaks,
      dailyCheckins,
      vapidPublicKey,
      vapidPrivateKey,
    ];

    new sst.aws.Cron("MorningPush", {
      schedule: "rate(15 minutes)",
      job: { handler: "functions/crons/morning-push.handler", link: cronLink },
    });

    new sst.aws.Cron("EveningPush", {
      schedule: "rate(15 minutes)",
      job: { handler: "functions/crons/evening-push.handler", link: cronLink },
    });

    new sst.aws.Cron("SandhyaPush", {
      schedule: "rate(15 minutes)",
      job: { handler: "functions/crons/sandhya-push.handler", link: cronLink },
    });

    new sst.aws.Cron("StreakSavePush", {
      schedule: "rate(15 minutes)",
      job: { handler: "functions/crons/streak-save-push.handler", link: cronLink },
    });

    new sst.aws.Cron("RecoveryPush", {
      schedule: "rate(15 minutes)",
      job: { handler: "functions/crons/recovery-push.handler", link: cronLink },
    });

    // Lifecycle email (RC1). Runs hourly, scans users, sends welcome / day-N
    // milestone / completion / win-back emails through SES (functions/lib/email.ts).
    new sst.aws.Cron("LifecycleEmail", {
      schedule: "rate(1 hour)",
      job: {
        handler: "functions/crons/lifecycle-email.handler",
        link: [...cronLink, users, jwtSecret],
        // Real mail through SES (owner approved 2026-12-09). The cron skips
        // test accounts and reserved domains and never mails a backlog.
        permissions: [{ actions: ["ses:SendEmail", "ses:SendRawEmail"], resources: ["*"] }],
        environment: {
          EMAIL_PROVIDER: "ses",
          APP_URL: "https://10x.vedics.net",
          API_URL: api.url,
        },
      },
    });

    // ── Next.js Site (P0-3) ─────────────────────────────────────────
    // Switched from sst.aws.StaticSite (output: "export") to the Nextjs
    // construct so the (public) route group is server-rendered and
    // crawlable. (main) and (auth) routes keep their "use client" layouts
    // — they still hydrate the same way, just from a real SSR shell now.
    // Direct (non-spread) domain config so Pulumi sees the change as an
    // explicit property. The spread-conditional pattern was being treated
    // as a no-op by the diff engine and the CloudFront distribution wasn't
    // updated. Only the production stage owns 10x.vedics.net; other
    // stages set this to undefined.
    const siteDomain = $app.stage === "production"
      ? {
          name: "10x.vedics.net",
          dns: false as const,
          cert: "arn:aws:acm:us-east-1:248825820556:certificate/8c0c846b-733a-4b5a-a9a0-e70101fdbb34",
        }
      : undefined;

    const site = new sst.aws.Nextjs("VedicTransformSite", {
      // OpenNext refuses Next 15.x after its support window closed. Prod
      // already runs 15.5; this keeps deploys working until the Next 16
      // upgrade. Remove the flag as part of that upgrade.
      buildCommand:
        "npx --yes @opennextjs/aws@3.9.14 build --dangerously-use-unsupported-next-version true",
      domain: siteDomain,
      environment: {
        NEXT_PUBLIC_API_URL: api.url,
        // Expose only the *public* VAPID key to the client; the private
        // key stays in the SST secret and is loaded by Lambda at runtime.
        NEXT_PUBLIC_VAPID_PUBLIC_KEY: vapidPublicKey.value,
        // OAuth client ID is public (it's in the GIS button render) —
        // safe to embed at build time as a NEXT_PUBLIC_* env var.
        NEXT_PUBLIC_GOOGLE_CLIENT_ID: googleClientId.value,
      },
    });

    return {
      api: api.url,
      site: site.url,
    };
  },
});
