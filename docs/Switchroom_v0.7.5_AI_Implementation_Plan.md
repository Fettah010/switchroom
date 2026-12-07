# Switchroom v0.7.5 — AI Agent Implementation Plan

> **Implementation status:** v0.7.5 was deployed and verified on December 7, 2026. See the implementation record below for exact checks and browser limitations.

> **Release:** `v0.7.5`<br>
> **Purpose:** Scoped implementation brief for an AI coding agent<br>
> **Parent specification:** `Switchroom_Open_Source_Audio_Review_Plan.md`<br>
> **Previous release:** `v0.7.0` — implemented and deployed<br>
> **Scope:** Workspace presentation, truthful source/persistence states, responsive layout refinement, and visual consistency<br>
> **Research baseline checked:** 20 November 2026<br>
> **Rule:** Improve the existing product. Do not redesign or rebuild it wholesale.

---

## 1. Release outcome

Make the v0.7.0 application feel like one coherent, polished audio workspace across local comparisons, cloud playback sessions, creator project management and client review—without changing the audio-review product or expanding into later roadmap features.

The release must deliver five outcomes:

1. **Truthful state and privacy UI.** Remove inaccurate global `Local-only` and workspace-level `never uploaded` claims. Distinguish local workspace metadata, local audio files, a saved cloud copy, and audio streamed from a cloud project.
2. **A more deliberate comparison workspace.** Use desktop width effectively, preserve a compact and readable player, organize secondary controls, and make the four existing layout presets meaningfully distinct.
3. **Reliable waveform presentation when reopening cloud projects.** Generate or display a waveform only when it can be done within the existing analysis budget and authorization model. Preserve a useful timeline fallback; never buffer arbitrarily large audio into memory.
4. **Clear project and operation states.** Improve local workspace cards and cloud project cards, and make loading, saving, opening, upload, waveform and export feedback honest and recoverable.
5. **A cohesive responsive finish.** Refine spacing, hierarchy, icons, surfaces and restrained motion; verify accessibility and update the repository screenshots.

This is a presentation/workspace release. The v0.7.0 feedback, voting, comment, sharing and multipart-upload behaviour must remain intact.

## 2. Authority, repository baseline and current findings

Use these sources in this order:

1. **Current repository implementation** is authoritative for file paths, component patterns, APIs, state management, dependencies and tests.
2. `Switchroom_Open_Source_Audio_Review_Plan.md` is authoritative for product requirements and release boundaries.
3. `Switchroom_v0.7.0_AI_Implementation_Plan.md` and the v0.7.0 changelog are authoritative for the preceding release's implementation decisions and preserved behaviour.
4. This document adds implementation detail for v0.7.5 only.

The public repository is `https://github.com/Fettah010/switchroom`; the production site is `https://switchroom.ftallfettah.workers.dev/`.

At the research baseline, the repository reports package version `0.7.0`, the README links to release `v0.7.0`, the changelog records v0.7.0 as released on 20 November 2026, and the live site is deployed. Re-check the actual branch, HEAD, tag and working tree when implementation begins. Do not assume the repository is unchanged since this inspection.

### Relevant current implementation

- `src/components/layout/TopBar.tsx` renders a global **Local-only** badge.
- `src/features/comparison/ComparisonWorkspace.tsx` renders a hard-coded local-only privacy line and a footnote saying audio is never uploaded.
- `src/features/workspace/WorkspaceSaveStatus.tsx` reports `Saved locally`; this status comes from the local workspace repository, not the cloud project service.
- `src/app/providers/WorkspaceProvider.tsx` stores workspace metadata through the local repository. The app uses IndexedDB where supported and an in-memory repository fallback where it is not.
- `src/features/cloud/CloudProjectContext.tsx` opens a cloud project by obtaining authorized playback URLs, creating a local workspace record, copying selected metadata into it, and calling `engine.loadRemoteUrl()` for both tracks. The current `WorkspaceRecord` does not contain a cloud-project association, and local metadata edits are not synchronized back to the cloud project.
- `src/features/cloud/SaveToCloudModal.tsx` creates a new cloud project and uploads copies of the currently loaded local files. On success it refreshes the cloud project list; it does not turn the active local workspace into a continuously synchronized cloud workspace.
- `src/features/home/RecentWorkspaces.tsx` and `WorkspaceCard.tsx` present local workspace metadata. Cloud projects are listed separately by `CloudDashboardModal.tsx`.
- `src/features/presentation/PresentationLayoutSelector.tsx` already has four persisted layout IDs: `standard`, `player-focused`, `waveform-focused`, and `compact-review`. Preserve these IDs and existing workspace manifest compatibility.
- `src/components/audio-file-slot/AudioFileSlot.tsx` currently loads local `File` objects into `WaveformService`.
- `src/components/waveform/ComparisonWaveform.tsx` renders the existing service output and canonical player timeline. It does not itself create waveform data from a remote cloud URL.
- `src/waveform/waveformBudget.ts` defines the existing resource budget. Do not bypass or silently weaken it.
- `docs/local-workspaces.md` documents that audio bytes, decoded PCM and waveform arrays are not persisted in IndexedDB. `docs/waveform.md` documents the local-only waveform pipeline and fallback behaviour.
- `scripts/capture-screenshots.mjs` already captures the README images at desktop 1440×900 and phone 360×800 using generated test fixtures.

