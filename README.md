<div align="center">

<img src="./public/logo.svg" alt="EiSync transparent logo" width="160" />

<h1>EiSync</h1>

<p>Cross-platform mood, energy, and BPM queue workstation unifying YouTube and Spotify into a single deterministic playback arc.</p>

<p>
  <a href="https://github.com/eitophetamine9/EiSync/releases"><img src="https://img.shields.io/badge/release-v1.5.0-4DC9E6?style=flat-square&labelColor=111318" alt="Release" /></a>
  <a href="https://github.com/eitophetamine9/EiSync/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/eitophetamine9/EiSync/ci.yml?branch=main&style=flat-square&label=CI&labelColor=111318" alt="CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-FF6B1A?style=flat-square&labelColor=111318" alt="License: MIT" /></a>
  <a href="https://nextjs.org/docs"><img src="https://img.shields.io/badge/Next.js-16.5-111318?style=flat-square&logo=nextdotjs&logoColor=F2F0EC" alt="Next.js" /></a>
  <a href="https://www.typescriptlang.org/docs/"><img src="https://img.shields.io/badge/TypeScript-5-111318?style=flat-square&logo=typescript&logoColor=4DC9E6" alt="TypeScript" /></a>
  <a href="https://tailwindcss.com/docs"><img src="https://img.shields.io/badge/Tailwind_CSS-v4-111318?style=flat-square&logo=tailwindcss&logoColor=4DC9E6" alt="Tailwind CSS" /></a>
  <a href="https://neon.tech/docs"><img src="https://img.shields.io/badge/Neon-Postgres-111318?style=flat-square&logo=postgresql&logoColor=4DC9E6" alt="Neon Postgres" /></a>
  <a href="https://www.better-auth.com/docs"><img src="https://img.shields.io/badge/Better_Auth-1.x-111318?style=flat-square&logoColor=F2F0EC" alt="Better Auth" /></a>
  <a href="https://ai.google.dev/gemini-api/docs"><img src="https://img.shields.io/badge/Google_Gemini-%40google%2Fgenai-111318?style=flat-square&logo=googlegemini&logoColor=4DC9E6" alt="Google Gemini" /></a>
  <a href="https://developers.google.com/youtube/v3"><img src="https://img.shields.io/badge/YouTube-Data_API_v3-111318?style=flat-square&logo=youtube&logoColor=FF0000" alt="YouTube Data API" /></a>
  <a href="https://developer.spotify.com/documentation/web-api"><img src="https://img.shields.io/badge/Spotify-Web_API-111318?style=flat-square&logo=spotify&logoColor=1DB954" alt="Spotify Web API" /></a>
</p>

</div>

## Overview

EiSync solves fragmented listening across YouTube and Spotify by normalizing tracks into one catalog, scoring upcoming tracks against session energy curves, and adapting in real time to listener behavior.

### Core Capabilities

- **Cross-Platform Crates, Smart Cleaner & Mixtape Studio v2:** Import public YouTube, YouTube Music, and Spotify playlist URLs, paste plain-text `Artist - Title` tracklists, clean canonical duplicates and broken YouTube links with 1 click, export M3U/CSV, manage published `/mix/[slug]` mixtapes in `MyMixtapesDrawer`, and share dynamic OpenGraph cards with inline track previews.
- **Queue Power Controls, Energy Arc Graph & DJ Flow Lock:** Reorder queue slots via drag-and-drop or `Alt+ArrowUp`/`Alt+ArrowDown`, multi-select for bulk Save to Crate or bulk Remove, pin slots (`F`) across re-rolls, undo up to 10 queue changes (`U`), inspect Energy & BPM arcs, and enforce Listening Guardrails with DJ Flow Lock.
- **Playback Recovery, Crossfade Curves, Cues, Synced Lyrics & Diagnostics:** Auto-recover embed-blocked (`101`/`150`) YouTube tracks with alternate streams, switch Crossfade Curves (Off, 2s, 5s, 8s), inspect adapter health in `PlaybackDiagnosticsPopover`, drop timestamped DJ Cue Points (`C`), follow synced LRC lyrics, and enter Zen Theater Mode (`Z`).
- **Account & Privacy Hub, Command Palette (`Ctrl+K`) & Mobile Deck:** View connected providers, migrate local guest crates into Postgres, download a full JSON account export, clear history, or delete your account in `AccountSettingsModal`; navigate on mobile with the 4-tab sticky workspace bar and offline banner.
- **Hardened Auth & Optional Spotify Playback:** Better Auth encrypts Google OAuth tokens at rest with XChaCha20-Poly1305 behind CSP, HSTS, `no-store` auth headers, and sliding-window API rate limits. Optional Spotify Web Playback SDK support remains available for allowlisted or BYO `SPOTIFY_CLIENT_ID` setups.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.5 (App Router, Turbopack, Partial Prerendering) |
| Language | TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) |
| Styling & Motion | Tailwind CSS v4, Lenis smooth scroll, Space Grotesk & Geist Mono |
| Database | Neon Postgres (`pg` pool + SQL migrations in `db/migrations/`) |
| Authentication | Better Auth (Email/Password + Google OAuth with `youtube.readonly`) |
| AI Layer | `@google/genai` (`gemini-3.8-flash` for intent, `gemini-3.5-flash-lite` for autotagging) |
| Playback & Media | YouTube Data API v3, YouTube IFrame Player API, Spotify Web API & Web Playback SDK |
| Testing | Vitest |

## Architecture & Routes

### Pages

