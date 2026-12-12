# Mantra & Puja Calendar

**Mantra & Puja Calendar – Daily Panchang & Tithi.** A clean, zero-clutter Hindu calendar with
smart Tithi/Vrat reminders and YouTube-powered mantras with synced lyrics.

|                     |                              |
| ------------------- | ---------------------------- |
| App label           | Mantra Calendar              |
| Bundle / package ID | `com.mantrapujacalendar.app` |
| Deep links          | `mantrapuja://`              |
| Web                 | mantrapujacalendar.com       |

## Repository layout

```
apps/mobile/            Expo SDK 58 app (Expo Router, NativeWind, TanStack Query, MMKV)
workers/api/            Cloudflare Worker API (Hono 5, Zod)
packages/ui/            Design tokens (tokens.json), colour/contrast utils, NativeWind preset
packages/shared-types/  Zod schemas shared by app + Workers, generated Supabase types
packages/panchang-core/ Panchang + vrat engine (pure TS, runs on-device and in Workers)
supabase/               config.jsonc, migrations, seed, RLS tests, Docker-free type generation
.github/workflows/      CI, Worker deploy on main, EAS build on tags
```

Packages that arrive with later build steps: `workers/cron` (step 3) and `apps/web` (step 9).

## Panchang engine

`packages/panchang-core` computes everything from `astronomy-engine` (MIT); there is no Swiss
Ephemeris. It uses the Lahiri ayanamsa, Udaya tithi (the tithi at sunrise names the day), Amanta
and Purnimanta months with Adhik masa, and Rahu Kaal, Yamaganda, Gulika, Abhijit and Choghadiya.

```ts
import { PanchangCalendar, computeDay } from '@mantra/panchang-core';

const bengaluru = { latitude: 12.97194, longitude: 77.59369, timeZone: 'Asia/Kolkata' };
computeDay(bengaluru, '2026-12-12'); // sunrise, tithis with end times, masa, Rahu Kaal …
new PanchangCalendar(bengaluru).observances('2026-12-01', '2026-12-31', {
  ekadashiSchool: 'smarta',
});
```

Vrat rules are data (`VRAT_RULES`), not if/else code. Every observance carries a one-line reason
for the UI, such as "Chaturthi is active when the moon rises at 8:42 PM."

The golden tests in `test/golden` compare the engine with published Drik Panchang data for
Bengaluru, Mangaluru, Mumbai, Chennai, New Delhi, New Jersey and London. They cover complete
2026 lists of Ekadashi, Sankashti, Masik Shivaratri and Pradosh; Ganesh Chaturthi, Diwali and
Maha Shivaratri for 2025–2027; and sunrise, tithi, nakshatra and kaal times. Reviewed differences
go in `known-mismatches.ts`, and any new difference fails the test.

## Prerequisites

- **Node.js ≥ 22.19**, ideally 24 LTS (`.nvmrc`). Wrangler needs at least 22.19.
- **pnpm 10** (`corepack enable` picks up the version pinned in `package.json`).
- Optional: **Docker**, for the full local Supabase stack (`pnpm --filter @mantra/db start`).
  Tests and type generation do not need it.
- For local Android builds: the Android SDK, `ANDROID_HOME` pointing at it, and **JDK 17**
  (`JAVA_HOME`). React Native 0.88's Gradle plugin targets the Java 17 toolchain. iOS builds need
  Xcode on macOS. EAS Build works without any of this.

Every command below is a single command, so it works the same in PowerShell 5.1, cmd and bash.
Windows PowerShell 5.1 has no `&&`; run the lines one at a time.

## Getting started

```bash
pnpm install
pnpm check            # typecheck + lint + test across every workspace (Turborepo)
pnpm setup:env        # creates apps/mobile/.env.local and workers/api/.dev.vars from the examples
```

### Windows: one-time machine setup

```powershell
winget upgrade --id OpenJS.NodeJS.22                 # or: winget install --id OpenJS.NodeJS.LTS
winget install --id Microsoft.OpenJDK.17
[Environment]::SetEnvironmentVariable('ANDROID_HOME', "$env:LOCALAPPDATA\Android\Sdk", 'User')
```