### Live UI inspection findings

The deployed UI was inspected without uploading files, creating cloud projects, changing settings or submitting feedback. It currently shows the `Local-only` header badge, local-only workspace/privacy text, `Saved locally` metadata status, cloud-project entry point and four layout presets. The current home/workspace structure is already functional; v0.7.5 should refine it rather than replace its information architecture.

These findings identify likely v0.7.5 issues, not permission to assume every one remains present. Verify each against the current source and live preview before editing.

## 3. Non-negotiable agent rules

- Start by inspecting the repository at the current HEAD. Read the v0.7.0 plan, changelog, relevant component code, tests and current screenshots.
- Run and record the current baseline before changing files. Do not report a test as passing unless it was actually run.
- Preserve the local-first workflow: choosing files and comparing them locally must never upload audio automatically.
- Keep local workspace metadata, local audio, uploaded cloud copies and remote cloud playback as distinct concepts. Never imply that local metadata is cloud-synchronized.
- Never claim an audio file was never uploaded when the user has explicitly saved a cloud copy of it. Never call a cloud stream local-only.
- Do not infer source type from a filename, extension, `ready` state or a project title. Use authoritative source/provenance state.
- Do not store audio bytes, decoded PCM, signed URLs, share tokens or owner capability secrets in IndexedDB, localStorage, workspace manifests or screenshots.
- Do not persist or display a signed playback URL as a project identifier. Continue to obtain playback URLs through the existing authorization flow.
- Do not change audio transport, synchronization, crossfade math or feedback permissions to achieve a visual result.
- Do not create fake progress, fabricated waveform peaks, decorative data that resembles audio, or non-functional controls.
- Do not introduce a new package, paid service, analytics system, database or storage provider without explicit approval.
- Prefer CSS and existing `motion/react` / `lucide-react` dependencies. Do not add WebGL, a new animation framework or heavy background effects.
- Keep existing layout IDs, workspace manifest version, API contracts and v0.7.0 database schema compatible.
- Do not add a D1 migration or new Worker API for this UI release unless the agent demonstrates that a requirement cannot be met safely with the existing contracts. Stop and report the dependency before expanding scope.
- Do not implement v0.8 downloads/linked storage, v0.9 expiry Cron/retention hardening, or password-protected links.
- Do not merge, force-push, alter production resources, or deploy to the live Worker without explicit owner approval. Prepare a release-ready branch and deployment notes first.

## 4. Scope boundary

### Included in v0.7.5

- Accurate global positioning and contextual privacy/source messaging.
- Correct distinction between local workspace metadata persistence and cloud audio storage/streaming.
- A clear session-level indicator when the editor is currently playing a remote cloud project, if that provenance is not already available from the player/context.
- Truthful indication of IndexedDB persistence versus in-memory/session-only fallback.
- Bounded cloud-project waveform generation/loading where supported by current authorization and resource limits; a readable timeline fallback otherwise.
- Responsive comparison workspace layout and refinement of the four existing presets.
- Consistent alignment and responsive behaviour for local workspace cards and cloud project cards.
- Clear, accessible save/open/upload/waveform/export loading, completion, error and retry/cancel states for operations that already exist.
- Restrained design-system refinement, icon consistency, accessible controls, reduced-motion behaviour and state audit.
- Updated desktop and phone screenshots, README presentation and v0.7.5 changelog/version metadata.

### Explicitly excluded

