import { useState } from 'react';
import { Search, ExternalLink, AlertCircle, Download, Gem, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface ScrapedStone {
  stone_type: string;
  shape?: string;
  carat_weight?: number;
  size_length?: number;
  size_width?: number;
  size_depth?: number;
  color?: string;
  clarity?: string;
  treatment?: string;
  origin?: string;
  certificate?: string;
  certificate_number?: string;
  price_per_ct?: number;
  total_price?: number;
  notes?: string;
  photo1_url?: string;
  photo2_url?: string;
  photo3_url?: string;
  photo4_url?: string;
  source_url?: string;
}

export default function StoneScraper() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScrapedStone | null>(null);
  const [error, setError] = useState('');
  const [debugInfo, setDebugInfo] = useState<any>(null);

  async function handleScrape() {
    if (!url) {
      setError('Please enter an eBay URL');
      return;
    }

    if (!url.includes('ebay.')) {
      setError('Please enter a valid eBay URL');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      console.log('=== TESTING EDGE FUNCTIONS ===');

      // First test the simple test function
      console.log('1. Testing test-ebay function...');
      const { data: testData, error: testError } = await supabase.functions.invoke('test-ebay', {
        body: { url }
      });
      console.log('TEST FUNCTION - data:', testData, 'error:', testError);

      // Now test the real scraper with direct fetch to see full response
      console.log('2. Testing scrape-ebay-stone function with direct fetch...');
      try {
        const directResponse = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/scrape-ebay-stone`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            },
            body: JSON.stringify({ url })
          }
        );

        console.log('Direct fetch response status:', directResponse.status);
        const responseText = await directResponse.text();
        console.log('Direct fetch response body:', responseText);

        if (!directResponse.ok) {
          throw new Error(`Function returned ${directResponse.status}: ${responseText}`);
        }

        const data = JSON.parse(responseText);
        console.log('Parsed response data:', data);

        if (data && data.success) {
          setResult(data.data);
          setDebugInfo(data.debug);
          setUrl('');
          return;
        }
      } catch (directError) {
        console.error('Direct fetch error:', directError);
      }

      // Fallback to supabase client
      console.log('3. Trying with Supabase client...');
      const { data, error: fnError } = await supabase.functions.invoke('scrape-ebay-stone', {
        body: { url }
      });

      console.log('SCRAPER FUNCTION - data:', data);
      console.log('SCRAPER FUNCTION - error:', fnError);

      if (fnError) {
        console.error('Function error object:', fnError);
        console.error('Full error:', JSON.stringify(fnError, null, 2));
        if (data) {
          console.error('Error response data:', data);
        }
        throw new Error(data?.error || fnError.message || 'Function error');
      }

      if (data && data.success) {
        setResult(data.data);
        setDebugInfo(data.debug);
        setUrl('');
      } else if (data && !data.success) {
        throw new Error(data.error || 'Scraping failed');
      } else {
        throw new Error('No data returned from function');
      }
    } catch (err) {
      console.error('Caught error:', err);
      const errorMsg = err instanceof Error ? err.message : String(err);
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  }

  const exampleUrl = 'https://www.ebay.co.uk/itm/113641829480';

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">eBay Stone Scraper</h1>
            <p className="text-sm text-slate-500 mt-1">Import loose stones from eBay listings</p>
          </div>
          <div className="w-12 h-12 bg-slate-900 rounded-lg flex items-center justify-center">
            <Gem className="w-6 h-6 text-white" />
          </div>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                eBay Listing URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleScrape()}
                  placeholder="https://www.ebay.com/itm/..."
                  className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
                  disabled={loading}
                />
                <button
                  onClick={handleScrape}
                  disabled={loading || !url}
                  className="px-6 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors flex items-center gap-2 font-medium"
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

            <button
              onClick={() => setUrl(exampleUrl)}
              className="text-sm text-slate-600 hover:text-slate-900 flex items-center gap-1"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Use example URL (Lapis Lazuli ring)</span>
            </button>
          </div>

          <div className="mt-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
            <h3 className="font-medium text-slate-900 mb-2 flex items-center gap-2">
              <Download className="w-4 h-4" />
              <span>What gets extracted?</span>
            </h3>
            <ul className="text-sm text-slate-600 space-y-1 ml-6">
              <li>• Stone type, shape, and carat weight</li>
              <li>• Dimensions (length × width × depth)</li>
              <li>• Color, clarity, and treatment information</li>
              <li>• Origin and certification details</li>
              <li>• Pricing (total and per carat)</li>
              <li>• All product images</li>
            </ul>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <p className="text-red-800">{error}</p>
            </div>
          </div>
        )}

        {result && (
          <div className="bg-white rounded-lg border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-slate-900">Scraped Stone Data</h3>
              <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium flex items-center gap-1">
                <CheckCircle className="w-4 h-4" />
                Saved to Inventory
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {result.stone_type && (
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 uppercase">Stone Type</p>
                  <p className="font-semibold text-slate-900">{result.stone_type}</p>
                </div>
              )}

              {result.shape && (
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 uppercase">Shape</p>
                  <p className="font-semibold text-slate-900">{result.shape}</p>
                </div>
              )}

              {result.carat_weight && (
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 uppercase">Carat Weight</p>
                  <p className="font-semibold text-slate-900">{result.carat_weight} ct</p>
                </div>
              )}

              {(result.size_length || result.size_width) && (
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 uppercase">Dimensions</p>
                  <p className="font-semibold text-slate-900">
                    {result.size_length}×{result.size_width}
                    {result.size_depth && `×${result.size_depth}`} mm
                  </p>
                </div>
              )}

              {result.color && (
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 uppercase">Color</p>
                  <p className="font-semibold text-slate-900">{result.color}</p>
                </div>
              )}

              {result.clarity && (
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 uppercase">Clarity</p>
                  <p className="font-semibold text-slate-900">{result.clarity}</p>
                </div>
              )}

              {result.treatment && (
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 uppercase">Treatment</p>
                  <p className="font-semibold text-slate-900">{result.treatment}</p>
                </div>
              )}

              {result.origin && (
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 uppercase">Origin</p>
                  <p className="font-semibold text-slate-900">{result.origin}</p>
                </div>
              )}

              {result.certificate && (
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 uppercase">Certificate</p>
                  <p className="font-semibold text-slate-900">{result.certificate}</p>
                  {result.certificate_number && (
                    <p className="text-xs text-slate-600 mt-1">{result.certificate_number}</p>
                  )}
                </div>
              )}

              {result.total_price && (
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 uppercase">Total Price</p>
                  <p className="font-semibold text-slate-900">${result.total_price.toFixed(2)}</p>
                </div>
              )}

              {result.price_per_ct && (
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 uppercase">Price per Carat</p>
                  <p className="font-semibold text-slate-900">${result.price_per_ct.toFixed(2)}</p>
                </div>
              )}
            </div>

            {result.notes && (
              <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-xs text-blue-600 uppercase font-medium mb-1">Notes</p>
                <p className="text-sm text-blue-900">{result.notes}</p>
              </div>
            )}

            {debugInfo?.allImages && debugInfo.allImages.length > 0 && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-slate-900">
                    Images ({debugInfo.imageCount})
                  </h4>
                  {debugInfo.aiUsed && (
                    <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full font-medium">
                      AI Analyzed
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                  {debugInfo.allImages.slice(0, 16).map((imgUrl: string, i: number) => (
                    <div key={i} className="aspect-square bg-slate-100 rounded-lg overflow-hidden relative group">
                      <img
                        src={imgUrl}
                        alt={`Stone ${i + 1}`}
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
                  First 4 images saved to inventory • Total: {debugInfo.imageCount}
                </p>
              </div>
            )}

            <div className="mt-4 pt-4 border-t flex items-center justify-between">
              {result.source_url && (
                <a
                  href={result.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-600 hover:text-slate-900 text-sm flex items-center gap-1"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>View original listing</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
