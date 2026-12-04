# EiSync

[![Release](https://img.shields.io/badge/release-v0.1.0-0FA4AF?style=flat-square)](https://github.com/eitophetamine9/EiSync/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-FF4D00?style=flat-square)](./LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16.5-080A0B?style=flat-square&logo=nextdotjs&logoColor=EAF4F5)](https://nextjs.org/docs)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-0B1B1E?style=flat-square&logo=typescript&logoColor=EAF4F5)](https://www.typescriptlang.org/docs/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-0B1B1E?style=flat-square&logo=tailwindcss&logoColor=0FA4AF)](https://tailwindcss.com/docs)
[![Neon Postgres](https://img.shields.io/badge/Neon-Postgres-0B1B1E?style=flat-square&logo=postgresql&logoColor=0FA4AF)](https://neon.tech/docs)
[![Better Auth](https://img.shields.io/badge/Better_Auth-1.x-0B1B1E?style=flat-square)](https://www.better-auth.com/docs)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-%40google%2Fgenai-0B1B1E?style=flat-square&logo=googlegemini&logoColor=0FA4AF)](https://ai.google.dev/gemini-api/docs)
[![YouTube Data API](https://img.shields.io/badge/YouTube-Data_API_v3-0B1B1E?style=flat-square&logo=youtube&logoColor=FF0000)](https://developers.google.com/youtube/v3)
[![Spotify Web API](https://img.shields.io/badge/Spotify-Web_API-0B1B1E?style=flat-square&logo=spotify&logoColor=1DB954)](https://developer.spotify.com/documentation/web-api)

Cross-platform mood, energy, and BPM queue workstation unifying YouTube and Spotify into a single deterministic playback arc.

## Overview

EiSync solves fragmented listening across YouTube and Spotify by normalizing tracks into one catalog, scoring upcoming tracks against session energy curves, and adapting in real time to listener behavior.

### Core Capabilities

- **Cross-Platform Track & Playlist Unification:** Import public YouTube, YouTube Music, and Spotify playlist URLs or search live across providers. Public Spotify playlist links are matched to playable YouTube video IDs and cached in Postgres so any visitor can stream immediately without Spotify OAuth.
- **Zero-Friction AI Intent & Batch Profiling:** Describe a session in plain language (e.g., `2am coding in the rain, start calm and build focus`). Server-side Gemini endpoints translate intent into mood filters, energy targets, BPM bounds, and session arcs, and automatically profile newly imported playlists for mood, energy, and BPM.
- **Prompt Security Guard & Rate Limiting:** All AI endpoints sanitize inputs, strip control characters, block prompt-injection and secret-exfiltration patterns, isolate system instructions, and enforce per-IP sliding-window rate limits.
- **Implicit Behavior Adaptation:** Early skips (`< 20s`), track completions, and replays feed back into the deterministic queue scorer to penalize skipped artists/energy brackets and reinforce preferred vibes without manual slider adjustments.
- **Explainable Queue & Keyboard Control:** Every queued track displays its match score, energy meter, and human-readable selection reason. Full keyboard support includes `Space` (play/pause), `N` (next), `J`/`K` (reorder), and `R` (re-roll).
- **Optional Native Spotify Playback:** Allowlisted Spotify Premium accounts or power users with a bring-your-own `SPOTIFY_CLIENT_ID` can enable direct Spotify Web Playback SDK handoffs alongside the embedded YouTube IFrame player.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.5 (App Router, Turbopack, Partial Prerendering) |
| Language | TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) |
| Styling & Motion | Tailwind CSS v4, Lenis smooth scroll, Space Grotesk & JetBrains Mono |
| Database | Neon Postgres (`pg` pool + SQL migrations in `db/migrations/`) |
| Authentication | Better Auth (Email/Password + Google OAuth with `youtube.readonly`) |
| AI Layer | `@google/genai` (`gemini-3.8-flash` for intent, `gemini-3.5-flash-lite` for autotagging) |
| Playback & Media | YouTube Data API v3, YouTube IFrame Player API, Spotify Web API & Web Playback SDK |
| Testing | Vitest |

## Architecture & Routes

### Pages

| Route | Purpose |
|---|---|
| `/` | Editorial overview with live interactive queue simulation and compatibility breakdown |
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

## Vercel Deployment Notes

- `vercel.json` pins serverless functions to `sin1` (Singapore) to minimize latency to Southeast Asia Neon Postgres instances and configures `maxDuration: 30` for `/api/ai/*` and `/api/import/*`.
- `src/lib/auth/auth.ts` dynamically trusts `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `VERCEL_URL`, `VERCEL_BRANCH_URL`, and `VERCEL_PROJECT_PRODUCTION_URL` so preview and production deployments work without origin mismatches.
- `next.config.ts` whitelists `i.ytimg.com`, `i.scdn.co`, and `lh3.googleusercontent.com` under `images.remotePatterns`.

## License & Attribution

Copyright (c) 2026 John Erick Santizo (`eitophetamine9`).

This project is licensed under the **MIT License** — see [LICENSE](./LICENSE) for full terms. Anyone who uses, forks, modifies, or distributes this source code must retain the above copyright notice and permission notice in all copies or substantial portions of the Software.