- New product features such as multi-track editing, audio processing, real-time collaboration, notifications, comments/reactions beyond v0.7.0, or new sharing modes.
- Google Drive, Dropbox or other external storage integrations.
- Direct audio download workflow or changes to download permissions (v0.8).
- Scheduled project expiry/deletion jobs, Turnstile rollout or the full v0.9 security-hardening programme.
- Password-protected sharing; it remains disabled until separately approved and reviewed.
- A new database schema, storage provider, authentication provider or backend API solely to support presentation changes.
- Rewriting the audio engine, the waveform subsystem, the cloud upload pipeline or the feedback implementation.
- Combining local workspaces and cloud projects into one new project system. They may remain separate entry points, but their labels and presentation must make the distinction obvious.
- A broad landing-page rebrand, new marketing pages, new theme system or new layout presets.

If implementation appears to require excluded work, stop and document the smallest safe alternative. Do not quietly expand the release.

## 5. Entry gate: inspect and establish the v0.7.0 baseline

Before implementation, report:

1. Current branch, commit, latest tag, package version and whether the working tree is clean.
2. Current live deployment/version information available from the repository and deployment workflow. Do not deploy just to discover it.
3. Existing `WorkspaceProvider`, `CloudProjectProvider`, player snapshot, local repository and cloud project state flows.
4. Which UI states are authoritative for local `File` playback, remote cloud playback, metadata persistence, cloud upload completion, unavailable media and relinking.
5. The current responsive CSS for `.workspace`, `.slots`, `.player-and-waveform`, all `.workspace--*` variants, `.workspace-card`, `.cloud-project-card`, metadata controls and modal layouts.
6. Existing local and cloud dashboard empty/loading/error states, including comment drawer and cloud-open failures.
7. Existing waveform resource-budget behaviour, cancellation, per-slot service lifecycle, CORS/Range behaviour and authorized playback URL lifetime.
8. Current unit, component, E2E, screenshot and smoke-test commands.

Run the existing checks before editing, using the repository's lockfile and documented Node version:

