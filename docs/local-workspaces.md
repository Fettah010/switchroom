# Local Workspaces in Switchroom

Switchroom v0.4.0 introduces local workspaces. Workspaces allow audio engineers and producers to name comparisons, store client review notes, track change logs, configure presentation layouts, and customize transition durations across sessions without compromising privacy.

## Architecture & Storage Model

Local workspaces are stored in the browser and remain separate from cloud projects.
Audio selected for a local comparison stays in the browser unless the creator
explicitly chooses **Save to cloud**. Saving a cloud copy does not synchronize
workspace metadata back to the cloud project.

```text
┌────────────────────────────────────────────────────────┐
│                      Switchroom UI                     │
└───────────────────────────┬────────────────────────────┘
                            │
              WorkspaceProvider & Hooks
                            │
               LocalWorkspaceRepository
              ┌─────────────┴─────────────┐
              ▼                           ▼
IndexedDbWorkspaceRepository    InMemoryWorkspaceRepository
   (switchroom-local DB)         (Transient / Private Mode)
```

### IndexedDB Database Specification

- **Database Name:** `switchroom-local`
- **Schema Version:** `1`
- **Object Stores:**
  1. `workspaces`: stores `WorkspaceRecord` items.
     - Primary key: `id` (string, generated UUID or cryptographically random identifier).
     - Index: `updatedAt` (integer, epoch timestamp in milliseconds).
     - Index: `createdAt` (integer, epoch timestamp in milliseconds).
  2. `preferences`: stores user preferences.
     - Primary key: `id` (string; default key is `local-preferences`).

### In-Memory Fallback

When IndexedDB is unavailable, Switchroom uses `InMemoryWorkspaceRepository`.
Workspace details are then kept for the current tab session only; the editor's
save status says **Saved for this session**, and the home page recommends
exporting a manifest for a portable metadata copy.

## Strict Local Privacy Guarantees

Switchroom is local-first, not local-only:

> **Local audio stays in your browser unless you explicitly save a cloud copy.**

Specifically:

- **No local audio payloads in workspace storage:** `Blob`, `File`, `ArrayBuffer`, decoded PCM, or waveform peak arrays are never serialized to IndexedDB or manifests.
- **Cloud projects are separate:** explicitly saved cloud audio is stored privately in R2 and streamed through short-lived authorized playback URLs.
- **No filesystem paths:** Switchroom never captures or persists absolute local directory paths.
- **Media descriptors only:** To facilitate reopening, Switchroom saves non-sensitive media descriptors:
  - `name`: filename (e.g., `Master_v2.wav`)
  - `size`: byte size (e.g., `45123048`)
  - `type`: MIME type (e.g., `audio/wav`)
  - `durationSec`: duration in seconds (e.g., `184.2`)

## The Truthful Relink Workflow

Because audio binaries are not stored in local workspaces, refreshing the page or reopening a saved local comparison leaves its audio player unloaded. Reopening a cloud project uses its authorized cloud playback path instead.

Rather than hiding this limitation behind fragile browser blob caches or deceptive state, Switchroom embraces truthful UX:

1. When reopening a workspace, all metadata (title, client description, internal engineering notes, tags, presentation layout, crossfade duration) is loaded immediately.
2. A **Relink Media Notice** appears, listing the expected file names and sizes for both the Original and Edited slots.
3. The file slots display placeholder cards indicating which file is needed.
4. When the user drops or selects the corresponding files, Switchroom verifies the file descriptors, restores the active timeline, generates waveform previews, and enables playback.

## Clearing Local Data

The Settings dialog provides a "Clear local workspaces" option with double confirmation. Invoking this action:

- Deletes the IndexedDB database (`switchroom-local`).
- Clears local workspace and preference state in memory.
- Leaves audio files on your disk completely untouched.
