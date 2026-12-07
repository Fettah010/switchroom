import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CloudDashboardModal } from './CloudDashboardModal';
import { CloudProjectProvider } from './CloudProjectContext';
import { PreferencesProvider } from '../../app/providers/PreferencesProvider';
import { WorkspaceProvider } from '../../app/providers/WorkspaceProvider';
import { PlayerProvider } from '../../app/providers/PlayerProvider';
import { InMemoryWorkspaceRepository } from '../../workspaces/inMemoryWorkspaceRepository';
import { ABAudioEngine } from '../../audio/ABAudioEngine';
import { FakeAudioHost } from '../../test/fakeAudioHost';
import { WorkspaceEditor } from '../workspace/WorkspaceEditor';
import * as cloudApi from '../../lib/api/cloudApi';
import * as feedbackApi from '../../lib/api/feedbackApi';
import type { CloudProject } from './cloudTypes';

vi.mock('../../lib/api/cloudApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api/cloudApi')>();
  return {
    ...actual,
    getAuthProviders: vi
      .fn()
      .mockResolvedValue({ guest: true, github: false, google: false, authAvailable: false }),
    getCurrentUser: vi.fn().mockResolvedValue(null),
    listUserProjects: vi.fn().mockResolvedValue([]),
    listBatchProjects: vi.fn().mockResolvedValue([]),
    deleteCloudProject: vi.fn().mockResolvedValue({ success: true }),
    claimGuestProject: vi.fn().mockResolvedValue({ success: true }),
    getUserStorageSummary: vi.fn().mockResolvedValue({
      committedBytes: 50 * 1024 * 1024,
      reservedBytes: 0,
      totalUsageBytes: 50 * 1024 * 1024,
      limitBytes: 2 * 1024 * 1024 * 1024,
      globalCommittedBytes: 100 * 1024 * 1024,
      globalReservedBytes: 0,
      globalTotalBytes: 100 * 1024 * 1024,
      globalBudgetBytes: 8 * 1024 * 1024 * 1024,
    }),
    getPlaybackInfo: vi.fn().mockResolvedValue({
      playbackUrl: 'https://mock-r2/audio.wav',
      role: 'original',
      filename: 'track.wav',
      mimeType: 'audio/wav',
      sizeBytes: 1024,
      expiresAt: Date.now() + 3600000,
    }),
  };
});

vi.mock('../../lib/api/feedbackApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/api/feedbackApi')>();
  return {
    ...actual,
    listProjectComments: vi.fn().mockResolvedValue({
      comments: [
        {
          id: 'c1',
          projectId: 'proj_ready',
          author: { displayName: 'Client Dave', isCreator: false },
          timestampMs: 45000,
          body: 'Low end feels punchier on B.',
          createdAt: Date.now() - 3600000,
          updatedAt: Date.now() - 3600000,
          deleted: false,
          replies: [
            {
              id: 'c2',
              projectId: 'proj_ready',
              author: { displayName: 'Engineer Alice', isCreator: true },
              timestampMs: null,
              body: 'Added a +1.5dB bell at 60Hz.',
              createdAt: Date.now() - 1800000,
              updatedAt: Date.now() - 1800000,
              deleted: false,
              replies: [],
              canDelete: true,
            },
          ],
          canDelete: true,
        },
      ],
      totalCount: 2,
    }),
  };
});

const mockProjects: CloudProject[] = [
  {
    id: 'proj_ready',
    title: 'Acoustic Master V1',
    description: '',
    status: 'ready',
    visibility: 'private',
    retention_days: 30,
    crossfade_ms: 180,
    presentation_layout: 'standard',
    feedback_enabled: true,
    votes: { original: 3, edited: 5, total: 8 },
    comments_count: 2,
    created_at: Date.now() - 86400000,
    updated_at: Date.now() - 86400000,
    expires_at: Date.now() + 29 * 86400000,
    isGuestOwned: true,
    assets: {
      original: { role: 'original', filename: 'orig.wav', size_bytes: 12000000, status: 'ready' },
      edited: { role: 'edited', filename: 'edit.wav', size_bytes: 12500000, status: 'ready' },
    },
  },
  {
    id: 'proj_draft',
    title: 'Unfinished Comparison',
    description: '',
    status: 'draft',
    visibility: 'private',
    retention_days: 7,
    crossfade_ms: 180,
    presentation_layout: 'standard',
    feedback_enabled: true,
    votes: { original: 0, edited: 0, total: 0 },
    comments_count: 0,
    created_at: Date.now() - 86400000,
    updated_at: Date.now() - 86400000,
    expires_at: Date.now() + 6 * 86400000,
    isGuestOwned: true,
    assets: {
      original: { role: 'original', filename: 'orig.wav', size_bytes: 10000000, status: 'ready' },
      edited: null,
    },
  },
];

