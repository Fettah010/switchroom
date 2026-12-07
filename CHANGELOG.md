# Changelog

All notable changes to Switchroom are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [0.8.0] — 2026-12-07

### Added

- **Creator-controlled client downloads:** project owners can enable one project-level download permission from sharing settings.
- **Authorized Original and Edited downloads:** clients receive download controls only when the effective share capability allows downloads.
- **Short-lived private R2 attachment URLs:** download requests re-run full share authorization and issue an object-specific attachment URL with a one-minute target lifetime.
- **Safe attachment filenames:** downloaded filenames are sanitized before becoming `Content-Disposition` headers.

### Preserved

- Google Drive and Dropbox destination integrations remain deferred until provider feasibility and OAuth security gates pass.
- Password-protected sharing remains disabled.
- Existing R2 projects, playback URLs, multipart uploads, feedback, sharing and local workspaces remain unchanged.

### Security

- Downloads are denied by default and cannot be enabled by forged client UI state.
- Revocation, link/project expiry, deletion and password requirements continue to block new download authorization.
- Audio bytes are never buffered by the Worker and provider credentials/public provider URLs are not introduced.

### Verified

- 278 Vitest unit/component tests pass across 30 files.
- 54 Chromium E2E tests pass in the serialized release gate.
- 54 Firefox E2E tests pass.
- WebKit: 13 applicable tests pass and 41 audio-dependent tests skip on Windows with the documented WAV limitation.
- Production build, local preview smoke and live public deployment smoke pass.
- A temporary live R2 project verified that downloaded Original bytes exactly match the uploaded source bytes, then was deleted.

## [0.7.0] — 2026-11-20

### Added

- **Client feedback and preferred-version voting:** guests and collaborators can vote for their preferred version (`Original` vs `Edited`) with instant count updates and toggle support.
- **Project-scoped participant identity:** anonymous and authenticated participants are registered per-project with secure `HttpOnly` participant cookies (`switchroom_partic_<id>`), persisted display names, and distinct creator attribution.
- **Timestamped review comments:** comments can be pinned to exact timeline points; clicking any comment's timestamp seeks the player directly to that time without interrupting or restarting A/B playback.
- **Single-level threaded replies:** structured 1-level discussion threads allowing creator and client replies with unambiguous `Creator` role badges.
- **Creator moderation and author deletion:** authors and creators can delete comments; soft deletion preserves parent-child thread continuity without orphaning replies.
- **Project-level feedback toggle:** creators can toggle `feedback_enabled` on/off in the share settings, with strict server-side enforcement blocking voting and commenting writes when disabled.
- **Creator dashboard feedback and storage metrics:** cloud dashboard project cards now display preferred vote counts, total comments count, and an expandable comments drawer. An account/guest storage quota meter visualizes used vs limit storage with a progress bar.
- **Resumable direct-to-R2 multipart uploads:** files $\ge$ 50 MiB automatically use direct-to-R2 multipart uploads with 10 MiB chunks, bounded concurrency pool (default 3), chunk retries with exponential backoff, and accurate byte-level progress accounting.
- **In-flight storage reservation:** upload session initialization atomically reserves expected byte size against user/guest limits and the global Switchroom R2 budget (8 GB ceiling), releasing reservation idempotently upon completion, abort, or cancellation.
- **Verified object completion:** server-side R2 `HEAD` check verifies truthful object byte sizes and sets asset status to `ready` with audio bytes kept entirely off Worker memory.

### Preserved

- 100% offline local-first comparison without login or server dependencies.
- Zero audio byte proxying through Cloudflare Workers.
- Scope boundary strictly maintained: presetting/UI redesign (v0.7.5), external linked storage/downloads (v0.8), and automated retention cleanup crons (v0.9) remain deferred.

### Verified

- 275 Vitest unit and integration tests passing across 30 files (including feedback service, storage quota reservation, cloud dashboard modal, save to cloud modal, and review page tests).
- 53 Playwright E2E tests passing in Chromium (including `feedback.spec.ts` and `multipart.spec.ts`).
- Strict TypeScript (`tsc --noEmit`) and ESLint (`eslint .`) pass with zero errors and zero warnings.

## [0.6.0] — 2026-11-19

### Added