```bash
npm ci
npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

Run `npm run test:e2e:all` where the environment supports all configured browsers. Record environmental skips separately; do not remove or weaken a test simply to get a green run. If generated audio fixtures are absent, inspect `scripts/generate-fixtures.mjs` and use the documented fixture command rather than introducing client audio.

**Entry condition:** v0.7.0 local comparison, client review, feedback, cloud project opening and existing upload behaviour have a reproducible baseline. A pre-existing failure should be fixed only when it blocks a v0.7.5 acceptance criterion; otherwise record it separately.

## 6. Truthful persistence, source and privacy model

This is the most important correctness requirement in v0.7.5. Do not solve it by replacing every label with a single generic `Cloud` or `Local` badge.

### 6.1 Keep these concepts separate

| Concept             | What it means                                                                                         | What the UI may claim                                                           |
| ------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Workspace metadata  | Title, notes, labels, crossfade preference, layout and media descriptors saved by `WorkspaceProvider` | Saved in this browser/device, or session-only when using the in-memory fallback |
| Local audio source  | A user-selected `File` loaded into the browser player                                                 | Loaded from this device/browser; not uploaded automatically                     |
| Cloud copy          | A completed explicit Save to cloud operation                                                          | A private cloud copy was created; this does not imply continuous sync           |
| Cloud audio source  | Audio currently loaded using authorized remote playback URLs for a cloud project                      | Streaming from a private cloud project                                          |
| Relink required     | A local workspace descriptor exists but the original `File` is not loaded after reopening             | Select the files again; metadata was saved, audio bytes were not                |
| Unsaved/error state | Metadata changes are pending or the local repository write failed                                     | Unsaved changes / could not save; do not show a success label                   |

### 6.2 Required copy behaviour

- Replace the product-wide **Local-only** label with a truthful **Local-first** message. Suggested meaning: “Audio stays in your browser unless you choose Save to cloud.” Keep it concise and consistent with the product's actual behaviour.
- Remove absolute statements such as “never uploaded” from UI that can coexist with cloud projects or a completed cloud save.
- For local playback, say that files are loaded in the browser and uploads require an explicit Save to cloud action.
- For an opened cloud project, identify the audio source as a private cloud stream. Do not call the current playback local-only.
- Explain that the editor workspace metadata is stored locally and is not synchronized back to the cloud project's metadata unless a real sync capability exists. Do not imply that editing the local title, notes, layout or crossfade changes the server project.
- The cloud-save success screen may say the copy was saved privately. Do not infer that the active editor has become a live cloud-synced project.
- A local workspace reopened after refresh should continue to show the truthful relink state. A saved media descriptor is not a saved audio file.

### 6.3 Persistence status must reflect the repository mode

`WorkspaceSaveStatus` currently reflects the local repository write result. Keep that responsibility explicit. Improve the wording and state detail so users can distinguish:

- persistent IndexedDB save completed;
- workspace metadata is only in memory for the current session;
- changes are currently saving;
- changes are unsaved;
- the repository write failed and retry is available.

Do not show “Saved on this device” when the active repository is only in memory. Prefer a narrow repository capability/state indicator over guessing from browser APIs in UI components. Do not add a new storage service.

### 6.4 Minimal provenance implementation

Inspect whether the current player/context already exposes source provenance. If not, add the smallest runtime/session-level state needed to distinguish local file playback from cloud playback in the editor. It must:

- be set when the existing local-file or cloud-load path succeeds;
- be cleared or changed on new workspace, media replacement/removal, project switch, failed load and relevant navigation;
- avoid storing presigned URLs or access tokens;
- not imply cloud metadata synchronization;
- not require a new D1 migration or alter the `WorkspaceRecord` manifest schema unless a separate approved decision requires it.

A completed Save to cloud creates a separate cloud artifact. Keep that fact in the existing success/dashboard flow; do not mark the local workspace as continuously synced.

## 7. Cloud waveform behaviour

The current waveform pipeline is built around local `File` objects. Cloud projects are loaded into `ABAudioEngine` through remote playback URLs, so opening a cloud project does not automatically provide a `File` to the existing `WaveformService`.

Implement the v0.7.5 requirement without turning waveform generation into an unbounded download:

1. Reuse the cloud project's authorized asset metadata (`size_bytes`, MIME type, duration when available) and the existing playback authorization path. Never access R2 through a public bucket URL.
2. Reuse `src/waveform/waveformBudget.ts` as the source of truth for analysis limits. Preserve desktop and low-memory policies; do not create a separate, looser budget for cloud assets.
3. Support remote waveform generation/loading only when a bounded strategy can be implemented safely with the current browser, signed URL, CORS/Range and codec constraints. Do not fetch an arbitrarily large cloud audio object into a single `ArrayBuffer` or decode it without applying the existing budget first.
4. If only one track can be analyzed safely, show that track's real waveform and a truthful fallback for the other. Never fabricate peaks to make the layout look complete.
5. If a remote format, duration, size, expired URL or browser capability prevents analysis, keep playback and seeking usable and show the existing intentional timeline/fallback state with a clear explanation.
6. Keep analysis cancellable. Replacing a project, switching source, navigating away or disposing the workspace must prevent stale results from appearing.
7. Refresh an expired playback authorization only through the existing authorized API flow. Do not persist signed URLs, put them in workspace metadata or write them to logs.
8. Do not persist source audio, decoded PCM or waveform peak arrays in IndexedDB/localStorage. Do not introduce server-side audio decoding, transcoding, R2 waveform objects or a D1 schema change in this release.

If a safe remote waveform path cannot be achieved without a new backend contract or significant audio-pipeline redesign, do not invent one. Implement the correct fallback, document the limitation and report the smallest follow-up decision needed. The release still must demonstrate waveform loading for supported/eligible cloud assets where the existing contracts make it safe.

## 8. Workspace composition and layout presets

Refine the existing `ComparisonWorkspace` and related CSS. Do not replace the player, slot components or waveform renderer.

### 8.1 Desktop workspace

- Use available desktop width intentionally. Establish a clear content grid with aligned edges for title/metadata, Original and Edited slots, player and waveform.
- Keep the player transport and A/B switching visually primary. Volume and crossfade are secondary controls; a compact control rail may be explored only if it improves alignment and leaves sufficient width for the timeline.
- Avoid stretched controls, oversized empty panels and arbitrary max-widths that leave large unused desktop regions.
- Define predictable placement for workspace actions, metadata details and contextual actions. Avoid overlapping sticky/floating elements.
- Do not introduce nested or parallel scroll containers unless a demonstrated content constraint requires one. The page should retain normal document scrolling.

### 8.2 Four existing layout presets

Keep the current IDs, saved values and selector semantics. Make their actual compositions meaningfully different and testable:

| Existing preset    | Intent                     | Expected emphasis                                                                                        |
| ------------------ | -------------------------- | -------------------------------------------------------------------------------------------------------- |
| `standard`         | Balanced comparison        | File identity, player and both waveform lanes have clear, balanced hierarchy                             |
| `player-focused`   | Listening-first review     | Player, transport and A/B switch dominate; file metadata stays available without competing for attention |
| `waveform-focused` | Detailed visual comparison | Two aligned waveform lanes and shared time axis receive more width/height; seeking stays immediate       |
| `compact-review`   | Dense but usable review    | Reduce vertical footprint and stack/collapse secondary information without hiding essential controls     |

The selector must describe the actual result. Do not make presets differ only by a background colour, class attribute or small spacing change. Do not invent additional presets or change their persisted identifiers.

### 8.3 Mobile and tablet

- Use a single-column flow at narrow widths; no horizontal scrolling to reach player controls.
- Keep play/pause, version selection, seek, volume and crossfade accessible with touch and keyboard.
- Reflow metadata actions and project-card actions without overlap or tiny hit targets.
- Avoid sticky panels consuming most of the phone viewport. Do not make the user manage multiple nested scroll regions.
- Test at least 360, 390, 768, 1024 and 1440 CSS-pixel widths. Include a landscape check where it affects the player.

## 9. Project cards, dashboard and operation states

### 9.1 Keep local and cloud collections distinct

- `RecentWorkspaces` / `WorkspaceCard` represent local workspace metadata. Label them as local/on-this-device workspaces where useful; do not call them cloud projects.
- `CloudDashboardModal` represents cloud projects and their server-reported asset, expiry, sharing, vote, comment and storage state. Keep its private-cloud identity explicit.
- Do not merge the two lists or create a new global project abstraction in v0.7.5.

### 9.2 Card hierarchy and alignment

- Align title, date/expiry, labels, audio filenames, status and action areas to a predictable grid.
- Give project names and useful metadata clear hierarchy without making every card a large dashboard panel.
- Use familiar icons consistently. Keep visible text for ambiguous actions; icon-only controls require accessible names and tooltips.
- Preserve Open, Export, Delete, Share, Refresh, Claim and other existing actions. Do not change their permissions or semantics.
- Keep destructive actions deliberate. Retain or improve confirmation/undo behaviour; never turn Delete into a one-click destructive icon.
- At mobile widths, stack or reflow actions without clipping. No card should require horizontal scrolling.

### 9.3 Honest operation feedback

Audit operations that already exist:

- local workspace metadata save;
- cloud project loading/opening;
- cloud save and each file's upload/verification progress;
- waveform generation/loading/fallback;
- manifest import/export;
- cloud project list and comments drawer loading.

Rules:

- Show determinate progress only when the operation reports measurable progress.
- Use an honest indeterminate state when duration/progress cannot be measured.
- Distinguish loading, saving, uploading, verifying, ready, empty, failed and cancelled states.
- Provide retry or cancel only when the operation actually supports it.
- Do not leave a disabled control without an explanation.
- Keep async errors visible and recoverable. Do not turn a failed comments request into a misleading empty-comments state.
- Do not add a direct audio download progress feature; downloads are outside this release.

## 10. Visual system and motion

Preserve the existing premium-minimal / experimental direction: editorial typography, deliberate negative space, dark ink and warm light surfaces, restrained accent colour, thin rules, and subtle audio-inspired atmosphere.

- Use existing tokens in `src/styles/tokens.css`, theme variables and component styles as the baseline. Extend tokens only when a repeated real need exists.
- Improve hierarchy through alignment, spacing, typography and contrast before adding decorative effects.
- Keep gradients, grain, signal lines and depth subtle. Do not add generic glass panels, excessive blur, glowing borders, giant gradients or a new visual language.
- Keep waveforms functional and visually dominant over decoration.
- Standardize icon sizing, stroke weight, button heights, focus rings, disabled/loading states and accessible labels.
- Use the existing `motion/react` dependency for purposeful transitions only. Do not animate layout in ways that shift the playhead, interrupt seeking or delay controls.
- Respect `prefers-reduced-motion`. Decorative motion should be removed or simplified; audio crossfade remains functional.
- Pause or reduce decorative movement when the document is hidden. Do not introduce continuous heavy canvas/particle rendering.
- Verify contrast in both themes. Do not communicate storage/source/active-version state through colour alone.

## 11. Suggested implementation sequence

Implement in small, testable vertical slices. The agent may adjust file placement to the existing architecture, but should not broaden the feature set.

### Slice 0 — Baseline and design audit

- Run the entry-gate checks and record results.
- Inspect current screenshots and actual CSS layout rules for each preset.
- Identify every local-only/never-uploaded string and every `Saved locally` state.
- Trace source provenance for local files, cloud playback and cloud-save completion.
- Write a short change map before implementation.

### Slice 1 — Persistence and privacy truth

- Update global positioning to Local-first.
- Separate workspace metadata save status from audio source/cloud-copy status.
- Correct local, cloud-stream, cloud-copy and relink messaging.
- Correctly display persistent IndexedDB versus in-memory fallback.
- Add component tests for each state before broad CSS work.

### Slice 2 — Cloud waveform path and fallback

- Connect cloud-project source metadata to the existing waveform abstraction using the smallest safe change.
- Apply existing analysis budgets before reading/decoding data.
- Add cancellation, expired-URL and unsupported-format fallbacks.
- Test local and remote paths independently; playback must not depend on waveform readiness.

### Slice 3 — Workspace grid and layout presets

- Refine desktop grid and responsive single-column behaviour.
- Make all four existing presets visibly and functionally distinct.
- Preserve one canonical player timeline and existing audio controls.
- Add viewport/overflow and preset behaviour tests.

### Slice 4 — Cards, dashboard and operation feedback

- Align local workspace and cloud project card metadata/actions.
- Refine dashboard loading, empty, error and feedback-drawer states.
- Add honest progress and recovery affordances only to existing operations.

### Slice 5 — Visual/accessibility pass

- Apply restrained surface, typography, icon and spacing refinements.
- Test keyboard navigation, focus visibility, screen-reader names, contrast, touch targets and reduced motion.
- Remove visual regressions and unnecessary animation.

### Slice 6 — Screenshots, docs and release metadata

- Run the existing screenshot capture script against a local production preview using generated fixtures.
- Refresh `docs/screenshots/desktop-light.png`, `desktop-dark.png`, `mobile-360.png`, `mobile-workspace.png`, `mobile-files.png` and `mobile-player.png` as appropriate.
- Update README screenshot presentation only as needed; keep it accurate and concise.
- Add a `v0.7.5` changelog entry and update `package.json` version to `0.7.5` only when implementation is complete.
- Update `docs/local-workspaces.md`, `docs/waveform.md` or other documentation only where behaviour actually changed.

---

## 12. Required tests

Add tests next to the changed components/services. Reuse existing Vitest, Testing Library and Playwright conventions. Do not build a parallel test framework.

### 12.1 Persistence and source-state tests

- A new local workspace reports the correct metadata persistence mode.
- An IndexedDB-backed save reports persistent success only after the write succeeds.
- In-memory fallback is described as session-only and never as durable device storage.
- Unsaved, saving, success and repository-error states are distinct; retry works.
- Loading local `File` objects shows local-source messaging and does not trigger an upload.
- Opening a cloud project shows cloud-stream messaging, not local-only copy.
- A successful Save to cloud is represented as a separate cloud copy; the active local player is not labelled synchronized.
- Reopening a local workspace with descriptors but no loaded media shows relink-required state.
- Switching projects, replacing/removing files, failed remote loads and navigation do not leave stale source badges.
- No presigned URL, owner secret, participant token, audio blob or waveform peak array is written to workspace metadata/manifests.

### 12.2 Waveform tests

- Local waveform behaviour remains unchanged.
- Eligible cloud assets can produce real bounded waveform peaks using the approved authorized path.
- Assets above the existing source/decoded/duration budget fall back without unbounded reads or decode attempts.
- Unsupported cloud formats, missing duration, CORS/Range failures and expired URLs produce explicit fallback/error states while playback/seek remain usable.
- Replacing a remote project or unmounting the workspace cancels analysis and ignores stale results.
- One waveform lane may be ready while the other falls back; no synthetic peaks appear.
- Existing waveform worker cancellation, memory budget, common-duration and playhead tests continue to pass.

### 12.3 Workspace and preset tests

- Each existing layout ID remains valid and survives save/reopen/manifest import/export.
- Each preset produces a visibly different composition, not merely a changed `data-layout` attribute.
- The Standard preset remains balanced; Player prioritizes transport; Waveform prioritizes aligned lanes; Compact reduces density without removing essential controls.
- A/B switching, play/pause, seek, volume and crossfade continue to work in every preset.
- No horizontal overflow occurs at 360, 390, 768, 1024 and 1440 px.
- No player control is clipped, overlapped or hidden behind sticky/floating UI.
- Desktop content uses available width without stretching the player or creating large unused regions.

### 12.4 Cards, dashboard and operation tests

- Local workspace cards and cloud project cards are clearly distinguished.
- Dates, labels, asset names, status and actions align at desktop and phone widths.
- Open, Export, Delete, Share, Refresh and Claim still invoke their existing actions.
- Delete remains confirmed or undoable; no accidental destructive click path is added.
- Cloud list loading, empty, error and ready states render correctly.
- Comments drawer loading failure is not displayed as a confirmed empty result.
- Upload progress still distinguishes uploading, verifying, ready, failed and cancelled states.
- Manifest import/export reports real completion/error and does not include audio payloads or secrets.

### 12.5 Accessibility, themes and motion

- Keyboard-only access to workspace actions, layout selector, player, cards and dialogs.
- Logical tab order, visible focus and no keyboard trap.
- Accessible names/states for icon-only controls, radio options, progress bars and source/status indicators.
- Adequate touch target sizes for primary controls and card actions.
- Light, dark and system themes; check text/border/control contrast in each.
- Reduced-motion mode keeps all content visible and controls functional.
- Reduced motion does not disable the actual audio crossfade.
- State meaning is understandable without colour alone.

### 12.6 Browser and visual verification

Use existing Playwright projects and helpers. At minimum:

- Chromium: all v0.7.5 E2E scenarios and screenshot capture.
- Firefox and WebKit: run the configured cross-browser suite where the environment supports it. Record genuine engine/environment limitations rather than deleting tests.
- Manually verify branded Safari/iOS and Chrome Android for touch/viewport behaviour if available; Playwright WebKit on desktop is not a substitute for real mobile Safari.
- Capture desktop Light/Dark and phone views with the existing screenshot script. Inspect every generated image before updating the README.
- Screenshots must use generated/public-domain fixtures only. Never use client audio, real project names, emails, tokens or private feedback.

## 13. Acceptance gate for v0.7.5

Do not mark the release complete until all applicable checks pass:

- [x] v0.7.0 local comparison, cloud project, sharing, feedback and multipart upload behaviour remains intact.
- [x] The global badge and privacy language accurately describe a local-first product with optional explicit cloud storage.
- [x] The UI distinguishes local workspace metadata persistence, local audio source, cloud copy, cloud stream and relink-required state.
- [x] In-memory fallback is never described as durable local storage.
- [x] Opening a cloud project does not falsely imply workspace metadata is synchronized to the cloud project.
- [x] Reopened cloud projects show real waveform data when eligible and safely available; otherwise a clear, memory-bounded fallback leaves playback and seeking usable.
- [x] All four existing layout presets have meaningful, verified compositions and preserve player behaviour.
- [x] Desktop uses available width intentionally; phone/tablet layouts have no horizontal overflow or nested-scroll traps at the tested sizes.
- [x] Local workspace cards and cloud project cards remain distinct, aligned and usable.
- [x] Save/open/upload/waveform/export operations show honest progress and recoverable errors.
- [x] Keyboard access, focus, screen-reader labels, contrast, 44 px touch targets and reduced-motion behaviour were checked for changed screens.
- [x] Formatting, lint, type-check, unit/component, serial Chromium E2E, production-build and smoke checks pass.
- [x] README screenshots are refreshed and accurately represent the shipped interface.
- [x] Changelog/version metadata and affected documentation are updated.
- [x] No database migration, backend endpoint, paid service or external provider was introduced.
- [x] Production deployment followed the user's explicit release approval.

## 14. Commands and release handling

Use the repository's current scripts and lockfile. Do not replace scripts or dependency versions merely for style.

```bash
npm ci
npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run test:e2e:all
npm run build
npm run preview
npm run smoke
npm run screenshots
```

Use the commands that are relevant to the environment; `test:e2e:all` may be unavailable where a browser binary is not installed. `npm run screenshots` requires a running preview by default and uses generated fixtures. Inspect `scripts/capture-screenshots.mjs` before changing its behaviour.

### Git and deployment discipline

- Start from the current v0.7.0 `main` baseline and create a focused branch such as `feat/v0.7.5-workspace-refinement`.
- Keep commits small and grouped by the implementation slices above.
- Do not mix unrelated cleanup, dependency upgrades or refactors into the release.
- Do not modify production D1/R2 data for testing. Use local/mocked test bindings and generated fixtures.
- Do not run `npm run deploy`, publish a production release, push a tag or merge to `main` unless the owner explicitly approves the release action.
- After approval, bump the package version to `0.7.5`, update `CHANGELOG.md`, run the full verification set, build and smoke-test the intended deployment, then tag `v0.7.5`.
- Keep the known-good v0.7.0 public deployment available until v0.7.5 is verified.

## 15. Definition of done and agent report

The work is complete only when the acceptance gate is satisfied and the agent reports:

1. What changed, grouped by the v0.7.5 implementation slices.
2. Which source/persistence states are now represented and where they come from.
3. How cloud waveform analysis is bounded and which formats/states fall back.
4. Which layout presets/screens changed and the responsive widths checked.
5. Exact commands run, pass/fail counts and environmental skips.
6. Screenshots updated and their paths.
7. Any known limitations, unresolved decisions or deferred follow-up work.
8. Whether a release-ready build exists. State clearly whether deployment/tagging was performed or left pending approval.

Never claim completion from code inspection alone. Never hide a failed test, known limitation or unimplemented interaction.

---

## 16. Repository references to inspect

These are the current implementation locations, not a requirement to preserve every filename if the repository has evolved. Confirm each path at implementation time. Paths below are relative to the repository root.

- `Switchroom_Open_Source_Audio_Review_Plan.md`
- `Switchroom_v0.7.0_AI_Implementation_Plan.md`
- `CHANGELOG.md`, `README.md`, `IMPLEMENTATION_LOG.md`
- `src/components/layout/TopBar.tsx`
- `src/features/comparison/ComparisonWorkspace.tsx`
- `src/features/workspace/WorkspaceEditor.tsx`
- `src/features/workspace/WorkspaceMetadataEditor.tsx`
- `src/features/workspace/WorkspaceSaveStatus.tsx`
- `src/features/home/HomePage.tsx`, `RecentWorkspaces.tsx`, `WorkspaceCard.tsx`
- `src/features/cloud/CloudProjectContext.tsx`, `CloudDashboardModal.tsx`, `SaveToCloudModal.tsx`, `cloudTypes.ts`
- `src/features/presentation/PresentationLayoutSelector.tsx`, `ClientPreview.tsx`
- `src/features/review/ReviewPage.tsx`, `ReviewFeedbackSection.tsx`
- `src/app/providers/WorkspaceProvider.tsx`, `workspaceContext.ts`, `PlayerProvider.tsx`
- `src/audio/ABAudioEngine.ts`, `src/audio/audioTypes.ts`
- `src/components/audio-file-slot/AudioFileSlot.tsx`, `src/components/player/PlayerSurface.tsx`
- `src/components/waveform/ComparisonWaveform.tsx`, `WaveformCanvas.tsx`
- `src/waveform/waveformService.ts`, `waveformBudget.ts`, `waveformTypes.ts`, `waveformWorker.ts`
- `src/styles/tokens.css`, `themes.css`, `components.css`, `base.css`
- Relevant tests under `src/features/**`, `src/components/**`, `src/waveform/**` and `tests/e2e/**`
- `scripts/capture-screenshots.mjs`, `.github/workflows/ci.yml`, `package.json`

## 17. Final scope reminder

**v0.7.5 is a workspace, state-truth and presentation refinement release.** The success criterion is not a larger product. It is that Switchroom's existing local and cloud workflows look intentional, communicate exactly what is saved and where audio comes from, remain fast and accessible, and preserve every working v0.7.0 capability.

## 18. v0.7.5 implementation record

- Production Worker version: `aec90112-12af-4fe5-9723-4c0d20e1b85c`, deployed December 7, 2026.
- The production health endpoint reports `0.7.5`, with the existing R2 and auth bindings configured.
- No production database migration or API endpoint was added.
- `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test` (281 tests), `npm run build`, `npm run smoke`, and the live `SMOKE_URL=... npm run smoke` all passed.
- `npm run test:e2e -- --workers=1` passed all 54 Chromium tests. `npm run test:e2e:all` had a timing failure in E2E-17 under parallel Chromium load; the serial Chromium suite passed.
- Cross-browser results on Windows: Firefox passed 53/54 tests; the remaining share-link test fails because Playwright Firefox rejects the `clipboard-read` permission. WebKit passed 11 tests, skipped 41 platform/audio-limited tests, and failed two existing editor/file-input cases (E2E-01 and E2E-05). These are harness/platform limitations, not evidence that the v0.7.5 changes passed those flows.
- `npm run screenshots` refreshed and the six generated desktop/phone images were inspected. A real iOS Safari/Android device listening pass was not available.
- The build completed with existing bundle-size and ineffective dynamic-import warnings.
