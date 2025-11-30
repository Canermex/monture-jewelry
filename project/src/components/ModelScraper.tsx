import { useState } from 'react';
import { Download, Search, TrendingUp, ExternalLink, AlertCircle, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface ScrapedModel {
  model_number?: string;
  description?: string;
  foto1_url?: string;
  foto2_url?: string;
  foto3_url?: string;
  stl_file_url?: string;
  main_stone_shape?: string;
  main_stone_count?: number;
  main_stone_size?: string;
  stone_requirements?: Array<{
    stone_type: string;
    shape: string;
    quantity: number;
    size?: string;
    position?: string;
    approx_ct?: number;
  }>;
}

export default function ModelScraper() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScrapedModel | null>(null);
  const [error, setError] = useState('');
  const [debugInfo, setDebugInfo] = useState<any>(null);

  async function handleScrape() {
    if (!url) {
      setError('Please enter a CGTrader URL');
      return;
    }

    if (!url.includes('cgtrader.com')) {
      setError('Please enter a valid CGTrader URL');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('analyze-stl-url', {
        body: { url }
      });

      if (fnError) throw fnError;

      if (data.success) {
        setResult(data.data);
        setDebugInfo(data.debug);
        setUrl('');
      } else {
        throw new Error(data.error || 'Scraping failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to scrape model');
    } finally {
      setLoading(false);
    }
  }

  const exampleUrl = 'https://www.cgtrader.com/3d-print-models/jewelry/rings/cocktail-ring-6fe14ab0-4bad-40bc-8f36-b721a265964f';

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">CGTrader Model Scraper</h2>
            <p className="text-slate-600 mt-1">Extract jewelry model information from CGTrader</p>
          </div>
          <Download className="w-8 h-8 text-blue-600" />
        </div>

        {/* URL Input */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              CGTrader URL
            </label>
            <div className="flex space-x-2">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleScrape()}
                placeholder="https://www.cgtrader.com/3d-print-models/jewelry/..."
                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={loading}
              />
              <button
                onClick={handleScrape}
                disabled={loading || !url}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Scraping...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>Scrape</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Example URL */}
          <button
            onClick={() => setUrl(exampleUrl)}
            className="text-sm text-blue-600 hover:text-blue-800 flex items-center space-x-1"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Use example URL</span>
          </button>
        </div>

        {/* Info Box */}
        <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 mb-2 flex items-center space-x-2">
            <TrendingUp className="w-4 h-4" />
            <span>What gets extracted?</span>
          </h3>
          <ul className="text-sm text-blue-800 space-y-1 ml-6">
            <li>• Model information and images</li>
            <li>• AI-powered stone analysis</li>
            <li>• Main stone details (shape, size, carat)</li>
            <li>• Complete stone requirements breakdown</li>
            <li>• Band dimensions and specifications</li>
          </ul>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <p className="text-red-800">{error}</p>
          </div>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-slate-900">Scraped Model</h3>
            <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
              Success
            </span>
          </div>

          <div className="space-y-4">
            {/* Basic Info */}
            <div>
              <h4 className="text-2xl font-bold text-slate-900 mb-2">{result.model_number || 'Model'}</h4>
              {result.description && (
                <p className="text-slate-700 text-sm">{result.description}</p>
              )}
            </div>

            {/* Main Stone Info */}
            {result.main_stone_shape && (
              <div className="bg-blue-50 rounded-lg p-4">
                <h5 className="font-semibold text-slate-900 mb-2">Main Stone</h5>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {result.main_stone_shape && (
                    <div>
                      <p className="text-xs text-slate-600">Shape</p>
                      <p className="font-medium">{result.main_stone_shape}</p>
                    </div>
                  )}
                  {result.main_stone_count && (
                    <div>
                      <p className="text-xs text-slate-600">Count</p>
                      <p className="font-medium">{result.main_stone_count}</p>
                    </div>
                  )}
                  {result.main_stone_size && (
                    <div>
                      <p className="text-xs text-slate-600">Size</p>
                      <p className="font-medium">{result.main_stone_size}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Stone Requirements */}
            {result.stone_requirements && result.stone_requirements.length > 0 && (
              <div>
                <h5 className="font-semibold text-slate-900 mb-2">Stone Requirements</h5>
                <div className="space-y-2">
                  {result.stone_requirements.map((req, i) => (
                    <div key={i} className="bg-slate-50 rounded-lg p-3 grid grid-cols-2 md:grid-cols-6 gap-2 text-sm">
                      <div>
                        <p className="text-xs text-slate-600">Type</p>
                        <p className="font-medium">{req.stone_type}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Shape</p>
                        <p className="font-medium">{req.shape}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600">Quantity</p>
                        <p className="font-medium">{req.quantity}</p>
                      </div>
                      {req.size && (
                        <div>
                          <p className="text-xs text-slate-600">Size</p>
                          <p className="font-medium">{req.size}</p>
                        </div>
                      )}
                      {req.position && (
                        <div>
                          <p className="text-xs text-slate-600">Position</p>
                          <p className="font-medium">{req.position}</p>
                        </div>
                      )}
                      {req.approx_ct && (
                        <div>
                          <p className="text-xs text-slate-600">Carats</p>
                          <p className="font-medium">{req.approx_ct}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Images */}
            {debugInfo?.allImages && debugInfo.allImages.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h5 className="font-semibold text-slate-900">
                    Images Found: {debugInfo.imageCount}
                  </h5>
                  <div className="flex items-center space-x-2">
                    {debugInfo.aiUsed && (
                      <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full font-medium">
                        AI Analyzed
                      </span>
                    )}
                    {debugInfo.hasApiKey && (
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full font-medium">
                        Vision Enabled
                      </span>
                    )}
                  </div>
                </div>
                <div className="bg-slate-50 rounded-lg p-4 mb-3">
                  <p className="text-xs text-slate-600 mb-1">Analysis Details:</p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                    <div>
                      <span className="text-slate-500">Total Images:</span>
                      <span className="ml-2 font-medium">{debugInfo.imageCount}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Stone Reqs:</span>
                      <span className="ml-2 font-medium">{debugInfo.stoneReqCount || 0}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">AI Status:</span>
                      <span className="ml-2 font-medium">{debugInfo.aiUsed ? 'Active' : 'Pattern Only'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Extracted:</span>
                      <span className="ml-2 font-medium">{debugInfo.extractedFields?.length || 0} fields</span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 md:grid-cols-6 gap-2 max-h-96 overflow-y-auto">
                  {debugInfo.allImages.map((url: string, i: number) => (
                    <div key={i} className="aspect-square bg-slate-100 rounded-lg overflow-hidden relative group">
                      <img
                        src={url}
                        alt={`Image ${i + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23ddd" width="100" height="100"/%3E%3C/svg%3E';
                        }}
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-opacity flex items-center justify-center">
                        <span className="text-white text-xs opacity-0 group-hover:opacity-100">#{i + 1}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  Showing all {debugInfo.allImages.length} images • First 3 saved to database
                </p>
              </div>
            )}

            {/* Source Link */}
            <div className="pt-4 border-t flex items-center justify-between">
              {result.stl_file_url && (
                <a
                  href={result.stl_file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 text-sm flex items-center space-x-1"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>View original on CGTrader</span>
                </a>
              )}
              <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded text-xs">
                ✓ Saved to Database
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