- **Client sharing and guest review pages:** creators can share eligible cloud projects (one ready Original and one ready Edited asset) through public, unlisted or private invite links. Clients open a review link and listen without an account.
- **Share dialog:** visibility (Public / Unlisted / Private), public indexing opt-in, optional link expiry capped by project retention, and create/copy/rotate/revoke controls for primary and invite links. Password protection is deferred and disabled.
- **Guest review page (`/review/<token>`):** focused listening room with project title and description, Original/Edited labels and the synchronized A/B player — no dashboard clutter, no account required.
- **Short-lived playback URLs:** every play request re-runs server-side authorization and issues a temporary R2 presigned GET URL (five-minute target). The bucket and object keys stay private.
- **Revocation and expiry:** revoked, expired, invalid and expired-project links show clear, privacy-safe unavailable screens. Revocation blocks new access immediately after the server-side state change.
- **Privacy routing and storage safety:** review routes run through the Worker before static asset serving and return `noindex` by default. The local R2 mock only works on loopback origins; production fails closed if signing credentials are missing.
- **Data-preserving migration:** sharing metadata is added without rebuilding the v0.5 `projects` table, preserving existing project assets and upload sessions.
- **Password protection deferred:** the password-gated path remains disabled because its hash cost and throttling have not passed the required deployed Worker runtime/security review.
- **Build health:** strict type-check, ESLint and Prettier now pass clean (pre-existing R2 mock type errors fixed).

### Preserved

- v0.6 is listening-only: feedback votes, comments and downloads are not part of this release (v0.7–v0.8). Creator preferences are preserved and honestly reflected as unavailable on the client page.
- 100% offline local-first comparison, private cloud projects, direct R2 uploads and optional creator accounts.

### Verified

- 255 Vitest tests passing across 28 files (including v0.6 sharing-service unit tests and review-page component tests).
- 48 Chromium E2E tests pass when run serially; review link playback, revocation, copy, and public-indexing preference flows are included.
- Prettier, ESLint and strict TypeScript type-check pass.
- Production build and deployed smoke check pass. Production R2 CORS, signed uploads, guest sharing, playback and revocation pass against the live Worker; the temporary smoke project and objects were removed.
- Deployed at <https://switchroom.ftallfettah.workers.dev>, Worker version `17f1fad7-003b-4f29-b356-f82fcc014bdc`.

## [0.5.1] — 2026-11-14

### Fixed

- **Active track waveform color:** the waveform row for the active recording now lights up in vibrant lime green (`--accent`), automatically switching between Track A (Original) and Track B (Edited) when toggled in the version switcher.
- **Text contrast on lime buttons:** fixed hover, focus, and mobile tap states on active version switcher tabs, project card **Open** buttons, and primary action buttons so text remains dark (`var(--accent-contrast)` / charcoal) instead of washing out to white on lime.
- **RFC 7233 audio streaming headers:** corrected `Content-Range` byte offset calculations and added explicit `Content-Length` headers on `206 Partial Content` responses, resolving `MEDIA_ERR_NETWORK` errors when streaming audio to mobile and cross-device clients.
- **Web Audio CORS compatibility:** added `crossOrigin = 'anonymous'` in `ABAudioEngine.loadRemoteUrl` to ensure remote audio streams comply with browser audio context security boundaries.
- **Removed duplicate settings triggers:** removed redundant settings gear buttons from `HomePage` and `WorkspaceEditor`, keeping the top bar settings button as the single source of truth.
- **Project card layout & button sizing:** vertically centered the date badge in comparison cards, normalized all project card actions (`Open`, `Export`, `Delete`) to a uniform 36 px height, and matched launchpad actions (`+ New comparison`, `Import manifest`, `Cloud projects`) to equal 42 px dimensions.
- **Smooth project details animation:** replaced abrupt layout pop with a fluid CSS grid drawer transition (`0fr` to `1fr`), smoothly animating expansion and collapse without shifting content suddenly.
- **Mobile responsiveness:** improved small-screen layouts with full-width stacked launchpad actions, balanced project card action grids, and fluid toolbars down to 360 px viewports.

## [0.5.0] — 2026-11-14

### Added

