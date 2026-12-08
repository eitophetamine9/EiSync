<div align="center">

<img src="./public/logo.svg" alt="EiSync transparent logo" width="160" />

<h1>EiSync</h1>

<p>Cross-platform mood, energy, and BPM queue workstation unifying YouTube and Spotify into a single deterministic playback arc.</p>

<p>
  <a href="https://github.com/eitophetamine9/EiSync/releases"><img src="https://img.shields.io/badge/release-v1.3.0-4DC9E6?style=flat-square&labelColor=111318" alt="Release" /></a>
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

- **Cross-Platform Track & Playlist Unification:** Import public YouTube, YouTube Music, and Spotify playlist URLs or search live across providers. Public Spotify playlist links are matched to playable YouTube video IDs and cached in Postgres so any visitor can stream immediately without Spotify OAuth.
- **Precision Multi-Context AI Curation:** Describe a vibe in plain language, then stack additional mood layers (`+ Slower`, `+ Darker`, `+ Acoustic`, or custom follow-ups) on top of what was already queried. Server-side Gemini (`gemini-2.5-flash` with `gemini-2.5-flash-lite` retry) generates verified real song seeds matched cleanly against studio catalogs with karaoke/cover rejection.
- **Prompt Security Guard & Rate Limiting:** All AI endpoints sanitize inputs, strip control characters, block prompt-injection and secret-exfiltration patterns, isolate system instructions, and enforce per-IP sliding-window rate limits.
- **Implicit Behavior Adaptation:** Early skips (`< 20s`), track completions, and replays feed back into the deterministic queue scorer to penalize skipped artists/energy brackets and reinforce preferred vibes without manual slider adjustments.
- **Explainable Queue, Saved Playlist & Keyboard Control:** Every queued track displays its match score and selection reason. Full keyboard support includes `Space` (play/pause), `N` (next), `J`/`K` (reorder), `R` (re-roll), `P` (keep/remove track in Saved Playlist), `/` (AI prompt focus), and `?` (shortcut map), alongside 1-click DJ Tone Characters (`Warm Analog`, `Velvet Down`, `Crisp Focus`, `Club Drive`), session history replay, and `/deck?vibe=...` share links.
- **Optional Native Spotify Playback:** Allowlisted Spotify Premium accounts or power users with a bring-your-own `SPOTIFY_CLIENT_ID` can enable direct Spotify Web Playback SDK handoffs alongside the embedded YouTube IFrame player.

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
| `/` | Sonic stage hero overview with animated music smoke, manual stage switcher, 4-column capability strip, and sculpted footer |
| `/deck` | Tactile audio workstation with AI Command Bar, Track Crate, Explainable Queue, Transport Bar, and 4-step Spotlight Tour |
| `/guide` | Operator manual covering playlist imports, AI autopilot vs. manual faders, keyboard shortcuts, and Spotify Connect |

### API Routes

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/auth/[...all]` | `GET`, `POST` | Better Auth session, email/password, and Google OAuth handler |
| `/api/ai/intent` | `POST` | Guarded Gemini intent parser translating natural-language prompts into queue parameters |
| `/api/ai/autotag` | `POST` | Guarded batch track profiler inferring `moodTags`, `energy`, and `bpm` into `tracks_cache` |
| `/api/import/playlist` | `POST` | Imports YouTube, YouTube Music, or public Spotify playlists into `tracks_cache` and `user_library_tracks` |
| `/api/youtube/search` | `GET` | Cache-first YouTube Data API v3 search proxy |
| `/api/spotify/login` | `GET` | Optional Spotify OAuth redirect (supports `?client_id=` BYO Client ID) |
| `/api/spotify/callback` | `GET` | Spotify token exchange stored in AES-256-GCM encrypted HTTP-only cookies |
| `/api/spotify/token` | `GET`, `DELETE` | Server-side Spotify token refresh and disconnect |
| `/api/spotify/search` | `GET` | Authenticated Spotify track and audio-features search |
| `/api/tracks/tags` | `POST` | Persist user mood tag, energy, and BPM overrides |
| `/api/presets` | `GET`, `POST` | List and save user `vibe_presets` |
| `/api/presets/[id]` | `DELETE` | Delete a user-owned preset |
| `/api/health` | `GET` | Service health check |

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env.local` and configure your environment variables:

```bash
cp .env.example .env.local
```

3. Apply the PostgreSQL schema migration to your Neon database:

```bash
psql "$DATABASE_URL" -f db/migrations/0001_initial_schema.sql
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
