import { useState } from 'react';
import { Download, Search, Gem, ExternalLink, AlertCircle, CheckCircle, Info, Copy } from 'lucide-react';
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

export default function UnifiedScraper() {
  const [cgtraderUrl, setCgtraderUrl] = useState('');
  const [ebayUrl, setEbayUrl] = useState('');
  const [universalUrl, setUniversalUrl] = useState('');
  const [cgtraderLoading, setCgtraderLoading] = useState(false);
  const [ebayLoading, setEbayLoading] = useState(false);
  const [universalLoading, setUniversalLoading] = useState(false);
  const [cgtraderResult, setCgtraderResult] = useState<ScrapedModel | null>(null);
  const [ebayResult, setEbayResult] = useState<ScrapedStone | null>(null);
  const [universalResult, setUniversalResult] = useState<any>(null);
  const [cgtraderError, setCgtraderError] = useState('');
  const [ebayError, setEbayError] = useState('');
  const [universalError, setUniversalError] = useState('');

  async function handleCgtraderScrape() {
    if (!cgtraderUrl) {
      setCgtraderError('Please enter a CGTrader URL');
      return;
    }

    if (!cgtraderUrl.includes('cgtrader.com')) {
      setCgtraderError('Please enter a valid CGTrader URL');
      return;
    }

    setCgtraderLoading(true);
    setCgtraderError('');
    setCgtraderResult(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('analyze-stl-url', {
        body: { url: cgtraderUrl }
      });

      if (fnError) throw fnError;

      if (data.success) {
        setCgtraderResult(data.data);
        setCgtraderUrl('');
      } else {
        throw new Error(data.error || 'Scraping failed');
      }
    } catch (err) {
      setCgtraderError(err instanceof Error ? err.message : 'Failed to scrape model');
    } finally {
      setCgtraderLoading(false);
    }
  }

  async function handleEbayScrape() {
    if (!ebayUrl) {
      setEbayError('Please enter an eBay URL');
      return;
    }

    if (!ebayUrl.includes('ebay.')) {
      setEbayError('Please enter a valid eBay URL');
      return;
    }

    setEbayLoading(true);
    setEbayError('');
    setEbayResult(null);

    try {
      const directResponse = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/scrape-ebay-stone`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ url: ebayUrl })
        }
      );

      const responseText = await directResponse.text();

      if (!directResponse.ok) {
        throw new Error(`Function returned ${directResponse.status}: ${responseText}`);
      }

      const data = JSON.parse(responseText);

      if (data && data.success) {
        setEbayResult(data.data);
        setEbayUrl('');
      } else {
        throw new Error(data.error || 'Scraping failed');
      }
    } catch (err) {
      setEbayError(err instanceof Error ? err.message : 'Failed to scrape stone');
    } finally {
      setEbayLoading(false);
    }
  }

  async function handleUniversalScrape() {
    if (!universalUrl) {
      setUniversalError('Please enter a URL');
      return;
    }

    if (!universalUrl.startsWith('http')) {
      setUniversalError('Please enter a valid URL starting with http:// or https://');
      return;
    }

    setUniversalLoading(true);
    setUniversalError('');
    setUniversalResult(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('scrape-universal-jewelry', {
        body: { url: universalUrl }
      });

      if (fnError) throw fnError;

      if (data && data.success) {
        setUniversalResult(data);
        setUniversalUrl('');
      } else {
        throw new Error(data?.error || 'Scraping failed');
      }
    } catch (err) {
      setUniversalError(err instanceof Error ? err.message : 'Failed to scrape URL');
    } finally {
      setUniversalLoading(false);
    }
  }

  const cgtraderExample = 'https://www.cgtrader.com/3d-print-models/jewelry/rings/...';
  const ebayExample = 'https://www.ebay.com/itm/...';

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 rounded-2xl p-6 border-2 border-blue-200 shadow-lg">
        <div className="flex items-start gap-4 mb-4">
          <div className="p-3 bg-blue-600 rounded-xl shadow-md">
            <Info className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-blue-900 mb-2">How to Use the Scraper</h3>
            <ul className="text-sm text-blue-800 space-y-2">
              <li className="flex items-start gap-2">
                <span className="font-bold text-blue-600 mt-0.5">1.</span>
                <span><strong>For 3D Models:</strong> Copy a CGTrader jewelry model URL and paste it in the CGTrader section below</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-blue-600 mt-0.5">2.</span>
                <span><strong>For Loose Stones:</strong> Copy an eBay stone listing URL and paste it in the eBay section below</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-blue-600 mt-0.5">3.</span>
                <span><strong>For Any Other Website:</strong> Use the Universal Scraper - it works with any jewelry website URL</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-blue-600 mt-0.5">4.</span>
                <span>Click <strong>Scrape</strong> to extract information automatically</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-blue-600 mt-0.5">5.</span>
                <span>Review the extracted data - it's automatically saved to your catalog</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border-2 border-slate-200 rounded-xl overflow-hidden hover:shadow-xl transition-all duration-300">
          <div className="bg-gradient-to-r from-orange-500 to-orange-600 p-4">
            <div className="flex items-center gap-3">
              <Download className="w-7 h-7 text-white" />
              <div>
                <h2 className="text-xl font-bold text-white">CGTrader Scraper</h2>
                <p className="text-orange-100 text-sm">Extract 3D jewelry models</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                CGTrader URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={cgtraderUrl}
                  onChange={(e) => setCgtraderUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCgtraderScrape()}
                  placeholder={cgtraderExample}
                  className="flex-1 px-4 py-2.5 border-2 border-slate-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-sm"
                  disabled={cgtraderLoading}
                />
                <button
                  onClick={handleCgtraderScrape}
                  disabled={cgtraderLoading || !cgtraderUrl}
                  className="px-5 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg hover:from-orange-600 hover:to-orange-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-md transition-all flex items-center gap-2"
                >
                  {cgtraderLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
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

            {cgtraderError && (
              <div className="p-4 bg-red-50 border-2 border-red-200 rounded-lg flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold text-red-900 text-sm">Error</p>
                  <p className="text-red-700 text-sm mt-1">{cgtraderError}</p>
                </div>
              </div>
            )}

            {cgtraderResult && (
              <div className="p-4 bg-green-50 border-2 border-green-200 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <span className="font-bold text-green-900">Model Extracted</span>
                  </div>
                  {cgtraderResult.stl_file_url && (
                    <a
                      href={cgtraderResult.stl_file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-green-700 hover:text-green-900 flex items-center gap-1 font-medium"
                    >
                      <ExternalLink className="w-3 h-3" />
                      View Source
                    </a>
                  )}
                </div>
                <div className="space-y-2 text-sm">
                  {cgtraderResult.model_number && (
                    <div>
                      <span className="font-semibold text-slate-700">Model:</span>
                      <span className="ml-2 text-slate-900">{cgtraderResult.model_number}</span>
                    </div>
                  )}
                  {cgtraderResult.description && (
                    <div>
                      <span className="font-semibold text-slate-700">Description:</span>
                      <p className="text-slate-900 mt-1 text-xs">{cgtraderResult.description.substring(0, 150)}...</p>
                    </div>
                  )}
                  {cgtraderResult.stone_requirements && cgtraderResult.stone_requirements.length > 0 && (
                    <div>
                      <span className="font-semibold text-slate-700">Stones:</span>
                      <span className="ml-2 text-slate-900">
                        {cgtraderResult.stone_requirements.reduce((sum, req) => sum + req.quantity, 0)} total
                      </span>
                    </div>
                  )}
                </div>
                <div className="mt-4 pt-4 border-t border-green-200">
                  <p className="text-xs text-green-700 italic">
                    Data ready to import. Go to "3D Models" section and click "Import from Scraper" to add this model.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border-2 border-slate-200 rounded-xl overflow-hidden hover:shadow-xl transition-all duration-300">
          <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-4">
            <div className="flex items-center gap-3">
              <Gem className="w-7 h-7 text-white" />
              <div>
                <h2 className="text-xl font-bold text-white">eBay Scraper</h2>
                <p className="text-purple-100 text-sm">Extract loose stone listings</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                eBay URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ebayUrl}
                  onChange={(e) => setEbayUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleEbayScrape()}
                  placeholder={ebayExample}
                  className="flex-1 px-4 py-2.5 border-2 border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-sm"
                  disabled={ebayLoading}
                />
                <button
                  onClick={handleEbayScrape}
                  disabled={ebayLoading || !ebayUrl}
                  className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-md transition-all flex items-center gap-2"
                >
                  {ebayLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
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

            {ebayError && (
              <div className="p-4 bg-red-50 border-2 border-red-200 rounded-lg flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold text-red-900 text-sm">Error</p>
                  <p className="text-red-700 text-sm mt-1">{ebayError}</p>
                </div>
              </div>
            )}

            {ebayResult && (
              <div className="p-4 bg-green-50 border-2 border-green-200 rounded-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <span className="font-bold text-green-900">Stone Extracted</span>
                  </div>
                  {ebayResult.source_url && (
                    <a
                      href={ebayResult.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-green-700 hover:text-green-900 flex items-center gap-1 font-medium"
                    >
                      <ExternalLink className="w-3 h-3" />
                      View Source
                    </a>
                  )}
                </div>
                <div className="space-y-2 text-sm">
                  {ebayResult.stone_type && (
                    <div>
                      <span className="font-semibold text-slate-700">Type:</span>
                      <span className="ml-2 text-slate-900">{ebayResult.stone_type}</span>
                    </div>
                  )}
                  {ebayResult.shape && (
                    <div>
                      <span className="font-semibold text-slate-700">Shape:</span>
                      <span className="ml-2 text-slate-900">{ebayResult.shape}</span>
                    </div>
                  )}
                  {ebayResult.carat_weight && (
                    <div>
                      <span className="font-semibold text-slate-700">Weight:</span>
                      <span className="ml-2 text-slate-900">{ebayResult.carat_weight} ct</span>
                    </div>
                  )}
                  {ebayResult.total_price && (
                    <div>
                      <span className="font-semibold text-slate-700">Price:</span>
                      <span className="ml-2 text-slate-900 font-bold">${ebayResult.total_price}</span>
                    </div>
                  )}
                </div>
                <div className="mt-4 pt-4 border-t border-green-200">
                  <p className="text-xs text-green-700 italic">
                    Data ready to import. Go to "Loose Stones" section and click "Import from Scraper" to add this stone.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Universal Scraper Section */}
          <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-5 border-2 border-slate-300 shadow-md">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-gradient-to-br from-slate-600 to-slate-700 rounded-lg shadow">
                <ExternalLink className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Universal Web Scraper</h3>
                <p className="text-sm text-slate-600">Scrape jewelry from any website</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={universalUrl}
                  onChange={(e) => setUniversalUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleUniversalScrape()}
                  placeholder="https://www.any-jewelry-website.com/product/..."
                  className="flex-1 px-4 py-2.5 border-2 border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-slate-500 text-sm"
                  disabled={universalLoading}
                />
                <button
                  onClick={handleUniversalScrape}
                  disabled={universalLoading || !universalUrl}
                  className="px-5 py-2.5 bg-gradient-to-r from-slate-600 to-slate-700 text-white rounded-lg hover:from-slate-700 hover:to-slate-800 disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-md transition-all flex items-center gap-2"
                >
                  {universalLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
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

            {universalError && (
              <div className="p-4 bg-red-50 border-2 border-red-200 rounded-lg flex items-start gap-3 mt-4">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold text-red-900 text-sm">Error</p>
                  <p className="text-red-700 text-sm mt-1">{universalError}</p>
                </div>
              </div>
            )}

            {universalResult && (
              <div className="p-4 bg-green-50 border-2 border-green-200 rounded-lg mt-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <span className="font-bold text-green-900">Jewelry Item Extracted</span>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  {universalResult.model_number && (
                    <div>
                      <span className="font-semibold text-slate-700">Model Number:</span>
                      <span className="ml-2 text-slate-900 font-mono text-xs bg-slate-200 px-2 py-1 rounded">{universalResult.model_number}</span>
                    </div>
                  )}
                  {universalResult.data?.piece_type && (
                    <div>
                      <span className="font-semibold text-slate-700">Type:</span>
                      <span className="ml-2 text-slate-900">{universalResult.data.piece_type}</span>
                    </div>
                  )}
                  {universalResult.data?.title && (
                    <div>
                      <span className="font-semibold text-slate-700">Title:</span>
                      <span className="ml-2 text-slate-900">{universalResult.data.title}</span>
                    </div>
                  )}
                  {universalResult.data?.images_count > 0 && (
                    <div>
                      <span className="font-semibold text-slate-700">Images:</span>
                      <span className="ml-2 text-slate-900">{universalResult.data.images_count} found</span>
                    </div>
                  )}
                  {universalResult.data?.price && (
                    <div>
                      <span className="font-semibold text-slate-700">Price:</span>
                      <span className="ml-2 text-slate-900 font-bold">{universalResult.data.price} {universalResult.data.currency}</span>
                    </div>
                  )}
                  {universalResult.data?.stone_info?.stone_type && (
                    <div>
                      <span className="font-semibold text-slate-700">Stone:</span>
                      <span className="ml-2 text-slate-900">{universalResult.data.stone_info.stone_type}</span>
                    </div>
                  )}
                </div>
                <div className="mt-4 pt-4 border-t border-green-200">
                  <div className="flex items-center gap-2 text-xs text-green-700">
                    <CheckCircle className="w-4 h-4" />
                    <span className="font-semibold">Successfully saved to 3D Models catalog!</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
