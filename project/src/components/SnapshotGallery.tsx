import { useState, useEffect } from 'react';
import { Camera, Trash2, Save, X, Edit2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Snapshot {
  id: string;
  snapshot_image: string;
  metal_color: string;
  stone_configuration: any;
  notes: string | null;
  created_at: string;
}

interface SnapshotGalleryProps {
  stlFileId: string;
  onLoadConfiguration?: (metalColor: string, stoneConfig: any) => void;
  compact?: boolean;
}

export default function SnapshotGallery({ stlFileId, onLoadConfiguration, compact = false }: SnapshotGalleryProps) {
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNotes, setEditNotes] = useState('');

  useEffect(() => {
    loadSnapshots();
  }, [stlFileId]);

  async function loadSnapshots() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('model_snapshots')
        .select('*')
        .eq('stl_file_id', stlFileId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSnapshots(data || []);
    } catch (error) {
      console.error('Error loading snapshots:', error);
    } finally {
      setLoading(false);
    }
  }

  async function deleteSnapshot(id: string) {
    if (!confirm('Delete this snapshot?')) return;

    try {
      const { error } = await supabase
        .from('model_snapshots')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setSnapshots(snapshots.filter(s => s.id !== id));
    } catch (error) {
      console.error('Error deleting snapshot:', error);
      alert('Failed to delete snapshot');
    }
  }

  async function updateNotes(id: string) {
    try {
      const { error } = await supabase
        .from('model_snapshots')
        .update({ notes: editNotes, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw error;

      setSnapshots(snapshots.map(s =>
        s.id === id ? { ...s, notes: editNotes } : s
      ));
      setEditingId(null);
      setEditNotes('');
    } catch (error) {
      console.error('Error updating notes:', error);
      alert('Failed to update notes');
    }
  }

  function loadConfiguration(snapshot: Snapshot) {
    if (onLoadConfiguration) {
      onLoadConfiguration(snapshot.metal_color, snapshot.stone_configuration);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="text-slate-500">Loading snapshots...</div>
      </div>
    );
  }

  if (snapshots.length === 0) {
    return (
      <div className="text-center p-6 bg-slate-50 rounded-lg border-2 border-dashed border-slate-300">
        <Camera className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <p className="text-slate-500 font-medium">No snapshots yet</p>
        <p className="text-slate-400 text-sm mt-1">Take your first snapshot to save this configuration</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {!compact && (
        <h4 className="font-bold text-slate-900 flex items-center gap-2">
          <Camera className="w-4 h-4" />
          Saved Snapshots ({snapshots.length})
        </h4>
      )}

      {compact && (
        <div className="flex items-center justify-between">
          <h4 className="font-semibold text-slate-700 text-sm flex items-center gap-2">
            <Camera className="w-4 h-4" />
            Snapshots ({snapshots.length})
          </h4>
        </div>
      )}

      <div className={`grid ${compact ? 'grid-cols-4' : 'grid-cols-2'} gap-3 max-h-96 overflow-y-auto`}>
        {snapshots.map((snapshot) => (
          <div
            key={snapshot.id}
            className="bg-white rounded-lg border-2 border-slate-200 overflow-hidden hover:border-blue-400 transition-all shadow-sm hover:shadow-md"
          >
            <div
              className="relative cursor-pointer group"
              onClick={() => loadConfiguration(snapshot)}
            >
              <img
                src={snapshot.snapshot_image}
                alt="Snapshot"
                className={`w-full ${compact ? 'h-24' : 'h-32'} object-cover bg-slate-900`}
              />
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all flex items-center justify-center">
                <span className="text-white font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                  Load Config
                </span>
              </div>
            </div>

            <div className="p-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-slate-600">{snapshot.metal_color}</span>
                <span className="text-xs text-slate-400">
                  {new Date(snapshot.created_at).toLocaleDateString()}
                </span>
              </div>

              {editingId === snapshot.id ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Add notes..."
                    className="w-full px-2 py-1 text-xs border border-slate-300 rounded"
                    autoFocus
                  />
                  <div className="flex gap-1">
                    <button
                      onClick={() => updateNotes(snapshot.id)}
                      className="flex-1 px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600 flex items-center justify-center gap-1"
                    >
                      <Save className="w-3 h-3" />
                      Save
                    </button>
                    <button
                      onClick={() => {
                        setEditingId(null);
                        setEditNotes('');
                      }}
                      className="px-2 py-1 bg-slate-200 text-slate-600 text-xs rounded hover:bg-slate-300"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  {snapshot.notes && (
                    <p className="text-xs text-slate-600 italic">{snapshot.notes}</p>
                  )}
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        setEditingId(snapshot.id);
                        setEditNotes(snapshot.notes || '');
                      }}
                      className="flex-1 px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded hover:bg-slate-200 flex items-center justify-center gap-1"
                    >
                      <Edit2 className="w-3 h-3" />
                      Edit
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSnapshot(snapshot.id);
                      }}
                      className="px-2 py-1 bg-red-50 text-red-600 text-xs rounded hover:bg-red-100 flex items-center justify-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
