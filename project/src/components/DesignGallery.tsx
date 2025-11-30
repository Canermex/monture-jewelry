import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Loader, Eye, Gem, Calendar, Filter, Search, Grid3x3, List, Share2, Download, X, Sparkles, Code, ExternalLink, Settings } from 'lucide-react';
import type { StlFile } from '../lib/database.types';
import ModelCustomizer from './ModelCustomizer';
import IJewelViewer from './IJewelViewer';
import { iJewelService } from '../lib/iJewelService';

interface DesignSnapshot {
  id: string;
  stl_file_id: string;
  snapshot_image: string;
  metal_color: string;
  stone_configuration: any;
  notes: string;
  created_at: string;
  stl_file?: StlFile;
}

interface DesignGalleryProps {
  onSelectDesign?: (fileId: string) => void;
}

function DesignGallery({ onSelectDesign }: DesignGalleryProps) {
  const [snapshots, setSnapshots] = useState<DesignSnapshot[]>([]);
  const [filteredSnapshots, setFilteredSnapshots] = useState<DesignSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [metalFilter, setMetalFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedSnapshot, setSelectedSnapshot] = useState<DesignSnapshot | null>(null);
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [selectedFile, setSelectedFile] = useState<StlFile | null>(null);
  const [showIJewelModal, setShowIJewelModal] = useState(false);
  const [selectedIJewelFile, setSelectedIJewelFile] = useState<StlFile | null>(null);
  const [iJewelModelId, setIJewelModelId] = useState('');
  const [showEmbedCode, setShowEmbedCode] = useState(false);
  const [embedCode, setEmbedCode] = useState('');
  const [savingIJewel, setSavingIJewel] = useState(false);

  useEffect(() => {
    loadSnapshots();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchQuery, metalFilter, snapshots]);

  async function loadSnapshots() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('model_snapshots')
        .select(`
          *,
          stl_file:stl_files(*)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setSnapshots(data || []);
      setFilteredSnapshots(data || []);
    } catch (error) {
      console.error('Error loading snapshots:', error);
    } finally {
      setLoading(false);
    }
  }

  function applyFilters() {
    let filtered = [...snapshots];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(snapshot => {
        const modelNumber = snapshot.stl_file?.model_number?.toLowerCase() || '';
        const notes = snapshot.notes?.toLowerCase() || '';
        const metal = snapshot.metal_color?.toLowerCase() || '';
        return modelNumber.includes(query) || notes.includes(query) || metal.includes(query);
      });
    }

    if (metalFilter !== 'all') {
      filtered = filtered.filter(snapshot =>
        snapshot.metal_color?.toLowerCase().includes(metalFilter.toLowerCase())
      );
    }

    setFilteredSnapshots(filtered);
  }

  function openCustomizer(file: StlFile) {
    setSelectedFile(file);
    setShowCustomizer(true);
  }

  function shareDesign(snapshot: DesignSnapshot) {
    const shareUrl = `${window.location.origin}/design/${snapshot.id}`;
    navigator.clipboard.writeText(shareUrl);
    alert('Share link copied to clipboard!');
  }

  function openIJewelViewer(file: StlFile) {
    setSelectedIJewelFile(file);
    setIJewelModelId(file.ijewel_model_id || '');
    setShowIJewelModal(true);
  }

  async function saveIJewelModelId() {
    if (!selectedIJewelFile || !iJewelModelId.trim()) {
      alert('Please enter a valid iJewel Model ID');
      return;
    }

    try {
      setSavingIJewel(true);
      const driveUrl = iJewelService.generateShareableLink(iJewelModelId.trim());
      const embedCodeGenerated = iJewelService.generateEmbedCode(iJewelModelId.trim(), {
        showLogo: false,
        showCard: true
      });

      const { error } = await supabase
        .from('stl_files')
        .update({
          ijewel_model_id: iJewelModelId.trim(),
          ijewel_drive_url: driveUrl,
          ijewel_embed_code: embedCodeGenerated,
          ijewel_sync_status: 'synced',
          ijewel_last_synced_at: new Date().toISOString()
        })
        .eq('id', selectedIJewelFile.id);

      if (error) throw error;

      alert('iJewel Model ID saved successfully!');
      loadSnapshots();
      setShowIJewelModal(false);
    } catch (error) {
      console.error('Error saving iJewel Model ID:', error);
      alert('Failed to save iJewel Model ID');
    } finally {
      setSavingIJewel(false);
    }
  }

  function generateEmbedCodeForSnapshot(snapshot: DesignSnapshot) {
    if (snapshot.stl_file?.ijewel_model_id) {
      const code = iJewelService.generateEmbedCode(
        snapshot.stl_file.ijewel_model_id,
        { showLogo: false, showCard: true }
      );
      setEmbedCode(code);
      setShowEmbedCode(true);
    } else {
      alert('This design does not have an iJewel Model ID. Please set it up first.');
    }
  }

  function copyEmbedCode() {
    navigator.clipboard.writeText(embedCode);
    alert('Embed code copied to clipboard!');
  }

  function downloadSnapshot(snapshot: DesignSnapshot) {
    const link = document.createElement('a');
    link.href = snapshot.snapshot_image;
    link.download = `design-${snapshot.stl_file?.model_number || snapshot.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (showCustomizer && selectedFile) {
    return (
      <ModelCustomizer
        file={selectedFile}
        onClose={() => {
          setShowCustomizer(false);
          setSelectedFile(null);
          loadSnapshots();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-4xl font-bold text-slate-900 mb-2">Design Gallery</h1>
              <p className="text-slate-600">Browse and manage your jewelry design portfolio</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg transition-all ${
                  viewMode === 'grid'
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Grid3x3 className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-lg transition-all ${
                  viewMode === 'list'
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                <List className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg border border-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Search by model number, notes, or metal..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 border-2 border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>

              <div className="relative">
                <Filter className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                <select
                  value={metalFilter}
                  onChange={(e) => setMetalFilter(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 border-2 border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 transition-colors appearance-none bg-white cursor-pointer"
                >
                  <option value="all">All Metals</option>
                  <option value="yellow">Yellow Gold</option>
                  <option value="white">White Gold</option>
                  <option value="rose">Rose Gold</option>
                  <option value="platinum">Platinum</option>
                  <option value="silver">Silver</option>
                </select>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between text-sm">
              <p className="text-slate-600">
                Showing <span className="font-semibold text-slate-900">{filteredSnapshots.length}</span> of{' '}
                <span className="font-semibold text-slate-900">{snapshots.length}</span> designs
              </p>
            </div>
          </div>
        </div>

        {filteredSnapshots.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center border-2 border-dashed border-slate-300">
            <Gem className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-700 mb-2">No designs found</h3>
            <p className="text-slate-500">
              {searchQuery || metalFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'Start creating and saving design snapshots to build your portfolio'}
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSnapshots.map((snapshot) => (
              <div
                key={snapshot.id}
                className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all overflow-hidden border border-slate-200 group"
              >
                <div className="relative aspect-square bg-slate-900 overflow-hidden">
                  <img
                    src={snapshot.snapshot_image}
                    alt={`Design ${snapshot.stl_file?.model_number || ''}`}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="absolute bottom-4 left-4 right-4 flex gap-2">
                      {snapshot.stl_file && (
                        <>
                          <button
                            onClick={() => openCustomizer(snapshot.stl_file!)}
                            className="flex-1 px-3 py-2 bg-white/90 hover:bg-white text-slate-900 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-all"
                          >
                            <Eye className="w-4 h-4" />
                            View 3D
                          </button>
                          {snapshot.stl_file.ijewel_model_id && (
                            <button
                              onClick={() => openIJewelViewer(snapshot.stl_file!)}
                              className="px-3 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-all"
                              title="View in iJewel Premium"
                            >
                              <Sparkles className="w-4 h-4" />
                            </button>
                          )}
                        </>
                      )}
                      <button
                        onClick={() => shareDesign(snapshot)}
                        className="px-3 py-2 bg-blue-600/90 hover:bg-blue-600 text-white rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-all"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => downloadSnapshot(snapshot)}
                        className="px-3 py-2 bg-green-600/90 hover:bg-green-600 text-white rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-all"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900 text-lg">
                          {snapshot.stl_file?.model_number || 'Unknown Model'}
                        </h3>
                        {snapshot.stl_file?.ijewel_model_id && (
                          <span className="px-2 py-0.5 bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 text-xs font-semibold rounded-full flex items-center gap-1">
                            <Sparkles className="w-3 h-3" />
                            Premium
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600 mt-1">{snapshot.metal_color}</p>
                    </div>
                    {snapshot.stone_configuration && Array.isArray(snapshot.stone_configuration) && (
                      <div className="flex items-center gap-1 text-sm text-purple-600 bg-purple-50 px-2 py-1 rounded-full">
                        <Gem className="w-4 h-4" />
                        <span className="font-semibold">
                          {snapshot.stone_configuration.reduce((sum: number, g: any) => sum + (g.count || 0), 0)}
                        </span>
                      </div>
                    )}
                  </div>

                  {snapshot.notes && (
                    <p className="text-sm text-slate-600 mb-3 line-clamp-2">{snapshot.notes}</p>
                  )}

                  <div className="flex items-center gap-2 text-xs text-slate-500 pt-3 border-t border-slate-200">
                    <Calendar className="w-4 h-4" />
                    {new Date(snapshot.created_at).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-slate-200">
            <div className="divide-y divide-slate-200">
              {filteredSnapshots.map((snapshot) => (
                <div
                  key={snapshot.id}
                  className="flex items-center gap-6 p-6 hover:bg-slate-50 transition-colors"
                >
                  <div className="w-32 h-32 flex-shrink-0 rounded-lg overflow-hidden bg-slate-900 border-2 border-slate-200">
                    <img
                      src={snapshot.snapshot_image}
                      alt={`Design ${snapshot.stl_file?.model_number || ''}`}
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-slate-900 text-xl mb-2">
                      {snapshot.stl_file?.model_number || 'Unknown Model'}
                    </h3>
                    <div className="flex items-center gap-4 text-sm text-slate-600 mb-2">
                      <span className="font-medium">{snapshot.metal_color}</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(snapshot.created_at).toLocaleDateString()}
                      </span>
                      {snapshot.stone_configuration && Array.isArray(snapshot.stone_configuration) && (
                        <span className="flex items-center gap-1 text-purple-600">
                          <Gem className="w-4 h-4" />
                          {snapshot.stone_configuration.reduce((sum: number, g: any) => sum + (g.count || 0), 0)} stones
                        </span>
                      )}
                    </div>
                    {snapshot.notes && (
                      <p className="text-sm text-slate-600 line-clamp-2">{snapshot.notes}</p>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    {snapshot.stl_file && (
                      <>
                        <button
                          onClick={() => openCustomizer(snapshot.stl_file!)}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold flex items-center gap-2 transition-all"
                        >
                          <Eye className="w-4 h-4" />
                          View 3D
                        </button>
                        {snapshot.stl_file.ijewel_model_id && (
                          <button
                            onClick={() => openIJewelViewer(snapshot.stl_file!)}
                            className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold flex items-center gap-2 transition-all"
                          >
                            <Sparkles className="w-4 h-4" />
                            iJewel Premium
                          </button>
                        )}
                      </>
                    )}
                    <button
                      onClick={() => shareDesign(snapshot)}
                      className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-semibold flex items-center gap-2 transition-all"
                    >
                      <Share2 className="w-4 h-4" />
                      Share
                    </button>
                    <button
                      onClick={() => downloadSnapshot(snapshot)}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold flex items-center gap-2 transition-all"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showIJewelModal && selectedIJewelFile && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-r from-purple-100 to-pink-100 rounded-lg">
                  <Sparkles className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-slate-900">
                    iJewel Premium Viewer
                  </h2>
                  <p className="text-sm text-slate-600">{selectedIJewelFile.model_number}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowIJewelModal(false);
                  setIJewelModelId('');
                }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              {!selectedIJewelFile.ijewel_model_id ? (
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-8 border-2 border-purple-200">
                  <div className="flex items-start gap-4 mb-6">
                    <Settings className="w-8 h-8 text-purple-600 flex-shrink-0 mt-1" />
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 mb-2">
                        Setup iJewel Integration
                      </h3>
                      <p className="text-slate-700 mb-4">
                        To use the premium iJewel viewer, you need to upload your STL model to iJewel Drive and enter the Model ID here.
                      </p>
                      <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600 mb-6">
                        <li>Go to <a href="https://drive.ijewel3d.com" target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:underline">iJewel Drive</a></li>
                        <li>Upload your STL file (model number: {selectedIJewelFile.model_number})</li>
                        <li>Copy the Model ID from the uploaded file</li>
                        <li>Paste it below and click Save</li>
                      </ol>
                    </div>
                  </div>

                  <div className="bg-white rounded-lg p-6 border border-purple-200">
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      iJewel Model ID
                    </label>
                    <div className="flex gap-3">
                      <input
                        type="text"
                        value={iJewelModelId}
                        onChange={(e) => setIJewelModelId(e.target.value)}
                        placeholder="Enter Model ID (e.g., abc123-def456-ghi789)"
                        className="flex-1 px-4 py-3 border-2 border-slate-300 rounded-lg focus:outline-none focus:border-purple-500 transition-colors"
                      />
                      <button
                        onClick={saveIJewelModelId}
                        disabled={savingIJewel || !iJewelModelId.trim()}
                        className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-slate-300 disabled:to-slate-400 text-white rounded-lg font-semibold transition-all flex items-center gap-2"
                      >
                        {savingIJewel ? (
                          <>
                            <Loader className="w-5 h-5 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          'Save'
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center gap-3">
                    <ExternalLink className="w-5 h-5 text-purple-600" />
                    <a
                      href="https://drive.ijewel3d.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-purple-600 hover:text-purple-700 font-semibold hover:underline"
                    >
                      Open iJewel Drive
                    </a>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="bg-slate-900 rounded-xl overflow-hidden">
                    <IJewelViewer
                      modelId={selectedIJewelFile.ijewel_model_id}
                      height="600px"
                      showLogo={false}
                      showCard={true}
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
                    <div>
                      <p className="text-sm font-semibold text-slate-700">Model ID</p>
                      <p className="text-xs text-slate-600 font-mono">{selectedIJewelFile.ijewel_model_id}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => generateEmbedCodeForSnapshot({ stl_file: selectedIJewelFile } as any)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold flex items-center gap-2 transition-all"
                      >
                        <Code className="w-4 h-4" />
                        Get Embed Code
                      </button>
                      <a
                        href={selectedIJewelFile.ijewel_drive_url || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white rounded-lg font-semibold flex items-center gap-2 transition-all"
                      >
                        <ExternalLink className="w-4 h-4" />
                        Open in Drive
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showEmbedCode && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-2xl max-w-3xl w-full">
            <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Code className="w-6 h-6 text-blue-600" />
                <h2 className="text-2xl font-bold text-slate-900">Embed Code</h2>
              </div>
              <button
                onClick={() => setShowEmbedCode(false)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              <p className="text-sm text-slate-600 mb-4">
                Copy this code and paste it into your website to embed the iJewel 3D viewer:
              </p>
              <div className="relative">
                <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg overflow-x-auto text-sm font-mono">
                  {embedCode}
                </pre>
                <button
                  onClick={copyEmbedCode}
                  className="absolute top-2 right-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded font-semibold transition-colors"
                >
                  Copy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedSnapshot && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-6">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900">
                {selectedSnapshot.stl_file?.model_number || 'Design Details'}
              </h2>
              <button
                onClick={() => setSelectedSnapshot(null)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              <img
                src={selectedSnapshot.snapshot_image}
                alt="Design"
                className="w-full rounded-lg shadow-lg mb-6 bg-slate-900"
              />

              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-slate-700 mb-2">Metal</h3>
                  <p className="text-slate-900">{selectedSnapshot.metal_color}</p>
                </div>

                {selectedSnapshot.notes && (
                  <div>
                    <h3 className="font-semibold text-slate-700 mb-2">Notes</h3>
                    <p className="text-slate-900">{selectedSnapshot.notes}</p>
                  </div>
                )}

                {selectedSnapshot.stone_configuration && (
                  <div>
                    <h3 className="font-semibold text-slate-700 mb-2">Stone Configuration</h3>
                    <div className="space-y-2">
                      {Array.isArray(selectedSnapshot.stone_configuration) &&
                        selectedSnapshot.stone_configuration.map((group: any, index: number) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                            <span className="font-medium text-slate-900">{group.type}</span>
                            <span className="text-slate-600">
                              {group.count} × {group.shape} {group.stoneType}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="font-semibold text-slate-700 mb-2">Created</h3>
                  <p className="text-slate-900">
                    {new Date(selectedSnapshot.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DesignGallery;