- **Private cloud projects:** creators can explicitly choose **Save to cloud** to store A/B comparisons in a private, encrypted Cloudflare R2 bucket without proxying audio bytes through the Worker.
- **Direct browser-to-R2 upload:** short-lived S3-compatible SigV4 presigned PUT URLs (`aws4fetch`) allowing browser-direct uploads with zero audio byte proxying.
- **Server-side completion verification:** authoritative Cloudflare R2 `HEAD` check verifying object existence, exact byte size, and media MIME family before marking assets ready.
- **High-entropy Guest Creator capability:** guest mode creates private cloud projects with a cryptographically secure 256-bit owner capability (`sw_owner_<hex>`), stored only as a SHA-256 hash in D1.
- **Secure one-time recovery link:** one-time URL fragment `#owner=<secret>&project=<id>` displayed upon guest project creation; on load, the secret is exchanged for an `HttpOnly`, `SameSite=Lax` project cookie and immediately scrubbed from browser history and the URL bar via `history.replaceState`.
- **Creator accounts via Better Auth:** optional sign-in with GitHub and Google integrated with Cloudflare D1 (gracefully hidden when OAuth env vars are not configured).
- **Private creator dashboard:** modal view listing cloud projects, asset statuses (`pending`, `uploading`, `ready`, `failed`), retention countdown, open in editor, and delete actions.
- **Streamed cloud playback:** owner-authorized temporary presigned GET URLs streamed directly into `ABAudioEngine` with HTTP Range support for instant comparison without re-downloading entire files.
- **Retention presets:** customizable retention of 1, 7, 14, 30, 60, or 90 days (default: 30 days) with remaining time countdown.
- **100 MB per-file quota enforcement:** centralized quota policy strictly enforced in client preflight, upload session initialization, and server-side verification.
- **Local dev mock storage:** `/api/dev-r2-mock/:key` supporting both PUT uploads and GET range requests for offline local development and test automation without requiring cloud credentials.

### Preserved

- **100% Offline local-first experience:** local A/B comparison continues to function completely offline with zero login, zero network, and zero cloud backend required.

### Verified

- 242 Vitest unit and integration tests passing across 26 test files.
- 45 Playwright E2E tests passing in Chromium and Firefox.
- Zero TypeScript, ESLint, or Prettier errors.

## [0.4.0] — 2026-11-14

### Added

- **Local workspaces:** persistent comparison metadata in IndexedDB (`switchroom-local`, version 1) across browser sessions.
- **Home view & launchpad:** start new comparisons, import portable manifests, and view recent saved comparisons with card actions (open, export manifest, delete).
- **Metadata editor:** inline comparison title editing, collapsible drawer for client review descriptions and engineering notes, and chip-based categorization labels.
- **Truthful relink workflow:** privacy-preserving session resumption without storing audio blobs. On reopening or page reload, metadata and settings are remembered, accompanied by a clear notice displaying expected file descriptors.
- **Portable JSON manifest (`.switchroom.json`) import and export:** single-file export and import for sharing session configurations and notes across machines without passing audio files or using cloud accounts.
- **4 Presentation layouts:** `standard` (balanced player and waveforms), `player-focused` (dominant transport and switch controls), `waveform-focused` (deep multi-lane waveform timeline), and `compact-review` (dense review layout).
- **Local client preview mode:** distraction-free read-only presentation view featuring a clear "Local presentation preview — audio stays on this device" banner and a single-click exit button.
- **Settings modal:** manage theme mode, interface motion preferences, default crossfade duration, default presentation layout, and clear local data with explicit confirmation.
- **Safe data isolation:** in-memory fallback adapter (`InMemoryWorkspaceRepository`) when IndexedDB is blocked or unavailable in private browsing containers.

### Improved

- App structure evolved to support multi-view SPA navigation (`home`, `editor`, `preview`) with instant client transitions.
- Responsive toolbar and metadata editor adapt seamlessly down to 360 px viewport width without horizontal overflow.
- File slots communicate saved descriptors and alert users when re-selected files do not match original recording names.
- Accessible dialog implementation for settings with Escape-key dismiss, backdrop click, and focus trapping.

### Fixed

- Resolved layout shifting and overflow on mobile devices by adding responsive icon-only controls and wrapped metadata actions.
- Dialog and modal backdrop stacking context properly isolated with relative positioning.
- Safe transactional IndexedDB lifecycle handling with version change and blocking listeners.

### Verified

- 223 Vitest unit/component tests passing across 21 test files.
- 40 Chromium Playwright specs passing; 40 Firefox Playwright specs passing.
- WebKit 27.2 on Windows: 5 specs pass, 35 audio-dependent specs skip with an explicit message.
- Full formatting, lint, strict type-check, production build, preview smoke check, and live production deployment smoke check pass.
- Verified zero network requests or audio data leakage during playback and session management.

### Known limitations

- Audio files must be reselected upon reload by design for local privacy. Switchroom never persists audio bytes in browser databases.
- The crossfade setting can be customized per workspace or set as default in settings, but loudness normalization remains outside scope.

## [0.3.0] — 2026-11-09

### Added

