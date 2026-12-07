import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { LockKeyhole } from 'lucide-react';
import { AudioFileSlot } from '../../components/audio-file-slot/AudioFileSlot';
import { PlayerSurface } from '../../components/player/PlayerSurface';
import { Reveal } from '../../components/motion/Reveal';
import { ComparisonWaveform } from '../../components/waveform/ComparisonWaveform';
import { WaveformServiceImpl } from '../../waveform/waveformService';
import type {
  AudioVersion,
  PresentationLayout,
  WorkspaceRecord,
} from '../../workspaces/workspaceTypes';
import type { AudioSources } from '../../app/providers/workspaceContext';
import type { CloudPlaybackSources } from '../cloud/cloudTypes';

const slotContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.11 },
  },
};

export function ComparisonWorkspace({
  workspace,
  layout = 'standard',
  readOnly = false,
  audioSources = { original: null, edited: null },
  cloudPlaybackSources = null,
  onMediaChanged,
}: {
  workspace?: WorkspaceRecord | null;
  layout?: PresentationLayout;
  readOnly?: boolean;
  audioSources?: AudioSources;
  cloudPlaybackSources?: CloudPlaybackSources | null;
  onMediaChanged?: (version: AudioVersion, file: File | null) => void;
}) {
  const [originalService] = useState(() => new WaveformServiceImpl({ version: 'original' }));
  const [editedService] = useState(() => new WaveformServiceImpl({ version: 'edited' }));
  const disposeTimer = useRef<number | null>(null);

  useEffect(() => {
    if (disposeTimer.current !== null) {
      window.clearTimeout(disposeTimer.current);
      disposeTimer.current = null;
    }

    return () => {
      disposeTimer.current = window.setTimeout(() => {
        disposeTimer.current = null;
        originalService.dispose();
        editedService.dispose();
      }, 0);
    };
  }, [originalService, editedService]);

  const activeLayout = layout ?? workspace?.presentationLayout ?? 'standard';

  useEffect(() => {
    for (const version of ['original', 'edited'] as const) {
      if (audioSources[version] === 'cloud') {
        const source = cloudPlaybackSources?.[version];
        if (source) {
          const { playbackUrl, filename, ...metadata } = source;
          const remoteSource = {
            url: playbackUrl,
            fileName: filename,
            ...metadata,
          };
          (version === 'original' ? originalService : editedService).loadRemote(remoteSource);
        }
      } else if (audioSources[version] === null) {
        (version === 'original' ? originalService : editedService).loadFile(null);
      }
    }
  }, [audioSources, cloudPlaybackSources, originalService, editedService]);

  return (
    <section
      className={`workspace workspace--${activeLayout}`}
      data-layout={activeLayout}
      aria-labelledby="workspace-title"
    >
      <Reveal className="workspace__head" viewport={false}>
        <div className="workspace__intro">
          <p className="section-kicker">01 — Compare</p>
          <h2 className="section-title" id="workspace-title">
            {workspace ? workspace.title : 'Set the comparison'}
          </h2>
          {workspace?.description && (
            <p className="workspace__description">{workspace.description}</p>
          )}
        </div>

        <p className="privacy-line">
          <LockKeyhole size={14} strokeWidth={1.75} aria-hidden="true" />
          <span>
            {audioSources.original === 'cloud' || audioSources.edited === 'cloud' ? (
              <>
                <strong>Private cloud playback.</strong> Cloud tracks stream from your private
                project. Workspace details stay in this browser and are not synced to cloud
                metadata.
              </>
            ) : (
              <>
                <strong>Local-first listening.</strong> Audio stays in this browser unless you
                choose Save to cloud.
              </>
            )}
          </span>
        </p>
      </Reveal>

      <motion.div
        className="slots"
        variants={slotContainerVariants}
        initial="hidden"
        animate="visible"
      >
        <AudioFileSlot
          version="original"
          waveformService={originalService}
          source={audioSources.original}
          readOnly={readOnly}
          savedDescriptor={workspace?.originalMedia}
          onFileLoaded={(file) => onMediaChanged?.('original', file)}
          onFileRemoved={() => onMediaChanged?.('original', null)}
        />
        <AudioFileSlot
          version="edited"
          waveformService={editedService}
          source={audioSources.edited}
          readOnly={readOnly}
          savedDescriptor={workspace?.editedMedia}
          onFileLoaded={(file) => onMediaChanged?.('edited', file)}
          onFileRemoved={() => onMediaChanged?.('edited', null)}
        />
      </motion.div>

      <Reveal className="player-and-waveform" viewport={false}>
        <PlayerSurface />
        <ComparisonWaveform
          original={originalService}
          edited={editedService}
          layout={activeLayout}
        />
      </Reveal>

      <Reveal className="workspace__footnote" viewport duration={320}>
        <p>
          Workspace metadata is stored separately in this browser. Audio is uploaded only when you
          explicitly choose Save to cloud; a cloud copy does not sync workspace edits.
        </p>
        <p>
          Actual codec support depends on your browser and on the codec stored inside the file. AAC
          and M4A support varies by platform, and a supported extension is not a guarantee that the
          file will decode.
        </p>
      </Reveal>
    </section>
  );
}
