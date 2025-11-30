import { useEffect, useRef, useState } from 'react';
import { Loader, AlertCircle, ExternalLink } from 'lucide-react';
import { iJewelService, type IJewelMaterialConfig } from '../lib/iJewelService';

interface IJewelViewerProps {
  modelUrl?: string;
  modelId?: string;
  width?: string;
  height?: string;
  showLogo?: boolean;
  showCard?: boolean;
  materials?: IJewelMaterialConfig;
  onError?: (error: Error) => void;
  onLoad?: () => void;
  fallbackComponent?: React.ReactNode;
}

function IJewelViewer({
  modelUrl,
  modelId,
  width = '100%',
  height = '600px',
  showLogo = false,
  showCard = true,
  materials,
  onError,
  onLoad,
  fallbackComponent
}: IJewelViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [useIframe, setUseIframe] = useState(false);

  useEffect(() => {
    if (!modelUrl && !modelId) {
      const err = 'Either modelUrl or modelId must be provided';
      setError(err);
      setLoading(false);
      if (onError) {
        onError(new Error(err));
      }
      return;
    }

    if (modelId) {
      setUseIframe(true);
      setLoading(false);
      return;
    }

    initializeViewer();

    return () => {
      if (viewerRef.current && viewerRef.current.dispose) {
        viewerRef.current.dispose();
      }
    };
  }, [modelUrl, modelId, materials]);

  async function initializeViewer() {
    if (!containerRef.current || !modelUrl) return;

    try {
      setLoading(true);
      setError(null);

      await iJewelService.loadViewerScript();

      if (!iJewelService.isViewerAvailable()) {
        throw new Error('iJewel viewer SDK not available');
      }

      viewerRef.current = await iJewelService.initializeViewer(
        containerRef.current,
        modelUrl,
        {
          showLogo,
          showCard,
          materials
        }
      );

      if (onLoad) {
        onLoad();
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to initialize viewer';
      setError(errorMessage);
      if (onError) {
        onError(err instanceof Error ? err : new Error(errorMessage));
      }
    } finally {
      setLoading(false);
    }
  }

  if (error && fallbackComponent) {
    return <>{fallbackComponent}</>;
  }

  if (error) {
    return (
      <div
        className="flex flex-col items-center justify-center bg-slate-100 rounded-lg border-2 border-slate-300"
        style={{ width, height }}
      >
        <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
        <h3 className="text-lg font-semibold text-slate-900 mb-2">Viewer Error</h3>
        <p className="text-sm text-slate-600 max-w-md text-center px-4">{error}</p>
        {modelId && (
          <a
            href={iJewelService.generateShareableLink(modelId)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <ExternalLink className="w-4 h-4" />
            View in iJewel Drive
          </a>
        )}
      </div>
    );
  }

  if (useIframe && modelId) {
    const embedUrl = iJewelService.generateViewerUrl(modelId, true);

    return (
      <div className="relative" style={{ width, height }}>
        <iframe
          src={embedUrl}
          width="100%"
          height="100%"
          frameBorder="0"
          allowFullScreen
          className="rounded-lg shadow-lg"
          title="iJewel 3D Viewer"
        />
      </div>
    );
  }

  return (
    <div className="relative" style={{ width, height }}>
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-100 rounded-lg border-2 border-slate-300 z-10">
          <div className="flex flex-col items-center">
            <Loader className="w-10 h-10 animate-spin text-blue-600 mb-3" />
            <p className="text-sm text-slate-600">Loading iJewel 3D Viewer...</p>
          </div>
        </div>
      )}
      <div
        ref={containerRef}
        className="w-full h-full rounded-lg overflow-hidden bg-slate-900"
        style={{ minHeight: height }}
      />
    </div>
  );
}

export default IJewelViewer;
