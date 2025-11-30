import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Loader, Gem, Share2, Download, Eye, EyeOff } from 'lucide-react';
import EnhancedStlViewer from './EnhancedStlViewer';
import * as THREE from 'three';

interface PublicDesignViewProps {
  snapshotId: string;
  embedded?: boolean;
}

interface DesignSnapshot {
  id: string;
  stl_file_id: string;
  snapshot_image: string;
  metal_color: string;
  stone_configuration: any;
  notes: string;
  created_at: string;
  stl_file?: {
    id: string;
    model_number: string;
    description: string;
    stl_file_url: string;
    main_stone_shape: string;
    main_stone_count: number;
    main_stone_size: string;
  };
}

function PublicDesignView({ snapshotId, embedded = false }: PublicDesignViewProps) {
  const [snapshot, setSnapshot] = useState<DesignSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [show3D, setShow3D] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadSnapshot();
  }, [snapshotId]);

  async function loadSnapshot() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('model_snapshots')
        .select(`
          *,
          stl_file:stl_files(
            id,
            model_number,
            description,
            stl_file_url,
            main_stone_shape,
            main_stone_count,
            main_stone_size
          )
        `)
        .eq('id', snapshotId)
        .single();

      if (error) throw error;

      if (!data) {
        setError('Design not found');
        return;
      }

      setSnapshot(data);
    } catch (error: any) {
      console.error('Error loading snapshot:', error);
      setError(error.message || 'Failed to load design');
    } finally {
      setLoading(false);
    }
  }

  function shareDesign() {
    const shareUrl = `${window.location.origin}/design/${snapshotId}`;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function downloadSnapshot() {
    if (!snapshot) return;
    const link = document.createElement('a');
    link.href = snapshot.snapshot_image;
    link.download = `design-${snapshot.stl_file?.model_number || snapshot.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function getTotalStones(): number {
    if (!snapshot?.stone_configuration || !Array.isArray(snapshot.stone_configuration)) {
      return 0;
    }
    return snapshot.stone_configuration.reduce((sum: number, group: any) => {
      const count = Number(group.count);
      return sum + (isNaN(count) ? 0 : count);
    }, 0);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-black">
        <div className="text-center">
          <Loader className="w-12 h-12 animate-spin text-blue-400 mx-auto mb-4" />
          <p className="text-slate-300 font-medium">Loading design...</p>
        </div>
      </div>
    );
  }

  if (error || !snapshot) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-black">
        <div className="text-center max-w-md">
          <Gem className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-200 mb-2">Design Not Found</h2>
          <p className="text-slate-400">{error || 'This design may have been removed or is no longer available'}</p>
        </div>
      </div>
    );
  }

  const totalStones = getTotalStones();

  return (
    <div className={`${embedded ? '' : 'min-h-screen'} bg-gradient-to-br from-slate-900 via-slate-800 to-black`}>
      <div className="max-w-7xl mx-auto p-6">
        {!embedded && (
          <div className="mb-8 text-center">
            <h1 className="text-4xl font-bold text-white mb-2">
              {snapshot.stl_file?.model_number || 'Jewelry Design'}
            </h1>
            <p className="text-slate-400">Professional 3D jewelry visualization</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 border border-slate-700 shadow-2xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-white">
                  {show3D ? 'Interactive 3D View' : 'Design Preview'}
                </h2>
                {snapshot.stl_file?.stl_file_url && (
                  <button
                    onClick={() => setShow3D(!show3D)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold flex items-center gap-2 transition-all"
                  >
                    {show3D ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    {show3D ? 'Show Image' : 'View 3D'}
                  </button>
                )}
              </div>

              <div className="aspect-square bg-black rounded-xl overflow-hidden">
                {show3D && snapshot.stl_file?.stl_file_url ? (
                  <EnhancedStlViewer
                    stlUrl={snapshot.stl_file.stl_file_url}
                    metalColor={getMetalHexColor(snapshot.metal_color)}
                    metalType={snapshot.metal_color}
                    environmentPreset="studio"
                  />
                ) : (
                  <img
                    src={snapshot.snapshot_image}
                    alt={`Design ${snapshot.stl_file?.model_number || ''}`}
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
            </div>

            <div className="flex gap-3 mt-4">
              <button
                onClick={shareDesign}
                className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-all shadow-lg"
              >
                <Share2 className="w-5 h-5" />
                {copied ? 'Link Copied!' : 'Share Design'}
              </button>
              <button
                onClick={downloadSnapshot}
                className="flex-1 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-all shadow-lg"
              >
                <Download className="w-5 h-5" />
                Download
              </button>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 border border-slate-700 shadow-xl">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                <Gem className="w-5 h-5 text-blue-400" />
                Design Details
              </h3>

              <div className="space-y-4">
                <div>
                  <p className="text-slate-400 text-sm mb-1">Model Number</p>
                  <p className="text-white font-semibold text-lg">
                    {snapshot.stl_file?.model_number || 'N/A'}
                  </p>
                </div>

                <div className="border-t border-slate-700 pt-4">
                  <p className="text-slate-400 text-sm mb-1">Metal Type</p>
                  <p className="text-white font-semibold">{snapshot.metal_color}</p>
                </div>

                {totalStones > 0 && (
                  <div className="border-t border-slate-700 pt-4">
                    <p className="text-slate-400 text-sm mb-1">Total Stones</p>
                    <p className="text-white font-semibold">{totalStones}</p>
                  </div>
                )}

                {snapshot.stl_file?.main_stone_shape && (
                  <div className="border-t border-slate-700 pt-4">
                    <p className="text-slate-400 text-sm mb-1">Main Stone</p>
                    <p className="text-white font-semibold">
                      {snapshot.stl_file.main_stone_count || 1} × {snapshot.stl_file.main_stone_shape}
                      {snapshot.stl_file.main_stone_size && ` (${snapshot.stl_file.main_stone_size})`}
                    </p>
                  </div>
                )}

                {snapshot.stl_file?.description && (
                  <div className="border-t border-slate-700 pt-4">
                    <p className="text-slate-400 text-sm mb-1">Description</p>
                    <p className="text-slate-300 text-sm">{snapshot.stl_file.description}</p>
                  </div>
                )}

                {snapshot.notes && (
                  <div className="border-t border-slate-700 pt-4">
                    <p className="text-slate-400 text-sm mb-1">Notes</p>
                    <p className="text-slate-300 text-sm">{snapshot.notes}</p>
                  </div>
                )}
              </div>
            </div>

            {snapshot.stone_configuration && Array.isArray(snapshot.stone_configuration) && snapshot.stone_configuration.length > 0 && (
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 border border-slate-700 shadow-xl">
                <h3 className="text-lg font-bold text-white mb-4">Stone Configuration</h3>
                <div className="space-y-3">
                  {snapshot.stone_configuration.map((group: any, index: number) => (
                    <div
                      key={index}
                      className="bg-slate-700/50 rounded-lg p-4 border border-slate-600"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-white">{group.type}</span>
                        <span className="text-blue-400 font-semibold">{Number(group.count) || 0}</span>
                      </div>
                      <div className="text-sm text-slate-300">
                        <p>{group.shape} • {group.stoneType}</p>
                        {group.estimatedSize && <p>Size: {group.estimatedSize}</p>}
                        {group.position && <p>Position: {group.position}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-gradient-to-r from-blue-900/50 to-purple-900/50 rounded-2xl p-6 border border-blue-700/50">
              <h3 className="text-white font-semibold mb-2">Interested in this design?</h3>
              <p className="text-blue-200 text-sm mb-4">
                Contact us to discuss customization options and pricing
              </p>
              <button className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg font-semibold transition-all shadow-lg">
                Contact Designer
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function getMetalHexColor(metalName: string): string {
  const colors: Record<string, string> = {
    'Yellow Gold': '#FFD700',
    'White Gold': '#E5E4E2',
    'Rose Gold': '#B76E79',
    'Platinum': '#E5E4E2',
    'Silver': '#C0C0C0',
  };
  return colors[metalName] || '#FFD700';
}

export default PublicDesignView;
