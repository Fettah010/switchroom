# Switchroom v0.8.0 Expansion Plan

> **Status:** Proposed implementation plan; review the decisions in Section 4 before coding.
> **Baseline:** v0.7.5, deployed December 7, 2026.
> **Scope:** Creator-controlled downloads and optional Google Drive / Dropbox storage destinations.
> **Planning only:** This document is the only requested change. No application code or release metadata was changed.

## 1. Outcome

Complete the cloud handoff workflow without weakening Switchroom's local-first behavior:

1. A creator can explicitly allow or disallow clients to download the project's ready Original and Edited assets.
2. A creator can optionally connect a personal storage provider and select it as a new cloud project's storage destination, while Switchroom-managed private R2 remains the default.
3. Playback and downloads continue to require Switchroom authorization. Provider credentials and permanent public file links never reach the browser.
4. Existing R2 projects, uploads, share links, project limits and local workspaces continue to work unchanged.

The central rule is **provider choice changes where new cloud audio is stored, not who authorizes access**. Switchroom remains the authorization and project-metadata layer for every client review.

## 2. Current baseline and findings

The following are confirmed in the v0.7.5 repository and release:

- v0.7.0 already shipped direct-to-R2 multipart uploads, upload reservations and per-user/project storage quotas. The 50 MiB threshold selects the R2 upload strategy; it is not a new v0.8 upload feature or a file-size rejection limit.
- `projects.downloads_enabled` already exists, defaults to `0`, is editable through the sharing API, and is returned as `capabilities.downloads`. There is not yet a client download route or download UI.
- Share access is rechecked for playback and includes project/link expiry, revocation, project visibility, ready assets and any enabled password grant. Share scope is currently `listen`; downloads are a separate project-level capability.
- R2 objects are private. Existing upload and playback use short-lived, object-scoped presigned URLs. The share-playback URL target is five minutes.
- `audio_assets.object_key` is currently required and represents an R2 key. External provider identifiers must not be put into that field as if they were R2 keys.
- Projects can be owned by a signed-in user or a guest capability. Better Auth's Google sign-in is an identity flow; it is not consent to Drive file access.
- The current quotas include an 8 GiB Switchroom aggregate R2 budget, a 2 GiB signed-in-user limit and a 300 MiB guest-project limit. Provider capacity must be reported separately and must not be presented as Switchroom-controlled capacity.
- Existing project expiry is enforced during access. Scheduled expiry scans and object deletion are v0.9 work and are not part of this plan.
- The older v0.5 cloud-architecture document says multipart upload is deferred to v0.8. That statement is superseded by the v0.7.0 release and migration; update it during v0.8 implementation so it no longer conflicts with the shipped code.

### Research findings and constraints

- Google Drive's current documentation recommends the narrow `drive.file` scope for creating or modifying files created by the app or explicitly opened/shared with it. Broad `drive` and `drive.readonly` scopes are restricted; avoid them. Drive blob downloads use `files.get` with `alt=media`; Google Workspace document types require export and are not audio assets.
- Google documents resumable uploads for large or interruption-prone files. A Worker-started resumable session may be a path to sending bytes from the browser without exposing the stored OAuth token, but the session URL is itself a bearer capability. CORS, expiry, cancellation and credential leakage must be tested before selecting this design.
- Dropbox distinguishes App Folder access from Full Dropbox and recommends requesting only necessary scopes. The OAuth guide was accessible during research, but Dropbox's endpoint-specific API reference returned HTTP 403 to the research fetcher. Do not assume its upload-session, temporary-link, download, Range or CORS behavior; verify those endpoints with the official documentation and a test app in Phase 0.
- Cloudflare R2 presigned URLs authorize a specific operation on a specific object for a bounded expiry. Preserve the existing direct-to-R2 flow; use attachment disposition for downloads rather than making an object public.
- A provider-specific upload API may require OAuth authorization on every chunk. Do not solve that by sending a stored access or refresh token to the browser. If a provider cannot support safe direct transfer without exposing the token, pause that provider and return with the least-risk alternative for approval.

## 3. Version boundary

### Included in v0.8.0