- Original and Edited waveform previews drawn on one shared time axis, with visible A/B labels and a shared playhead.
- Click/tap either waveform row to seek both decks through the existing canonical engine operation; the timeline slider seeks to the same canonical position.
- Downsampled, bounded peak generation (max 2400 buckets) in a Dedicated Worker where available; WAV parsed directly in the worker, other codecs decoded on the main thread then reduced.
- Bounded resource policy (256 MB direct-read WAV / 32 MB compressed-input / ~240 MB decoded-PCM ceilings on desktop, lower on ≤ 4 GB devices) with a designed fallback state for large or unsupported analysis files.
- Waveform lifecycle states: waiting, preparing, ready, fallback and unavailable; playback remains available throughout.
- Full-page entrance/reveal motion: header, workspace heading, both file slots (staggered), player and waveform, and footnote/footer; dropzone hover/focus/press/drag feedback.
- A shared custom range-control system for the timeline, master volume and crossfade sliders, replacing browser-default range styling.
- Stable Play/Pause button geometry and an intentional player grid so Play / Starting… / Pause and status-label changes do not move adjacent controls.

### Improved

- Player surface converted from unconstrained flex-wrap to an intentional responsive grid (transport left, version selector right, timeline full-width, bottom controls in stable columns).
- Volume, crossfade and timeline sliders share one visual language with visible progress, focus rings and theme-appropriate rail/thumb/fill.
- Crossfade slider gained min/default/max scale markers (80 / 180 / 600 ms) and an `aria-valuetext` in milliseconds.
- Dropzones reveal with a short stagger and show hover, focus, press and drag-over states.
- Waveform peaks reveal smoothly once real data is ready; the playhead advances during playback without redrawing every peak.

### Fixed

- Waveform analysis no longer stalls in "Preparing waveform…": the worker's reply `MessagePort` is now explicitly started, so results are delivered.
- Full-length WAVs no longer fall back to a blank timeline: direct-read WAV now uses its own 256 MB source ceiling and is not charged the decoded-Float32 estimate, so ordinary 60–100 MB songs render real waves.
- A skipped waveform now shows a visible centreline and no misleading progress tint, so a fallback lane reads as intentionally flat rather than broken.
- Play button and surrounding controls no longer jitter or shift when the transport label changes between Play / Starting… / Pause / switching.
- Status text no longer pushes sliders around; the status area has a reserved height.
- Timeline, volume and crossfade fills now terminate exactly at the thumb centre at 0 %, 50 % and 100 %, verified by DOM measurement in Chromium and Firefox.
- Entrance reveals now trigger when their section enters the viewport instead of staying hidden.

### Verified

- 185 Vitest unit/component tests pass across 14 files, including WAV parser, worker client, resource budget, service lifecycle, shared-fraction and waveform-UI coverage.
- 34 Chromium Playwright specs pass; 34 Firefox Playwright specs pass.
- WebKit 27.2 on Windows: 5 specs pass, 29 audio-dependent specs skip with an explicit message.
- Formatting, lint, strict type-check, production build, Workers-runtime preview and preview smoke check pass.
- The development diagnostic hook remains absent from the production build; no audio, peaks or metadata leave the browser.
- Public deployment at <https://switchroom.ftallfettah.workers.dev> (version `e31cbcbf-6c57-4243-bab8-9141548b2b76`), smoke-tested against that URL on 2026-11-09, including both waveform lanes painting real ink and the footer reporting `v0.3.0`.

### Known limitations

- Waveform analysis supports common PCM WAV directly in the worker; other formats depend on the browser's decoder and may fall back to a plain timeline while playback still works.
- No human listening pass has been performed on the v0.3.0 build; the recorded listening session is from v0.1.0. MP3, FLAC, AAC and M4A decode/listening behaviour remains manually unverified; automated fixtures are PCM WAV.
- Branded Chrome, branded Safari, Chrome Android and Safari iOS remain manually unverified.
- The crossfade setting is session-only and is not persisted.
- No accounts, cloud storage, sharing, comments, persistent library or server processing; these remain deliberate exclusions.

## [0.2.0] — 2026-11-09

### Added

- Adjustable crossfade duration from 80 to 600 ms, with 180 ms as the default and a visible `n ms` readout.
- Truthful `starting`, `switching` and `interrupted` player states, an audible-version label, and a switching indicator on the target version.
- Operation generation tokens and cancellation so Pause, Replace, Remove and Dispose supersede stale asynchronous play/switch work.
- Bounded, cancellable metadata loading with a 15 s default timeout.
- Recovery path for AudioContext suspension/interruption: the interface stops claiming playback, says the browser interrupted audio, and resumes only on an explicit Play.
- Regression coverage for paused seeking, end-of-media pause events, rapid A/B reversals, seeks during alignment, fade interruption, generic MIME acceptance, repeated replace/remove cycles and crossfade duration changes.

