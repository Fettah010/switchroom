import { EyeOff, ShieldCheck } from 'lucide-react';
import { useWorkspace } from '../../hooks/useWorkspace';
import { useCloudProjects } from '../cloud/useCloudProjects';
import { ComparisonWorkspace } from '../comparison/ComparisonWorkspace';

export function ClientPreview() {
  const { activeWorkspace, audioSources, exitPreview } = useWorkspace();
  const { cloudPlaybackSources } = useCloudProjects();

  if (!activeWorkspace) {
    return null;
  }

  return (
    <div className="client-preview" role="region" aria-label="Client preview">
      <div className="client-preview__banner">
        <div className="client-preview__banner-content">
          <ShieldCheck size={18} className="client-preview__banner-icon" aria-hidden="true" />
          <div>
            <p className="client-preview__banner-title">Preview — this view has not been shared</p>
            <p className="client-preview__banner-subtitle">
              {audioSources.original === 'cloud' || audioSources.edited === 'cloud'
                ? 'This view has not been shared. Audio streams from your private cloud project.'
                : 'No URL or cloud project was created. Audio stays in this browser tab.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          className="client-preview__exit-btn"
          onClick={exitPreview}
          aria-label="Exit preview"
        >
          <EyeOff size={15} aria-hidden="true" />
          <span>Exit preview</span>
        </button>
      </div>

      <div className="client-preview__content">
        <ComparisonWorkspace
          workspace={activeWorkspace}
          layout={activeWorkspace.presentationLayout}
          readOnly={true}
          audioSources={audioSources}
          cloudPlaybackSources={
            cloudPlaybackSources?.workspaceId === activeWorkspace.id ? cloudPlaybackSources : null
          }
        />
      </div>
    </div>
  );
}