- Creator-facing project download setting, default off, using the existing `downloads_enabled` permission.
- Client download controls for authorized, ready Original and Edited assets.
- A server-authorized download endpoint with safe attachment filenames and short-lived delivery.
- Optional Google Drive and Dropbox connections, if each provider passes the Phase 0 feasibility and consent gates.
- A per-project storage destination for new uploads, with private R2 remaining the default.
- Provider connection status, disconnect/reconnect states, separate quota reporting and authorization-aware playback.
- Provider-specific upload/resume mechanics only where needed; do not rebuild or duplicate the already-shipped R2 multipart uploader.
- Required documentation, migration, tests, deployment configuration and release notes for these features.

### Explicitly out of scope

- v0.9 scheduled expiry/deletion jobs, Turnstile rollout, abuse-rate-limit expansion, or the broader security-hardening programme.
- Enabling password-protected sharing; it remains separately gated and disabled.
- Automatically moving existing R2 project assets to another provider, copying files between providers, or deleting a user's provider files on disconnect.
- A general-purpose provider file browser, importing arbitrary existing Drive/Dropbox files, public provider links, or anonymous access to the user's entire provider account.
- Another R2 multipart implementation, R2 per-file-cap changes, a new auth provider, billing, analytics, a new database, or a quota redefinition.
- Loudness matching or other audio processing. That can be separately proposed; it must not delay the storage/download workflow.
- New local-workspace synchronization or changes to the v0.7.5 provenance model.

## 4. Proposed decisions for maintainer review

These are recommendations, not assumptions that implementation has been authorized:

| Decision                               | Recommended v0.8 default                                                                                                                                                                                                                           | Reason                                                                                                                                                                                            |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Which providers?                       | Google Drive and Dropbox, but enable each only after its feasibility gate passes.                                                                                                                                                                  | Matches the existing roadmap while allowing a provider to be deferred if its API cannot meet the security model.                                                                                  |
| Which owners may connect storage?      | Signed-in project owners only; guest owners keep using private R2.                                                                                                                                                                                 | Avoids turning a project-scoped guest recovery capability into authority over a long-lived third-party account credential. Add guest connections only with an explicit ownership/recovery design. |
| What can a provider connection access? | App-created files only: Google `drive.file`; Dropbox App Folder with the minimum endpoint scopes.                                                                                                                                                  | Avoids Full Drive / Full Dropbox access and arbitrary file browsing. Confirm exact scopes and app-review obligations before registration.                                                         |
| When may the destination change?       | Choose before the first asset upload. Lock the destination after the project has an asset; no silent migration.                                                                                                                                    | Prevents mixed-provider projects and accidental copies/deletion.                                                                                                                                  |
| How are downloads enabled?             | One project-level toggle, off by default, granting downloads for both ready roles on all active links to that project. The client chooses which role to download.                                                                                  | Reuses the existing column and capability contract; avoids an unplanned per-link/per-role permission model.                                                                                       |
| How are external bytes transferred?    | Direct provider transfer only if a provider-scoped upload session works without exposing OAuth tokens.                                                                                                                                             | Keeps long-lived credentials server-side and avoids an unreviewed full-file Worker proxy.                                                                                                         |
| What counts toward quotas?             | Keep R2 usage and the Switchroom R2 aggregate budget R2-only. Show provider identity/status separately; don't claim provider quota as Switchroom capacity. Enforce existing project/account upload policy until any change is explicitly approved. | Avoids silently expanding limits or mixing accounting domains.                                                                                                                                    |

If maintainers want guest-linked storage, per-link download controls, provider-to-provider migration or different quota semantics, resolve that before the schema/API design. Do not quietly add those decisions while implementing the default plan.

## 5. Functional requirements

### 5.1 Creator-controlled downloads

