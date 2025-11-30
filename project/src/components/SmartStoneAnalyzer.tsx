import { useState, useEffect } from 'react';
import { Eye, CheckCircle, AlertCircle, RefreshCw, X, Sparkles, Loader } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { StlStoneRequirement } from '../lib/database.types';

interface SmartStoneAnalyzerProps {
  stlFileId: string;
  modelNumber: string;
  images: string[];
  onClose: () => void;
  onApply?: (analysisData: { stoneGroups: any[], extractedData: any }) => void;
}

interface StoneGroup {
  type: string;
  stoneType: string;
  shape: string;
  count: number;
  estimatedSize: string;
  position: string;
  confidence: number;
  notes: string;
}

export function SmartStoneAnalyzer({
  stlFileId,
  modelNumber,
  images,
  onClose,
  onApply
}: SmartStoneAnalyzerProps) {
  const [loading, setLoading] = useState(true);
  const [existingRequirements, setExistingRequirements] = useState<StlStoneRequirement[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisReport, setAnalysisReport] = useState('');
  const [stoneGroups, setStoneGroups] = useState<StoneGroup[]>([]);
  const [extractedData, setExtractedData] = useState<any>(null);

  useEffect(() => {
    loadExistingRequirements();
  }, [stlFileId]);

  async function loadExistingRequirements() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('stl_stone_requirements')
        .select('*')
        .eq('stl_file_id', stlFileId)
        .order('shape', { ascending: true });

      if (error) throw error;
      setExistingRequirements(data || []);
    } catch (error) {
      console.error('Error loading requirements:', error);
    } finally {
      setLoading(false);
    }
  }

  async function runAIAnalysis() {
    setAnalyzing(true);
    setAnalysisReport('Analyzing images with AI Vision...');

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-jewelry-images`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          images: images,
          modelNumber: modelNumber
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Analysis failed');
      }

      const result = await response.json();

      if (result.success && result.data) {
        const data = result.data;

        const reportParts = [];
        reportParts.push(`🔍 AI VISION ANALYSIS REPORT`);
        reportParts.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
        reportParts.push(`📊 Total Stones: ${data.totalStones || 'Unknown'}`);
        reportParts.push(`🖼️  Images Analyzed: ${result.imagesAnalyzed}`);
        reportParts.push(``);

        if (data.stoneGroups && data.stoneGroups.length > 0) {
          reportParts.push(`💎 STONE BREAKDOWN:`);
          reportParts.push(``);
          data.stoneGroups.forEach((group: any, i: number) => {
            reportParts.push(`${i + 1}. ${group.type || 'Stone Group'}`);
            reportParts.push(`   Shape: ${group.shape || 'Unknown'}`);
            reportParts.push(`   Quantity: ${group.count || 0}`);
            reportParts.push(`   Size: ${group.estimatedSize || 'Not specified'}`);
            reportParts.push(`   Position: ${group.position || 'Unknown'}`);
            reportParts.push(``);
          });
        }

        setAnalysisReport(reportParts.join('\n'));
        setStoneGroups(data.stoneGroups || []);
        setExtractedData(data);
      } else {
        throw new Error('Invalid response from AI');
      }
    } catch (error) {
      console.error('Analysis failed:', error);
      alert(`Analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleApply() {
    if (onApply && stoneGroups.length > 0) {
      try {
        await onApply({ stoneGroups, extractedData });
      } catch (error) {
        console.error('Error applying analysis:', error);
        alert(`Failed to apply analysis: ${error instanceof Error ? error.message : 'Unknown error'}`);
        return;
      }
    }
    onClose();
  }

  const totalExisting = existingRequirements.reduce((sum, req) => {
    const qty = Number(req.quantity);
    return sum + (isNaN(qty) ? 0 : qty);
  }, 0);
  const hasExistingData = existingRequirements.length > 0;

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-75 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl p-8 shadow-2xl border-2 border-slate-300">
          <Loader className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
          <p className="mt-4 text-gray-600">Loading stone data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border-2 border-slate-300">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 flex items-center justify-between sticky top-0 z-10 rounded-t-2xl shadow-lg">
          <div className="flex items-center gap-3">
            <Eye className="w-6 h-6 text-white" />
            <div>
              <h2 className="text-xl font-bold text-white">Stone Analysis</h2>
              <p className="text-sm text-blue-100">Model: {modelNumber}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-blue-700 p-2 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          {hasExistingData && !analyzing && !analysisReport && (
            <div className="space-y-6">
              <div className="bg-green-50 border-2 border-green-300 rounded-lg p-6">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-green-900 mb-2">
                      Stone Requirements Already Defined
                    </h3>
                    <p className="text-green-800 mb-4">
                      This model already has {existingRequirements.length} stone requirement{existingRequirements.length !== 1 ? 's' : ''} defined ({totalExisting} total stones).
                      AI analysis is not needed unless you want to re-analyze.
                    </p>

                    <div className="bg-white rounded-lg border-2 border-green-200 p-4 space-y-3">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-bold text-gray-700 uppercase tracking-wide">
                          Stone Requirements
                        </span>
                        <span className="bg-green-600 text-white px-3 py-1 rounded-full text-xs font-bold">
                          {totalExisting} Total
                        </span>
                      </div>

                      {existingRequirements.map((req, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg border border-gray-200"
                        >
                          <div className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-lg">
                            {req.quantity}
                          </div>
                          <div className="flex-1">
                            <div className="font-bold text-gray-900 text-lg capitalize">
                              {req.shape?.toLowerCase() || 'Unknown Shape'}
                            </div>
                            <div className="text-sm text-gray-600">
                              {req.size || 'Size not specified'}
                              {req.position && ` • ${req.position}`}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm text-yellow-800 font-semibold mb-2">
                      Why re-analyze?
                    </p>
                    <ul className="text-sm text-yellow-700 space-y-1 list-disc list-inside">
                      <li>Current data may be incorrect or incomplete</li>
                      <li>You want AI to verify the stone count from images</li>
                      <li>You need additional analysis details</li>
                    </ul>
                    <p className="text-xs text-yellow-600 mt-2 italic">
                      Note: AI analysis may give different results each time and costs money per run.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-semibold"
                >
                  Keep Existing Data
                </button>
                <button
                  onClick={runAIAnalysis}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all shadow-lg font-semibold flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-5 h-5" />
                  Run AI Analysis Anyway
                </button>
              </div>
            </div>
          )}

          {!hasExistingData && !analyzing && !analysisReport && (
            <div className="space-y-6">
              <div className="bg-blue-50 border-2 border-blue-300 rounded-lg p-6">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="text-lg font-bold text-blue-900 mb-2">
                      No Stone Requirements Found
                    </h3>
                    <p className="text-blue-800 mb-4">
                      This model doesn't have stone requirements defined yet.
                      AI analysis can detect stones from the images.
                    </p>
                    <p className="text-sm text-blue-700">
                      {images.length} image{images.length !== 1 ? 's' : ''} available for analysis
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={runAIAnalysis}
                className="w-full px-6 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all shadow-lg font-bold flex items-center justify-center gap-2"
              >
                <Sparkles className="w-6 h-6" />
                Start AI Analysis
              </button>
            </div>
          )}

          {analyzing && (
            <div className="space-y-4">
              <div className="flex items-center justify-center py-8">
                <Loader className="w-12 h-12 animate-spin text-blue-600" />
              </div>
              <p className="text-center text-gray-600 font-medium">
                {analysisReport || 'Analyzing images...'}
              </p>
            </div>
          )}

          {analysisReport && !analyzing && (
            <div className="space-y-6">
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <pre className="text-sm text-gray-800 whitespace-pre-wrap font-mono">
                  {analysisReport}
                </pre>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleApply}
                  disabled={stoneGroups.length === 0}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-5 h-5" />
                  Apply Analysis Results
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
