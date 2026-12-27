# Changelog

All notable changes to EiSync are documented in this file.

## [1.5.0] - 2026-12-27

### Added
- **Account and privacy hub:** Added `/api/account` (`GET`, `DELETE`), `/api/account/export` (full JSON account download), `/api/account/migrate` (batched `UNNEST` import of local guest crates and cues), `AccountSettingsModal`, and `GuestMigrationBanner`.
- **Queue power controls and crate health:** Added drag-and-drop and `Alt+ArrowUp`/`Alt+ArrowDown` queue reordering, multi-select bulk save and bulk remove with Undo restoration, queue change badges, and `crateHealthAnalyzer` for detecting and repairing canonical duplicates and broken YouTube links.
- **Playback recovery, crossfade curves, and diagnostics:** Added automatic YouTube fallback stream recovery on embed/region errors (`101`/`150`), selectable Crossfade Curves (Off, Quick Cut 2s, Smooth 5s, Club Blend 8s), persisted playback preferences, and `PlaybackDiagnosticsPopover`.
- **Mixtape studio v2 and OpenGraph cards:** Added `GET`/`DELETE` mixtape ownership endpoints, `MyMixtapesDrawer`, inline YouTube quick-preview and plain tracklist copy on `/mix/[slug]`, dynamic `generateMetadata`, and `next/og` image routes for `/` and `/mix/[slug]`.
- **Mobile workspace, accessibility, SEO, and resilience:** Added a 4-tab sticky mobile bar (Queue, Crate, Mood, Insights), `OfflineStatusBanner`, `useFocusTrap`, `DeckLiveAnnouncer`, skip-to-content navigation, `robots.ts`, `sitemap.ts`, `error.tsx`, `not-found.tsx`, `deck/error.tsx`, and `deck/loading.tsx`.
- **Security and CI/CD:** Added XChaCha20-Poly1305 OAuth token encryption at rest, strict production auth secret checks, CSP and `no-store` auth/API headers, shared sliding-window rate limiting and payload sanitization, SQL migration `0010_mixtape_owner_and_indexes.sql`, GitHub issue/PR templates, and a GitHub Actions CI workflow.
- **Deck modularization:** Extracted `usePlaybackBridge`, `useDeckPersistence`, `useQueueActions`, `useCrateManager`, `useDeckModals`, `useOfflineStatus`, and `playbackErrors.ts`, and memoized `LiveQueuePanel`, `TrackBrowser`, and `MoodArcDeck`.

### Fixed
- Scoped `/api/tracks/cues` upserts by `user_id` to prevent cross-user IDOR overwrites.
- Prevented manual queue reorders and bulk removals from snapping back via `pinnedSlots` rebuild triggers.
- Stabilized `useFocusTrap` escape handlers so 400ms playback progress ticks do not steal focus inside modals.
- Fixed Club Blend 8s crossfade clamping, double-play on crossfade advance, and async races during pause and embed recovery.
- Updated crate link repair to replace YouTube `sourceId` and `id` and persist updates to `/api/playlist`.
- Cleared Spotify cookies on account deletion and cleared `MixtapeViewer` preview audio on clone or unmount under Next.js 16.5 `cacheComponents`.

## [1.4.0] - 2026-12-09

### Added
- Shareable `/mix/[slug]` mixtapes with 1-click Clone to Deck.
- Timestamped DJ Cue Points (`C`) persisted in Postgres (`0009_track_cues.sql`) and rendered on the scrubber.
- Synced LRC lyrics with click-to-seek, Zen Theater Mode (`Z`), interactive Energy Arc SVG graph, and Listening Guardrails with DJ Flow Lock.
- Fuzzy `Ctrl+K` Command Palette, persistent listening history journal (`0008_listening_history.sql`), Markdown/CSV setlist export, and studio appearance presets.

## [1.3.0] - 2026-12-08

### Added
- Sleep Timer (countdown and end-of-track), Radio Autoplay prefetch, multiple named playlist crates (`0005_named_playlists.sql`), blocked artists (`0006_blocked_artist_signal.sql`), score breakdown explainability, and session insights.

## [1.2.0] - 2026-12-07

### Added
- Sonic smoke landing stage, Share Vibe links, keyboard shortcut overlay (`?`), DJ tone profiles, and zero-quota iTunes/Deezer catalog discovery with `search_cache` (`0003_search_cache.sql`).

## [1.0.0] - 2026-12-04

### Added
- Initial EiSync release with deterministic mood/energy/BPM queue engine, YouTube IFrame and optional Spotify Web Playback SDK adapters, Better Auth, Neon Postgres schema (`0001_initial_schema.sql`), and Gemini intent curation.