- Add an accessible **Allow client downloads** control to the existing owner sharing settings. Its initial value is off, matching the database default.
- Show the effective state in the creator dashboard/share settings and in the client experience. Do not show inert download controls when disabled.
- The client can request Original or Edited only. The server verifies the role and ready asset; it does not accept a client-supplied object key, filename, provider, or URL.
- Re-run the existing full share authorization on each download request: valid token, active link, project not expired/deleted, allowed visibility, valid password grant when applicable, and `downloads_enabled = 1`.
- For R2, issue a short-lived attachment URL for only the authorized object. Sign a sanitized `Content-Disposition` override if supported by the existing signer, set `Cache-Control: no-store` on the API response, and keep the bucket private.
- Keep download authorization separate from playback authorization. A project may allow listening and disallow downloads.
- Revocation and expiry must prevent new download URL issuance. An already-issued temporary URL cannot be retroactively revoked; use the shortest practical lifetime and explain this limitation accurately.
- Preserve the original audio bytes. Do not transcode, re-encode, or fetch the entire asset into Worker memory for an R2 download.

### 5.2 Provider connection lifecycle

- Add a clear opt-in connect flow for each supported provider. Explain the provider, requested access and that provider storage is separate from R2 before redirecting.
- Use a dedicated storage-authorization flow, separate from Better Auth login. Never treat Google sign-in consent as Drive file consent or reuse its token for file access.
- Use authorization-code flow with PKCE/state, strict callback URI matching, one-time state, same-origin owner checks, and safe handling of denied or cancelled consent.
- Store provider client secrets in Worker environment secrets. Store access/refresh tokens only server-side, encrypted at rest using an application-level authenticated-encryption key held as a Worker secret. Version the key envelope and define a rotation/re-encryption procedure before production use.
- Return only connection metadata to the browser: provider, safe account label/ID, granted scope summary, connection status and expiry/reconnect status. Never return tokens, refresh tokens, token ciphertext, raw provider errors, or provider URLs that are not narrowly scoped transfer sessions.
- Support explicit disconnect. Revoke at the provider when supported, erase local token material, and show that files remain in the creator's provider account. Disconnect must not delete user files.
- Handle revoked consent, expired refresh tokens, provider rate limits, unavailable providers and account changes as recoverable states. Never silently fall back to R2 or another provider.

### 5.3 Project destination and asset lifecycle

- R2 remains the default and preserves all current upload behavior.
- A connected provider may be selected for a new project's storage destination before uploading Original or Edited. The destination applies consistently to both roles.
- Show the selected provider and account in the project dashboard and upload flow. Clarify which account quota owns the file.
- Keep each provider integration behind a small adapter boundary for connection health, upload initialization/finalization, metadata verification, authorized content retrieval and deletion policy. Do not create a broad generic storage framework beyond these providers.
- Treat provider file IDs as opaque identifiers, never as public links or filesystem paths. Verify actual size, MIME family, role, project ownership and upload completion before marking an asset ready.
- Do not enable a project for sharing until both required roles are ready and the existing share-readiness rules pass.
- Do not automatically migrate existing R2 assets. If an owner tries to change the destination after uploads, explain that the current project remains on its original destination; require a new project/re-upload for v0.8.

### 5.4 Provider playback

- Keep the Switchroom Worker as the access-control point for every share playback request.
- Prefer a short-lived, object-scoped provider delivery mechanism that does not make the file public. Verify byte-range seeking, MIME/length behavior, URL lifetime, CORS, refresh behavior and provider terms for each provider.
- If direct browser playback cannot satisfy those requirements, do not silently proxy whole audio through the Worker. Prototype bounded streaming with `Range` support and quantify Worker limits, egress, cost and cancellation behavior; obtain approval before making it the production path.
- Do not store signed playback/download URLs in D1, localStorage, IndexedDB, manifests, project records or analytics. Keep any URL/session handle ephemeral and short-lived.
- Refresh expired provider delivery credentials through the server-side connection, then retry only when safe. A revoked/disconnected connection must show a recoverable error rather than a false-ready player.
- Continue to support long WAV/FLAC assets and seek without buffering the full asset in application JavaScript memory.

## 6. Security, API and data design

### 6.1 Authorization invariants

- Owner endpoints require the authenticated user to own the project and the provider connection.
- Client endpoints require the share-link authorization already used by the review page. Re-resolve the share on every playback and download authorization request.
- A provider connection must not grant access to projects owned by another user, even if the same provider account is connected elsewhere.
- Validate role enums, destination IDs, project readiness, declared and actual asset size, provider response status and content type server-side.
- Return generic access errors that do not reveal private project IDs, provider file IDs, account email addresses or connection existence.
- Private metadata, OAuth callbacks, token exchange results, upload initialization and temporary URL responses must not be cached. Keep secrets out of logs, error traces, referrers and response bodies.