Then set `JAVA_HOME` to the JDK 17 folder (under `C:\Program Files\Microsoft\`), add
`%ANDROID_HOME%\platform-tools` to your user `Path`, and open a new terminal.

### Environment

`pnpm setup:env` creates both files from their committed examples. It never overwrites a file
that already exists.

| File                                               | Purpose                                                                            |
| -------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `apps/mobile/.env.local` (from `.env.example`)     | `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_API_URL` |
| `workers/api/.dev.vars` (from `.dev.vars.example`) | Worker vars and secrets for `wrangler dev`                                         |

The API URL and the Supabase settings are validated separately, so the app can talk to the
Worker before a Supabase project exists.

Only the Supabase anon/publishable key and the public Worker URL ship in the app. Service-role
keys and API keys live only in Worker secrets.

### Mobile app

The app depends on native modules (MMKV), so its normal target is a **development build**. Run
these from the repo root:

```bash
pnpm android          # expo run:android: builds and installs the dev client, then starts Metro
pnpm mobile           # Metro only, for a dev client that is already installed
pnpm mobile:go        # Metro in Expo Go mode (works until a screen imports MMKV)
pnpm --filter @mantra/mobile icons     # re-render icon/splash PNGs from the SVG diya mark
pnpm --filter @mantra/mobile doctor    # expo-doctor
```

On Android, `127.0.0.1` means the phone or emulator itself. To reach `pnpm api` on your computer
with the default `EXPO_PUBLIC_API_URL`, forward the port once per device connection:

```bash
adb reverse tcp:8787 tcp:8787
```

EAS: run `eas init` once and store the project ID as `EAS_PROJECT_ID` (in EAS environment
variables, and as a GitHub Actions variable). That turns on EAS Update in `app.config.ts`. Build
profiles are in `eas.json`.

### API Worker

```bash
pnpm api                                                    # wrangler dev on :8787 (Node ≥ 22.19)
pnpm --filter @mantra/api exec wrangler secret put SUPABASE_SERVICE_ROLE_KEY
pnpm --filter @mantra/api run deploy                        # production (top-level config)
pnpm --filter @mantra/api exec wrangler deploy --env staging
```

`GET /health` and `GET /v1/health` return the shared `HealthResponse` contract. The app talks to
the Worker through Hono's typed client (`hc<AppType>`), so route and payload types flow from the
Worker code into the app.

### Supabase

- Migrations live in `supabase/migrations`. Every public table has RLS. Helper functions sit in a
  non-exposed `private` schema.
- `pnpm db:types` regenerates `packages/shared-types/src/database.types.ts` from the migrations.
  It runs them in PGlite (in-process Postgres 17 + pgvector + pg_trgm), so it needs no Docker.
  Once a project is linked, `pnpm --filter @mantra/db gen:types:remote` uses the official generator.
- `pnpm --filter @mantra/db test` applies all migrations and the seed in PGlite, then checks RLS
  as `anon`, `authenticated` and `service_role`. It also checks that the generated types are fresh
  and that the Zod enums match the SQL `CHECK` constraints.
- Hosted project: `supabase link --project-ref <ref>`, then `pnpm --filter @mantra/db push`.
  Turn on Anonymous sign-ins, Phone (an SMS provider; India needs DLT registration), Google and
  Apple in the dashboard.

## CI (GitHub Actions)

| Workflow              | Trigger                            | Needs                                                                              |
| --------------------- | ---------------------------------- | ---------------------------------------------------------------------------------- |
| `ci.yml` → check      | every push / PR                    | —                                                                                  |
| `ci.yml` → deploy-api | push to `main`, after check passes | secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` (environment `production`) |
| `eas-build.yml`       | tag `v*`                           | secret `EXPO_TOKEN`, variable `EAS_PROJECT_ID`                                     |

## Design system

`packages/ui/tokens.json` is the single source of truth: colours (light, dark, night), type
scale, spacing, radii and motion. The NativeWind preset turns colours into CSS variables
(`bg-bg`, `text-text-muted`, `bg-primary` …). `ThemeProvider` swaps palettes at runtime, and
`<ThemeProvider scheme="night">` forces the no-blue-light sleep palette for a subtree.

A test enforces WCAG AA (≥ 4.5:1) for every text/background pair in every scheme. For that
reason saffron text uses `primary-text` (`#A34E10` on ivory). The spec's `#E0701F` is only
3.0:1 on ivory, so it stays for fills and icons. Buttons on saffron use dark `on-primary` text.