### Improved

- Generic and blank MIME types are tolerated when the file extension is supported; `canPlayType` remains a warning hint rather than a decode guarantee.
- Paused seeking and post-seek `canplay` events no longer reset the playhead.
- End-of-media pause events are treated as a normal finish rather than a false interruption.
- A failed or removed active deck moves the selected/audible version to the surviving deck.
- Crossfade duration changes apply to the next switch while a fade in progress completes unchanged.
- Responsive transition-control layout and accessible error/status association remain usable at 360 px.

### Fixed

- Paused seeks no longer appear in the UI while the media elements stayed at zero.
- Firefox no longer reports a device interruption when playback reaches the common end.
- Late-resolving `play()` promises cannot leave media running after the user paused or replaced a file.
- Stale load and duration events cannot affect a replacement file.

### Verified

- 116 Vitest unit/component tests pass.
- 24 Chromium Playwright specs pass.
- 24 Firefox Playwright specs pass.
- WebKit 27.2 on Windows: 4 specs pass and 20 audio-dependent specs skip with an explicit message.
- Formatting, lint, strict type-check, production build, Workers-runtime preview and preview smoke check pass.
- The development diagnostic hook remains absent from the production build.
- Public deployment at <https://switchroom.ftallfettah.workers.dev>, smoke-tested on 2026-11-09.

### Known limitations

- No human listening pass has been performed on the v0.2.0 build or the new crossfade range; the recorded listening session is from v0.1.0.
- MP3, FLAC, AAC and M4A decode/listening behaviour remains manually unverified; automated fixtures are PCM WAV.
- Branded Chrome, branded Safari, Chrome Android and Safari iOS remain manually unverified.
- The crossfade setting is session-only and is not persisted.
- No waveforms, persistent library, sharing, accounts or server processing; these remain deliberate exclusions.

## [0.1.0] — 2026-11-08

### Added

- Local-first A/B comparison player with independent Original and Edited file slots.
- WAV, MP3, FLAC, AAC and M4A extension support for local playback, with browser-codec caveats surfaced in the interface.
- One shared transport and timeline across both decks, using the shorter common duration.
- Real 180 ms linear-amplitude Web Audio crossfade with ramp rebasing for interrupted switches.
- Deck synchronization before a switch, drift correction, end-of-playback handling and replay from the start.
- Master volume and mute, independent of the selected version.
- File name, size, format and duration metadata, plus loading, ready, error, incomplete and mismatch states.
- Replace, remove and drag-and-drop file handling with object URL cleanup and stale-load protection.
- System, Dark and Light themes with pre-paint application and theme-only persistence.
- Responsive 360–1440 px layouts, keyboard-operable controls, visible focus, a skip link, polite live status and reduced-motion support.
- A visible local-only privacy statement and a production build with no upload, storage, analytics or third-party audio SDK.
- Vitest unit/component suite, Playwright browser flows with generated fixtures, strict TypeScript, ESLint, Prettier and GitHub Actions CI.
- Documentation for the audio engine, decisions, local development, deployment, browser support and security.

### Deployment and verification

- Public deployment: <https://switchroom.ftallfettah.workers.dev>, smoke-tested on 2026-11-08.
- Manual listening pass completed in Microsoft Edge on Windows 11 with WAV files; no clicks, pops, gaps, loudness jumps or dropouts were reported.

### Known limitations

- MP3, FLAC, AAC and M4A decode and listening behaviour still need manual verification. Automated listening coverage uses PCM WAV.
- Branded Chrome, branded Safari, Chrome Android and Safari iOS remain untested.
- Playwright WebKit on Windows cannot decode local audio in the test environment, so its audio flows are skipped.
- No waveforms, persistent library, sharing, accounts or server processing; these are deliberate v0.1 exclusions.

[0.6.0]: https://github.com/Fettah010/switchroom/releases/tag/v0.6.0
[0.5.1]: https://github.com/Fettah010/switchroom/releases/tag/v0.5.1
[0.3.0]: https://github.com/Fettah010/switchroom/releases/tag/v0.3.0
[0.2.0]: https://github.com/Fettah010/switchroom/releases/tag/v0.2.0
[0.1.0]: https://github.com/Fettah010/switchroom/releases/tag/v0.1.0