### 6.2 D1 migration requirements

v0.8 is expected to need an additive migration for provider connections and asset-location metadata. Design it after the provider feasibility spike:

- Add a connection record owned by a user, containing provider identity, safe display metadata, granted scopes, encrypted token envelope/key version, token expiry and connection status. Do not store raw credentials.
- Add an explicit storage-backend/location discriminator for each cloud asset and a provider file reference where relevant.
- Preserve every current R2 asset as `r2` with its exact existing `object_key`; a migration must not read or rewrite audio bytes.
- Do not overload `object_key` with a Drive/Dropbox ID, dummy string, temporary URL or token. Since the current column is `NOT NULL`, choose an explicit nullable R2-key design or a separate asset-location table and test the D1 migration against a copy of the v0.7.5 schema.
- Persist only the minimum provider metadata needed to re-authorize and resolve the asset. Do not persist temporary playback/download URLs.
- Preserve the current project-level `downloads_enabled` default of false. Do not add a per-link capability schema unless maintainers explicitly choose that model.
- Define foreign keys and disconnect behavior so revoking a connection leaves provider files untouched and affected project assets visibly unavailable until reconnected or replaced.

### 6.3 API surface to consider

Exact route names may follow existing Hono conventions, but the responsibilities should remain separated:

| Responsibility               | Candidate API                                                   | Required behavior                                                                                                    |
| ---------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Authorized client attachment | `GET /api/share/:token/download/:role`                          | Reauthorize share and download capability; return only a short-lived attachment URL or a bounded streaming response. |
| Begin provider consent       | `/api/storage-connections/:provider/start`                      | Require owner authentication, create one-time state/PKCE data, redirect to the provider.                             |
| Provider callback            | `/api/storage-connections/:provider/callback`                   | Validate state, exchange code server-side, encrypt tokens, return to a safe same-origin page.                        |
| List/revoke connections      | `/api/storage-connections` and `/api/storage-connections/:id`   | Return safe metadata; owner-only disconnect and provider revocation where supported.                                 |
| Project storage destination  | `/api/projects/:id/storage`                                     | Read/update a destination only before first upload; validate ownership and a live connection.                        |
| Provider upload lifecycle    | Existing upload APIs extended or a narrow provider upload route | Use idempotent session state, cancellation and completion verification; do not duplicate the R2 multipart path.      |

Do not expose a route that returns provider tokens, arbitrary provider file IDs, a permanent provider share link or an unscoped `files.get` URL.

## 7. Implementation sequence and gates

### Phase 0 — Baseline and feasibility spikes

- Reconfirm v0.7.5 tests, D1 schema, OAuth app configuration, current R2 quotas, browser CORS and deployment bindings.
- Build isolated prototypes against non-production Google and Dropbox accounts. Use synthetic audio only.
- Confirm each provider's current endpoint scopes, upload-session behavior, direct browser transfer/CORS, content verification, temporary download URL behavior, `Range` support, expiry, rate limits, revocation and terms.
- Test large files and interrupted uploads without sending a stored OAuth token to the browser or buffering the entire asset in Worker memory.
- Record a go/no-go per provider. If a provider cannot meet the security and transfer requirements, ship the other only if the release still has a useful supported path; otherwise defer the provider integration rather than weakening the requirements.

**Gate:** No production OAuth app, provider credential storage, or D1 migration until maintainers accept the provider transfer model, owner eligibility, quota semantics and provider app-review requirements.

### Phase 1 — Download permission and R2 downloads

- Add the owner download toggle using the existing project setting and default-off behavior.
- Add the authorized role-based download endpoint for R2 assets.
- Add sanitized attachment filename handling, URL expiry and no-store response headers.
- Add client download controls only when the effective capability is true.
- Test default-deny, enabled, revoked, expired, wrong-role, unready-asset and password-grant cases.

**Gate:** A client cannot obtain an attachment URL when downloads are disabled, regardless of UI state or a direct endpoint request.

### Phase 2 — Provider connections

