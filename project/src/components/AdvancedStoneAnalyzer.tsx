import { useState } from 'react';
import { Sparkles, AlertTriangle, CheckCircle, XCircle, Loader, Eye, Cpu, FileSearch } from 'lucide-react';
import { performMultiSourceAnalysis, type MultiSourceAnalysisResult } from '../lib/multiSourceAnalyzer';

interface AdvancedStoneAnalyzerProps {
  images: string[];
  description?: string;
  stlUrl?: string;
  modelNumber: string;
  onClose: () => void;
  onAnalysisComplete?: (result: MultiSourceAnalysisResult) => void;
}

export function AdvancedStoneAnalyzer({
  images,
  description,
  stlUrl,
  modelNumber,
  onClose,
  onAnalysisComplete,
}: AdvancedStoneAnalyzerProps) {
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<MultiSourceAnalysisResult | null>(null);
  const [currentStage, setCurrentStage] = useState('');

  async function runAnalysis() {
    setAnalyzing(true);
    setCurrentStage('Initializing multi-source analysis...');

    try {
      setCurrentStage('Parsing description data...');
      await new Promise(resolve => setTimeout(resolve, 500));

      setCurrentStage('Analyzing images with AI vision...');
      await new Promise(resolve => setTimeout(resolve, 500));

      if (stlUrl) {
        setCurrentStage('Analyzing STL geometry...');
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      setCurrentStage('Cross-validating all sources...');

      const analysisResult = await performMultiSourceAnalysis({
        images,
        description,
        stlUrl,
        modelNumber,
      });

      setResult(analysisResult);
      onAnalysisComplete?.(analysisResult);
    } catch (error) {
      console.error('Analysis failed:', error);
      alert(`Analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setAnalyzing(false);
      setCurrentStage('');
    }
  }

  function getConfidenceColor(confidence: number): string {
    if (confidence >= 90) return 'text-green-600';
    if (confidence >= 75) return 'text-yellow-600';
    return 'text-red-600';
  }

  function getConfidenceBadge(confidence: number): string {
    if (confidence >= 90) return 'bg-green-100 text-green-800';
    if (confidence >= 75) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-blue-600" />
            <div>
              <h2 className="text-xl font-bold text-gray-900">Advanced AI Stone Analysis</h2>
              <p className="text-sm text-gray-600">Multi-source verification with confidence scoring</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <XCircle className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          {!analyzing && !result && (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-blue-900 mb-2">Analysis Sources Available:</h3>
                <div className="space-y-2 text-sm text-blue-800">
                  <div className="flex items-center gap-2">
                    <FileSearch className="w-4 h-4" />
                    <span>Description: {description ? '✓ Available' : '✗ Not provided'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4" />
                    <span>Images: {images.length > 0 ? `✓ ${images.length} images` : '✗ None'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Cpu className="w-4 h-4" />
                    <span>STL Geometry: {stlUrl ? '✓ Available' : '✗ Not provided'}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold text-gray-900">How It Works:</h3>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">1.</span>
                    <span>Parses description using advanced regex patterns</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">2.</span>
                    <span>Analyzes images with Claude 3.5 Sonnet (most accurate AI)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">3.</span>
                    <span>Analyzes STL 3D geometry for physical mounting cavities</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">4.</span>
                    <span>Cross-validates all sources and calculates confidence scores</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">5.</span>
                    <span>Flags discrepancies and low-confidence items for review</span>
                  </li>
                </ul>
              </div>

              <button
                onClick={runAnalysis}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 font-semibold"
              >
                <Sparkles className="w-5 h-5" />
                Start Advanced Analysis
              </button>
            </div>
          )}

          {analyzing && (
            <div className="space-y-6">
              <div className="flex flex-col items-center justify-center py-8">
                <Loader className="w-12 h-12 text-blue-600 animate-spin mb-4" />
                <p className="text-gray-700 font-medium">{currentStage}</p>
                <p className="text-sm text-gray-500 mt-2">This may take 15-30 seconds...</p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" />
                    <span className="text-gray-700">Processing...</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {result && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-gray-900">Analysis Complete</h3>
                  <div className="flex items-center gap-2">
                    {result.overallConfidence >= 90 ? (
                      <CheckCircle className="w-6 h-6 text-green-600" />
                    ) : result.overallConfidence >= 75 ? (
                      <AlertTriangle className="w-6 h-6 text-yellow-600" />
                    ) : (
                      <XCircle className="w-6 h-6 text-red-600" />
                    )}
                    <span className={`text-3xl font-bold ${getConfidenceColor(result.overallConfidence)}`}>
                      {result.overallConfidence}%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="bg-white rounded-lg p-3">
                    <div className="text-2xl font-bold text-gray-900">{result.finalData.totalStones}</div>
                    <div className="text-xs text-gray-600">Total Stones</div>
                  </div>
                  <div className="bg-white rounded-lg p-3">
                    <div className="text-2xl font-bold text-gray-900">{result.finalData.stoneGroups.length}</div>
                    <div className="text-xs text-gray-600">Stone Groups</div>
                  </div>
                  <div className="bg-white rounded-lg p-3">
                    <div className="text-2xl font-bold text-gray-900">{result.processingTime}ms</div>
                    <div className="text-xs text-gray-600">Processing Time</div>
                  </div>
                </div>
              </div>

              {result.requiresManualReview && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-semibold text-red-900">Manual Review Required</h4>
                      <p className="text-sm text-red-700 mt-1">
                        Confidence is below 85% or significant discrepancies detected.
                        Please verify the data manually.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <h3 className="font-semibold text-gray-900">Data Sources:</h3>

                {result.sources.description && (
                  <div className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <FileSearch className="w-5 h-5 text-blue-600" />
                        <span className="font-medium text-gray-900">Description Parser</span>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getConfidenceBadge(result.sources.description.confidence * 100)}`}>
                        {(result.sources.description.confidence * 100).toFixed(0)}% confidence
                      </span>
                    </div>
                    <div className="text-sm text-gray-700">
                      <p>Total Stones: <strong>{result.sources.description.totalStones}</strong></p>
                      <p>Groups: {result.sources.description.parsed.stoneGroups.length}</p>
                    </div>
                  </div>
                )}

                {result.sources.images && (
                  <div className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Eye className="w-5 h-5 text-purple-600" />
                        <span className="font-medium text-gray-900">AI Vision Analysis</span>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getConfidenceBadge(result.sources.images.confidence * 100)}`}>
                        {(result.sources.images.confidence * 100).toFixed(0)}% confidence
                      </span>
                    </div>
                    <div className="text-sm text-gray-700">
                      <p>Total Stones: <strong>{result.sources.images.totalStones}</strong></p>
                      <p>Model: {result.sources.images.modelUsed}</p>
                      <p>Images Analyzed: {result.sources.images.imagesAnalyzed}</p>
                    </div>
                  </div>
                )}

                {result.sources.stlGeometry && (
                  <div className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Cpu className="w-5 h-5 text-green-600" />
                        <span className="font-medium text-gray-900">3D Geometry Analysis</span>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getConfidenceBadge(result.sources.stlGeometry.confidence * 100)}`}>
                        {(result.sources.stlGeometry.confidence * 100).toFixed(0)}% confidence
                      </span>
                    </div>
                    <div className="text-sm text-gray-700">
                      <p>Detected Cavities: <strong>{result.sources.stlGeometry.cavityCount}</strong></p>
                      <p>Volume: {result.sources.stlGeometry.volume.toFixed(2)} mm³</p>
                    </div>
                  </div>
                )}
              </div>

              {result.discrepancies.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-gray-900">Discrepancies Found:</h3>
                  {result.discrepancies.map((disc, idx) => (
                    <div
                      key={idx}
                      className={`border rounded-lg p-3 ${
                        disc.severity === 'high'
                          ? 'border-red-300 bg-red-50'
                          : disc.severity === 'medium'
                          ? 'border-yellow-300 bg-yellow-50'
                          : 'border-gray-300 bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <AlertTriangle
                          className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                            disc.severity === 'high'
                              ? 'text-red-600'
                              : disc.severity === 'medium'
                              ? 'text-yellow-600'
                              : 'text-gray-600'
                          }`}
                        />
                        <div className="flex-1 text-sm">
                          <p className="font-medium text-gray-900">{disc.field}</p>
                          <p className="text-gray-700 mt-1">{disc.explanation}</p>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                          disc.severity === 'high'
                            ? 'bg-red-200 text-red-800'
                            : disc.severity === 'medium'
                            ? 'bg-yellow-200 text-yellow-800'
                            : 'bg-gray-200 text-gray-800'
                        }`}>
                          {disc.severity}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {result.recommendations.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-semibold text-blue-900 mb-2">Recommendations:</h4>
                  <ul className="space-y-1 text-sm text-blue-800">
                    {result.recommendations.map((rec, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span>•</span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.warnings.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <h4 className="font-semibold text-yellow-900 mb-2">Warnings:</h4>
                  <ul className="space-y-1 text-sm text-yellow-800">
                    {result.warnings.map((warning, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span>⚠️</span>
                        <span>{warning}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setResult(null)}
                  className="flex-1 bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                >
                  Run Again
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  Apply Results
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