describe('CloudDashboardModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    window.localStorage.setItem(
      'sw_guest_projects',
      JSON.stringify([
        { id: 'proj_ready', title: 'Acoustic Master V1', createdAt: Date.now() },
        { id: 'proj_draft', title: 'Unfinished Comparison', createdAt: Date.now() },
      ]),
    );
    vi.mocked(cloudApi.listBatchProjects).mockResolvedValue(mockProjects);
  });

  function renderModal(onClose = vi.fn(), host = new FakeAudioHost()) {
    const repo = new InMemoryWorkspaceRepository();
    return render(
      <PlayerProvider engine={new ABAudioEngine({ host })}>
        <PreferencesProvider>
          <WorkspaceProvider customRepository={repo}>
            <CloudProjectProvider>
              <>
                <WorkspaceEditor />
                <CloudDashboardModal isOpen={true} onClose={onClose} />
              </>
            </CloudProjectProvider>
          </WorkspaceProvider>
        </PreferencesProvider>
      </PlayerProvider>,
    );
  }

  it('renders dashboard with project list and status pills', async () => {
    renderModal();

    await waitFor(() => {
      expect(screen.getByText('Acoustic Master V1')).toBeDefined();
    });
    expect(screen.getByText('ready')).toBeDefined();
    expect(screen.getByText('Unfinished Comparison')).toBeDefined();
    expect(screen.getByText('draft')).toBeDefined();
    expect(screen.getAllByText(/orig\.wav/).length).toBeGreaterThan(0);
  });

  it('shows a cloud-list request failure with an explicit retry', async () => {
    vi.mocked(cloudApi.listBatchProjects).mockRejectedValueOnce(
      new Error('temporary list failure'),
    );
    renderModal();

    await waitFor(() => {
      expect(
        screen.getByText(/Cloud projects could not be loaded: temporary list failure/i),
      ).toBeDefined();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(screen.getByText('Acoustic Master V1')).toBeDefined();
    });
  });

  it('displays storage quota meter and vote counts in project cards', async () => {
    renderModal();

    await waitFor(() => {
      expect(screen.getByText(/Storage Quota:/i)).toBeDefined();
    });

    // Verify vote counts rendered for proj_ready
    expect(screen.getByText('3')).toBeDefined(); // Orig votes
    expect(screen.getByText('5')).toBeDefined(); // Edit votes
    expect(screen.getByText('8')).toBeDefined(); // Total votes
    expect(screen.getByText(/2 comments/i)).toBeDefined();
  });

  it('toggles comments drawer and displays comments with creator badges', async () => {
    renderModal();

    await waitFor(() => {
      expect(screen.getByText(/2 comments/i)).toBeDefined();
    });
    const toggleBtn = screen.getByRole('button', {
      name: /toggle comments for acoustic master v1/i,
    });
    fireEvent.click(toggleBtn);

    await waitFor(() => {
      expect(feedbackApi.listProjectComments).toHaveBeenCalledWith('proj_ready');
      expect(screen.getByText('Client Dave')).toBeDefined();
      expect(screen.getByText('Low end feels punchier on B.')).toBeDefined();
      expect(screen.getByText('00:45')).toBeDefined(); // timestamp formatted
      expect(screen.getByText('Engineer Alice')).toBeDefined();
      expect(screen.getByText(/: Added a \+1\.5dB bell at 60Hz\./i)).toBeDefined();
    });
  });

  it('does not present a failed comments request as an empty result and allows retry', async () => {
    vi.mocked(feedbackApi.listProjectComments)
      .mockRejectedValueOnce(new Error('temporary request failure'))
      .mockResolvedValueOnce({ comments: [], totalCount: 0 });
    renderModal();

    await waitFor(() => expect(screen.getByText(/2 comments/i)).toBeDefined());
    fireEvent.click(
      screen.getByRole('button', { name: /toggle comments for acoustic master v1/i }),
    );

    await waitFor(() => {
      expect(screen.getByText(/Could not load comments: temporary request failure/i)).toBeDefined();
    });
    expect(screen.queryByText('No comments posted yet.')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.getByText('No comments posted yet.')).toBeDefined());
  });

  it('allows deleting a project with confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderModal();

    await waitFor(() => {
      expect(screen.getByText('Acoustic Master V1')).toBeDefined();
    });

    const deleteBtns = screen.getAllByTitle('Delete project');
    expect(deleteBtns.length).toBeGreaterThan(0);
    fireEvent.click(deleteBtns[0]!);

    await waitFor(() => {
      expect(cloudApi.deleteCloudProject).toHaveBeenCalledWith('proj_ready');
    });
  });

  it('allows opening a ready project in the editor', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('waveform fetch is not mocked')));
    const onClose = vi.fn();
    const host = new FakeAudioHost();
    host.filesByUrl.set('https://mock-r2/audio.wav', { name: 'track.wav', duration: 2 });
    renderModal(onClose, host);

    await waitFor(() => {
      expect(screen.getByText('Acoustic Master V1')).toBeDefined();
    });

    const openBtns = screen.getAllByRole('button', { name: /open/i });
    expect(openBtns.length).toBeGreaterThan(0);
    const readyOpenBtn = openBtns[0]!;
    expect(readyOpenBtn.hasAttribute('disabled')).toBe(false);

    fireEvent.click(readyOpenBtn);

    await waitFor(() => {
      expect(cloudApi.getPlaybackInfo).toHaveBeenCalled();
      expect(onClose).toHaveBeenCalled();
      expect(screen.getByText(/Private cloud playback/i)).toBeDefined();
      expect(screen.getAllByText(/Streaming from a private cloud project/i)).toHaveLength(2);
    });
    vi.unstubAllGlobals();
  });
});