- Add the additive D1 schema and versioned token-encryption envelope.
- Add separate OAuth start/callback/disconnect flows for only providers that passed Phase 0.
- Add owner-facing connection settings, safe connection status, reconnect and disconnect.
- Verify provider revocation and key rotation in non-production.

**Gate:** No token, OAuth code, state secret, refresh token or session credential appears in browser storage, logs, screenshots or API response bodies.

### Phase 3 — Per-project storage destination and provider asset lifecycle

- Add the R2-default destination selector for projects with no uploaded assets.
- Implement provider-specific upload initialization, transfer, cancellation, completion verification and status.
- Preserve current direct R2 single-PUT/multipart upload behavior without broad regression or duplicate code.
- Track provider quota/status separately from R2 budget. Enforce existing app/project safeguards until any limit change is separately approved.
- Ensure a connection failure does not mark a partly uploaded or stale provider asset ready.

**Gate:** Existing R2 projects continue to open, play, share and upload exactly as before; provider objects remain private.

### Phase 4 — Authorized provider playback and downloads

- Resolve a provider-backed asset only after share authorization and asset readiness pass.
- Add short-lived delivery and refresh behavior. Validate seeking, long recordings, MIME type and download attachment names.
- Enforce `downloads_enabled` independently from `listen` on both R2 and provider-backed projects.
- Implement clear expired-token, provider-unavailable, rate-limited, disconnected and missing-file recovery states.

**Gate:** No test or production path creates public provider links or falls back across storage backends without owner action.

### Phase 5 — Quality, documentation and release

- Run unit, Worker/API, migration, Chromium E2E and supported cross-browser suites.
- Run provider contract tests with dedicated non-production accounts; never use customer accounts or production audio.
- Update cloud architecture, deployment, privacy, quota, browser-support and provider-connection documentation.
- Verify no OAuth secrets or real provider file names/accounts appear in screenshots or fixtures.
- Feature-gate each provider so it can be disabled without breaking R2 projects. Prepare a rollback that disables new provider writes while preserving existing project metadata and files.

## 8. Acceptance criteria

### Downloads

- [ ] Downloads are off by default and the creator can change the project setting.
- [ ] Share access reports the effective permission and the UI matches server state.
- [ ] A direct API request cannot download when disabled, even if the client forges UI state.
- [ ] Only an authorized, ready `original` or `edited` asset can be downloaded.
- [ ] R2 downloads use temporary, object-specific authorization and an attachment filename that resists path/header injection.
- [ ] Link/project expiry, revocation, password requirements and project deletion block new download authorization.
- [ ] Download bytes match the source bytes; the R2 bucket remains private; no audio is buffered in Worker memory.
- [ ] A stale already-issued URL's remaining validity is bounded and documented.

### Provider connections and assets

- [ ] Only the project owner can connect, inspect, use or disconnect a provider account.
- [ ] Each provider uses least-privilege scopes and passes the Phase 0 transfer, Range, CORS, quota and terms checks.
- [ ] OAuth state/PKCE, callbacks, token exchange, token encryption, refresh, revocation, disconnect and key rotation are tested.
- [ ] Access/refresh tokens never reach the browser or appear in persistent browser storage, URLs, logs or error messages.
- [ ] R2 remains the default; selecting a provider requires an explicit user action before upload.
- [ ] Existing R2 objects and projects remain valid after the migration; no provider file ID is stored as an R2 key.
- [ ] The provider's account quota is shown separately from Switchroom's R2 budget and is never represented as Switchroom storage.
- [ ] Provider connection loss, expiry, rate limiting, unavailable file and upload cancellation produce clear recoverable states.
- [ ] Disconnecting a provider revokes/erases credentials where supported but does not delete user files.
- [ ] No automatic existing-project migration, cross-provider copy, public provider link, or implicit R2 fallback occurs.

### Release boundary

- [ ] v0.7.5 local workspaces, cloud playback, feedback, review links and R2 multipart uploads continue to pass.
- [ ] No v0.9 scheduled deletion, Turnstile rollout, password protection or unrelated hardening work was pulled into v0.8.
- [ ] Existing v0.7.5 projects and storage accounting remain understandable and data-preserving.

## 9. Test and validation plan

