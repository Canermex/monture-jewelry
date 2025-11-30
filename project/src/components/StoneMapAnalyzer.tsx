import { useState } from 'react';
import { Sparkles, Eye, MapPin, X, Loader } from 'lucide-react';

interface StoneMapAnalyzerProps {
  images: string[];
  modelNumber: string;
  onClose: () => void;
  onDetectionComplete?: (detectedStones: any[]) => void;
  onApply?: (analysisData: { stoneGroups: any[], extractedData: any }) => void;
}

interface DetectedStone {
  position: { x: number; y: number };
  shape: string;
  size: string;
  confidence: number;
}

function StoneMapAnalyzer({ images, modelNumber, onClose, onDetectionComplete, onApply }: StoneMapAnalyzerProps) {
  const [analyzing, setAnalyzing] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [detectedStones, setDetectedStones] = useState<DetectedStone[]>([]);
  const [analysis, setAnalysis] = useState<string>('');
  const [stoneGroups, setStoneGroups] = useState<any[]>([]);
  const [extractedData, setExtractedData] = useState<any>(null);

  async function analyzeImages() {
    setAnalyzing(true);
    setAnalysis('Analyzing all images with AI Vision...');
    setDetectedStones([]);

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-jewelry-images`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
        },
        cache: 'no-store',
        body: JSON.stringify({
          images: images,
          modelNumber: modelNumber
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Edge Function Error:', errorData);
        const errorMsg = errorData.details
          ? `${errorData.error}\n\nDetails: ${errorData.details}`
          : errorData.error || 'Analysis failed';
        throw new Error(errorMsg);
      }

      const result = await response.json();

      if (result.success && result.data) {
        const data = result.data;

        const reportParts = [];
        reportParts.push(`🔍 AI VISION ANALYSIS REPORT`);
        reportParts.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
        reportParts.push(`📊 Total Stones Detected: ${data.totalStones || 'Unknown'}`);
        reportParts.push(`🖼️  Images Analyzed: ${result.imagesAnalyzed}`);
        reportParts.push(``);

        if (data.stoneGroups && data.stoneGroups.length > 0) {
          reportParts.push(`💎 STONE BREAKDOWN:`);
          reportParts.push(``);
          data.stoneGroups.forEach((group: any, i: number) => {
            reportParts.push(`${i + 1}. ${group.type || 'Stone Group'}`);
            reportParts.push(`   Type: ${group.stoneType || 'Unknown'}`);
            reportParts.push(`   Shape: ${group.shape || 'Unknown'}`);
            reportParts.push(`   Quantity: ${group.count || 0}`);
            reportParts.push(`   Size: ${group.estimatedSize || 'Not specified'}`);
            reportParts.push(`   Position: ${group.position || 'Unknown'}`);
            reportParts.push(`   Confidence: ${((group.confidence || 0) * 100).toFixed(0)}%`);
            reportParts.push(``);
          });
        }

        if (data.settingStyle) {
          reportParts.push(`🔧 Setting Style: ${data.settingStyle}`);
          reportParts.push(``);
        }

        if (data.analysis) {
          reportParts.push(`📝 DETAILED ANALYSIS:`);
          reportParts.push(data.analysis);
          reportParts.push(``);
        }

        if (data.recommendations && data.recommendations.length > 0) {
          reportParts.push(`💡 RECOMMENDATIONS:`);
          data.recommendations.forEach((rec: string, i: number) => {
            reportParts.push(`${i + 1}. ${rec}`);
          });
          reportParts.push(``);
        }

        if (data.warnings && data.warnings.length > 0) {
          reportParts.push(`⚠️  WARNINGS:`);
          data.warnings.forEach((warn: string, i: number) => {
            reportParts.push(`${i + 1}. ${warn}`);
          });
        }

        setAnalysis(reportParts.join('\n'));

        const stones: DetectedStone[] = [];
        if (data.stoneGroups) {
          data.stoneGroups.forEach((group: any) => {
            const isCenter = group.type?.toLowerCase().includes('center');
            const count = Math.min(group.count || 0, isCenter ? 5 : 100);

            for (let i = 0; i < count; i++) {
              if (isCenter) {
                stones.push({
                  position: { x: 50 + (Math.random() - 0.5) * 5, y: 45 + (Math.random() - 0.5) * 5 },
                  shape: group.shape || 'ROUND',
                  size: group.estimatedSize || 'Unknown',
                  confidence: group.confidence || 0.8
                });
              } else {
                const angle = (i / count) * Math.PI * 2;
                const radius = 20 + Math.random() * 20;
                stones.push({
                  position: {
                    x: 50 + Math.cos(angle) * radius,
                    y: 45 + Math.sin(angle) * radius
                  },
                  shape: group.shape || 'ROUND',
                  size: group.estimatedSize || 'Unknown',
                  confidence: group.confidence || 0.7
                });
              }
            }
          });
        }

        setDetectedStones(stones);
        setStoneGroups(data.stoneGroups || []);
        setExtractedData(data.extractedData || null);

        if (onDetectionComplete) {
          onDetectionComplete(data.stoneGroups);
        }
      } else {
        throw new Error('Invalid response from AI analysis');
      }

    } catch (error) {
      console.error('Error analyzing images:', error);
      setAnalysis(`❌ Error analyzing images:\n\n${error instanceof Error ? error.message : 'Unknown error'}\n\nPlease try again or check your images.`);
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-90 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-slate-200 p-6 flex items-center justify-between z-10">
          <div className="flex items-center space-x-3">
            <Eye className="w-6 h-6 text-blue-600" />
            <div>
              <h2 className="text-xl font-bold text-slate-900">AI Stone Detection & Mapping</h2>
              <p className="text-sm text-slate-600">{modelNumber}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-6 h-6 text-slate-600" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Action Button */}
          {!analysis && (
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-300 rounded-lg p-6">
              <div className="flex items-start space-x-4">
                <Sparkles className="w-8 h-8 text-blue-600 flex-shrink-0 mt-1" />
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-blue-900 mb-2">
                    AI-Powered Stone Analysis
                  </h3>
                  <p className="text-sm text-blue-800 mb-4">
                    Our AI will analyze your jewelry images to:
                  </p>
                  <ul className="text-sm text-blue-800 space-y-2 mb-4">
                    <li>✓ Count all stones automatically</li>
                    <li>✓ Detect stone shapes and sizes</li>
                    <li>✓ Map stone positions and settings</li>
                    <li>✓ Identify setting patterns (pave, channel, prong, etc.)</li>
                    <li>✓ Provide accuracy recommendations</li>
                  </ul>
                  <button
                    onClick={analyzeImages}
                    disabled={analyzing}
                    className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    {analyzing ? (
                      <>
                        <Loader className="w-5 h-5 animate-spin" />
                        <span>Analyzing Images...</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-5 h-5" />
                        <span>Start AI Analysis</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Image Preview - LARGER */}
          <div className="border-2 border-slate-300 rounded-xl overflow-hidden shadow-lg">
            <div className="relative bg-gradient-to-br from-slate-50 to-slate-100">
              <img
                src={images[currentImageIndex]}
                alt={`Analysis ${currentImageIndex + 1}`}
                className="w-full h-auto max-h-[600px] object-contain"
              />

              {/* Stone position markers */}
              {detectedStones.length > 0 && (
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  {detectedStones.map((stone, index) => (
                    <g key={index}>
                      <circle
                        cx={stone.position.x}
                        cy={stone.position.y}
                        r={stone.shape === 'OVAL' ? 2 : 0.5}
                        fill={stone.shape === 'OVAL' ? 'rgba(59, 130, 246, 0.5)' : 'rgba(34, 197, 94, 0.5)'}
                        stroke={stone.shape === 'OVAL' ? '#3b82f6' : '#22c55e'}
                        strokeWidth="0.2"
                      />
                      {stone.shape === 'OVAL' && (
                        <text
                          x={stone.position.x}
                          y={stone.position.y + 5}
                          fontSize="2"
                          fill="#1e40af"
                          textAnchor="middle"
                          fontWeight="bold"
                        >
                          CENTER
                        </text>
                      )}
                    </g>
                  ))}
                </svg>
              )}
            </div>

            {/* Image Navigation */}
            {images.length > 1 && (
              <div className="p-4 bg-slate-50 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">
                    Image {currentImageIndex + 1} of {images.length}
                  </span>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setCurrentImageIndex(Math.max(0, currentImageIndex - 1))}
                      disabled={currentImageIndex === 0}
                      className="px-3 py-1 bg-white border border-slate-300 rounded hover:bg-slate-50 disabled:opacity-50 text-sm"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setCurrentImageIndex(Math.min(images.length - 1, currentImageIndex + 1))}
                      disabled={currentImageIndex === images.length - 1}
                      className="px-3 py-1 bg-white border border-slate-300 rounded hover:bg-slate-50 disabled:opacity-50 text-sm"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Analysis Results */}
          {analysis && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-6">
              <div className="flex items-center space-x-2 mb-4">
                <MapPin className="w-5 h-5 text-slate-600" />
                <h3 className="font-bold text-slate-900">Analysis Results</h3>
              </div>
              <pre className="text-sm text-slate-700 whitespace-pre-wrap font-mono bg-white p-4 rounded border border-slate-200">
                {analysis}
              </pre>
            </div>
          )}

          {/* Legend */}
          {detectedStones.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 mb-3">Stone Map Legend:</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 rounded-full bg-blue-500 border-2 border-blue-700"></div>
                  <span className="text-blue-900">Center Stone (Large markers)</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-green-500 border border-green-700"></div>
                  <span className="text-blue-900">Accent Stones (Small markers)</span>
                </div>
              </div>
              <p className="text-xs text-blue-700 mt-3">
                Note: Stone positions are approximated based on AI vision analysis.
                Actual positions may vary slightly.
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="sticky bottom-0 bg-white border-t border-slate-200 p-6">
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="flex-1 px-6 py-3 border-2 border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
            >
              Close
            </button>
            {detectedStones.length > 0 && (
              <>
                <button
                  onClick={() => {
                    onClose();
                  }}
                  className="flex-1 px-6 py-3 border-2 border-red-300 text-red-700 rounded-lg hover:bg-red-50 transition-colors font-medium"
                >
                  Reject Analysis
                </button>
                <button
                  onClick={() => {
                    if (onApply && stoneGroups.length > 0) {
                      onApply({ stoneGroups, extractedData });
                    }
                    onClose();
                  }}
                  className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                >
                  ✓ Accept & Apply to Form
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default StoneMapAnalyzer;