| Route | Purpose |
|---|---|
| `/` | Sonic stage hero overview with animated music smoke, manual stage switcher, capability strip, and data transparency summary |
| `/deck` | Audio workstation with AI Command Bar, Track Crate, Explainable Queue, Crate Cleaner, Diagnostics, Account Hub, Zen Mode, and `Ctrl+K` Command Palette |
| `/mix/[slug]` | Public shareable mixtape view with inline quick-preview, tracklist copy, dynamic OpenGraph card, and 1-click Clone to Studio Deck |
| `/guide` | Operator manual covering imports, AI autopilot, queue power controls, crate cleaner, diagnostics, shortcuts, and Spotify Connect |
| `/privacy` | Public Privacy Policy detailing data collection, Google API Limited Use compliance, and deletion controls |
| `/terms` | Public Terms of Service covering platform use and third-party media integrations |

### API Routes

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/auth/[...all]` | `GET`, `POST` | Better Auth session, email/password, and Google OAuth handler (`no-store`) |
| `/api/account` | `GET`, `DELETE` | Returns connected providers and account counts; deletes account, mixtapes, and Spotify cookies |
| `/api/account/export` | `GET` | Downloads full JSON export of crates, history, cues, presets, and mixtapes |
| `/api/account/migrate` | `POST` | Batched `UNNEST` migration of local guest crates and cues into Postgres |
| `/api/ai/intent` | `POST` | Guarded Gemini intent parser translating natural-language prompts into queue parameters |
| `/api/ai/autotag` | `POST` | Guarded batch track profiler inferring `moodTags`, `energy`, and `bpm` into `tracks_cache` |
| `/api/import/playlist` | `POST` | Imports YouTube, YouTube Music, or public Spotify playlists into `tracks_cache` and `user_library_tracks` |
| `/api/playlist` | `GET`, `POST`, `PATCH`, `DELETE` | Manages multiple named playlist crates (create, rename, delete) per user in Postgres |
| `/api/playlist/import-text` | `POST` | Batch-resolves pasted `Artist - Title` tracklists into playable YouTube tracks |
| `/api/mixtapes` | `GET`, `POST`, `DELETE` | Lists user mixtapes, publishes public `/mix/[slug]` snapshots (BotID-protected), and deletes owned mixtapes |
| `/api/mixtapes/[slug]` | `GET` | Fetches a published mixtape snapshot by validated slug |
| `/api/history` | `GET`, `POST`, `DELETE` | Persists and retrieves signed-in listening history journal entries |
| `/api/tracks/cues` | `GET`, `POST`, `DELETE` | Persists and retrieves owner-scoped per-track DJ hot cue points |
| `/api/signals` | `GET`, `POST`, `DELETE` | Persists likes, dislikes, skips, completions, replays, and blocked artists |
| `/api/youtube/search` | `GET` | Cache-first YouTube Data API v3 search proxy |
| `/api/spotify/login` | `GET` | Optional Spotify OAuth redirect (supports `?client_id=` BYO Client ID) |
| `/api/spotify/callback` | `GET` | Spotify token exchange stored in AES-256-GCM encrypted HTTP-only cookies |
| `/api/spotify/token` | `GET`, `DELETE` | Server-side Spotify token refresh and disconnect |
| `/api/spotify/search` | `GET` | Authenticated Spotify track and audio-features search |
| `/api/tracks/tags` | `POST` | Persist user mood tag, energy, and BPM overrides |
| `/api/presets` | `GET`, `POST` | List and save user `vibe_presets` |
| `/api/presets/[id]` | `DELETE` | Delete a user-owned preset |
| `/api/health` | `GET` | Service health and live database connectivity check (returns `503` when degraded) |

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env.local` and configure your environment variables:

```bash
cp .env.example .env.local
```

3. Apply the PostgreSQL schema migrations (`0001` through `0010`) to your Neon database:

```bash
for f in db/migrations/*.sql; do psql "$DATABASE_URL" -f "$f"; done
```

4. Start the development server:

```bash
npm run dev
```

5. Run verification checks:

```bash
npm run typecheck
npm test
npm run lint
npm run build
```

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | Neon Postgres connection string (`?sslmode=require`) |
| `BETTER_AUTH_SECRET` | Yes | 32+ character random secret for Better Auth |
| `AUTH_SECRET` | Yes | Matching 32+ character secret |
| `BETTER_AUTH_URL` | Yes | Base URL (`http://127.0.0.1:3000` locally, `https://<domain>` in production) |
| `NEXT_PUBLIC_APP_URL` | Yes | Public app URL matching `BETTER_AUTH_URL` |
| `EISYNC_COOKIE_SECRET` | Yes | 32+ character secret for encrypting optional Spotify session cookies |
| `YOUTUBE_API_KEY` | Yes | Google Cloud YouTube Data API v3 key |
| `GEMINI_API_KEY` | Recommended | Google Gemini API key (falls back to local deterministic heuristics if omitted) |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth Client ID for Google sign-in and private YouTube Music playlists |
| `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth Client Secret |
| `SPOTIFY_CLIENT_ID` | Optional | Spotify Developer App Client ID for allowlisted/BYO native SDK playback |
| `SPOTIFY_CLIENT_SECRET` | Optional | Spotify Developer App Client Secret |
| `SPOTIFY_REDIRECT_URI` | Optional | OAuth callback URL (`https://<domain>/api/spotify/callback`) |

## License & Attribution

Copyright (c) 2026 John Erick Santizo (`eitophetamine9`).

This project is licensed under the **MIT License** — see [LICENSE](./LICENSE) for full terms. Anyone who uses, forks, modifies, or distributes this source code must retain the above copyright notice and permission notice in all copies or substantial portions of the Software.