Use the repository's existing commands; add focused tests alongside the current Worker services, API routes, cloud UI and Playwright suites:

- **Unit:** OAuth state/PKCE validation; encryption/decryption and key-version rotation; provider adapter response mapping; sanitized filenames; download capability and role checks; quota accounting.
- **Worker/API integration:** owner mismatch, guest-owner exclusion (if approved), default-off downloads, malformed roles, expired/revoked/password-protected links, provider disconnect, provider rate limits and no-store headers.
- **Migration:** apply to a copy of the v0.7.5 D1 schema; compare project/asset/upload counts and assert every prior R2 `object_key`, quota and permission is unchanged.
- **Provider contract tests:** only synthetic files on dedicated developer accounts; exercise large and interrupted transfers, actual byte count, metadata mismatch, `Range`, resume, retry, cancellation, revoked OAuth, expiry and rate limits.
- **Chromium E2E:** creator connects a provider; chooses it for a new project; uploads both roles; client streams and seeks; creator toggles downloads; client downloads only allowed roles; disconnects and receives recovery UI.
- **Regression:** R2-only projects follow the existing direct upload/multipart/playback/download paths; local workspace comparison remains offline.
- **Privacy/logging:** inspect requests, responses, console output and generated screenshots for OAuth secrets, signed URLs, raw provider links, audio bytes and private identifiers.
- **Production safety:** don't create/delete production provider connections or test objects. Validate OAuth and provider behavior in a dedicated non-production setup.

Expected repository checks before release:

```text
npm run format:check
npm run lint
npm run typecheck
npm test
npm run test:e2e -- --workers=1
npm run test:e2e:all
npm run build
npm run smoke
```

Run cross-browser suites only where supported and record actual skips/failures. A production smoke test must verify version, authorization, project playback and download-denial behavior without modifying real user projects. Test results are evidence, not a substitute for provider consent/security review.

## 10. Rollout and rollback

- Keep external storage disabled until each provider's app configuration, consent screen, callback URI, secrets and non-production contract tests are verified.
- Roll out one provider at a time behind an operator-controlled feature setting; R2 stays available and default.
- If a provider integration fails, stop new writes to it. Do not delete external files or silently transfer data to R2. Preserve metadata, show the owner how to reconnect or relink, and provide a safe manual export/recovery path if one exists.
- If download authorization is faulty, turn off project downloads globally or disable the route while preserving listening access.
- Do not deploy until the migration is tested and an additive rollback/forward-recovery plan exists. A schema rollback must not drop provider references or credentials while projects still depend on them.

## 11. Research references

Official documentation checked December 7, 2026:

- [Google OAuth 2.0 for web-server applications](https://developers.google.com/identity/protocols/oauth2/web-server) — server-side authorization-code flow, consent, scopes and token handling.
- [Choose Google Drive API scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) — recommends narrow scopes; describes `drive.file` and restricted broad Drive scopes.
- [Google Drive upload methods](https://developers.google.com/workspace/drive/api/guides/manage-uploads) — simple, multipart and resumable upload behavior.
- [Google Drive download and export](https://developers.google.com/workspace/drive/api/guides/manage-downloads) and [`files.get`](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/get) — blob download via `alt=media`; Workspace document exports are a different operation.
- [Dropbox OAuth](https://docs.dropboxapi.com/dropbox-api/docs/oauth) — OAuth authorization, scopes, App Folder versus Full Dropbox and revocation.
- [Dropbox HTTP API reference](https://www.dropbox.com/developers/documentation/http/documentation) — official endpoint reference for file download, temporary links and upload sessions. Endpoint-specific pages returned HTTP 403 to the research fetcher; verify their current details directly during Phase 0.
- [Cloudflare R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) — private operation-scoped temporary URLs and expiry limits.
- [Switchroom product roadmap](../Switchroom_Open_Source_Audio_Review_Plan.md), [v0.7.0 plan](Switchroom_v0.7.0_AI_Implementation_Plan.md), [v0.7.5 plan](Switchroom_v0.7.5_AI_Implementation_Plan.md), [cloud architecture](cloud-architecture.md), [deployment guide](deployment.md), and current `worker/migrations/0003_v0.7.0_feedback_and_multipart.sql`.
