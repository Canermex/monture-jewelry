/**
 * EXAMPLE COMPONENT FOR BOLT.NEW
 *
 * Copy this entire file to your Bolt app and customize as needed.
 * This demonstrates all major API features in a single component.
 */

import { useState, useEffect } from 'react';
import { Search, Download, TrendingUp, Eye, Upload } from 'lucide-react';

// API Configuration
const API_URL = 'http://localhost:3001/api';

// Types
interface JewelryModel {
  id: number;
  title: string;
  author: string;
  description: string;
  price: string;
  total_stones_ml: number;
  scraped_date: string;
}

interface Stats {
  totalModels: number;
  totalStones: number;
  averageConfidence: number;
  topStoneTypes: Array<{ type: string; count: number }>;
}

// API Client
class JewelryAPI {
  static async scrapeModel(url: string) {
    const response = await fetch(`${API_URL}/scrape/cgtrader`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });
    if (!response.ok) throw new Error('Failed to scrape');
    return response.json();
  }

  static async getModels(search?: string) {
    const params = search ? `?search=${search}&limit=20` : '?limit=20';
    const response = await fetch(`${API_URL}/models${params}`);
    if (!response.ok) throw new Error('Failed to fetch models');
    return response.json();
  }

  static async getStats() {
    const response = await fetch(`${API_URL}/stats`);
    if (!response.ok) throw new Error('Failed to fetch stats');
    return response.json();
  }

  static async getModelDetails(id: number) {
    const response = await fetch(`${API_URL}/models/${id}`);
    if (!response.ok) throw new Error('Failed to fetch model');
    return response.json();
  }
}

// Main Component
export default function JewelryAnalysisPlatform() {
  const [activeTab, setActiveTab] = useState<'browse' | 'scrape' | 'stats'>('browse');
  const [models, setModels] = useState<JewelryModel[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [scrapeUrl, setScrapeUrl] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Load models on mount and search change
  useEffect(() => {
    if (activeTab === 'browse') {
      loadModels();
    }
  }, [search, activeTab]);

  // Load stats when stats tab is active
  useEffect(() => {
    if (activeTab === 'stats') {
      loadStats();
    }
  }, [activeTab]);

  async function loadModels() {
    setLoading(true);
    try {
      const data = await JewelryAPI.getModels(search);
      setModels(data.models || []);
    } catch (error) {
      showMessage('error', 'Failed to load models');
    } finally {
      setLoading(false);
    }
  }

  async function loadStats() {
    setLoading(true);
    try {
      const data = await JewelryAPI.getStats();
      setStats(data.stats);
    } catch (error) {
      showMessage('error', 'Failed to load statistics');
    } finally {
      setLoading(false);
    }
  }

  async function handleScrape() {
    if (!scrapeUrl) {
      showMessage('error', 'Please enter a URL');
      return;
    }

    setLoading(true);
    try {
      const result = await JewelryAPI.scrapeModel(scrapeUrl);
      showMessage('success', `Successfully scraped: ${result.model.title}`);
      setScrapeUrl('');
      // Refresh models list
      if (activeTab === 'browse') {
        loadModels();
      }
    } catch (error) {
      showMessage('error', 'Failed to scrape model. Check URL and try again.');
    } finally {
      setLoading(false);
    }
  }

  function showMessage(type: 'success' | 'error', text: string) {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
            💎 Jewelry Analysis Platform
          </h1>
          <p className="text-gray-600 mt-2">Comprehensive jewelry model analysis and stone detection</p>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex space-x-8">
            <button
              onClick={() => setActiveTab('browse')}
              className={`py-4 px-2 border-b-2 font-medium transition-colors ${
                activeTab === 'browse'
                  ? 'border-purple-600 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Eye className="inline-block w-5 h-5 mr-2" />
              Browse Models
            </button>
            <button
              onClick={() => setActiveTab('scrape')}
              className={`py-4 px-2 border-b-2 font-medium transition-colors ${
                activeTab === 'scrape'
                  ? 'border-purple-600 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Download className="inline-block w-5 h-5 mr-2" />
              Scrape New Model
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={`py-4 px-2 border-b-2 font-medium transition-colors ${
                activeTab === 'stats'
                  ? 'border-purple-600 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <TrendingUp className="inline-block w-5 h-5 mr-2" />
              Statistics
            </button>
          </div>
        </div>
      </nav>

      {/* Message Banner */}
      {message && (
        <div className={`max-w-7xl mx-auto px-4 py-3 mt-4 rounded-lg ${
          message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
        }`}>
          {message.text}
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {activeTab === 'browse' && (
          <div>
            {/* Search Bar */}
            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search jewelry models..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Models Grid */}
            {loading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
                <p className="mt-4 text-gray-600">Loading models...</p>
              </div>
            ) : models.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg shadow">
                <p className="text-gray-600 text-lg">No models found</p>
                <p className="text-gray-400 mt-2">Try scraping a model from CGTrader</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {models.map((model) => (
                  <div
                    key={model.id}
                    className="bg-white rounded-lg shadow-lg hover:shadow-xl transition-shadow p-6"
                  >
                    <h3 className="font-bold text-xl mb-2 text-gray-900">{model.title}</h3>
                    <p className="text-gray-600 mb-3">By {model.author}</p>
                    <p className="text-sm text-gray-500 mb-4 line-clamp-3">{model.description}</p>
                    <div className="flex justify-between items-center">
                      <span className="text-purple-600 font-semibold text-lg">{model.price}</span>
                      <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm font-medium">
                        {model.total_stones_ml || 0} stones
                      </span>
                    </div>
                    <div className="mt-4 text-xs text-gray-400">
                      Scraped: {new Date(model.scraped_date).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'scrape' && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-lg shadow-lg p-8">
              <h2 className="text-2xl font-bold mb-6 text-gray-900">Scrape CGTrader Model</h2>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  CGTrader URL
                </label>
                <input
                  type="text"
                  placeholder="https://www.cgtrader.com/3d-print-models/jewelry/rings/..."
                  value={scrapeUrl}
                  onChange={(e) => setScrapeUrl(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <p className="mt-2 text-sm text-gray-500">
                  Enter the full URL of a jewelry model from CGTrader
                </p>
              </div>

              <button
                onClick={handleScrape}
                disabled={loading || !scrapeUrl}
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3 rounded-lg font-semibold hover:from-purple-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Scraping...
                  </span>
                ) : (
                  <span className="flex items-center justify-center">
                    <Download className="w-5 h-5 mr-2" />
                    Scrape Model
                  </span>
                )}
              </button>

              <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-semibold text-blue-900 mb-2">What happens when you scrape?</h3>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Extracts model information (title, author, price)</li>
                  <li>• Downloads all available images</li>
                  <li>• Detects stone information from text</li>
                  <li>• Saves everything to the database</li>
                  <li>• Makes it searchable and analyzable</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'stats' && (
          <div>
            {loading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
                <p className="mt-4 text-gray-600">Loading statistics...</p>
              </div>
            ) : stats ? (
              <div>
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="bg-gradient-to-br from-purple-500 to-purple-700 text-white rounded-lg shadow-lg p-6">
                    <h3 className="text-lg font-medium mb-2 opacity-90">Total Models</h3>
                    <p className="text-4xl font-bold">{stats.totalModels}</p>
                  </div>

                  <div className="bg-gradient-to-br from-blue-500 to-blue-700 text-white rounded-lg shadow-lg p-6">
                    <h3 className="text-lg font-medium mb-2 opacity-90">Total Stones</h3>
                    <p className="text-4xl font-bold">{stats.totalStones.toLocaleString()}</p>
                  </div>

                  <div className="bg-gradient-to-br from-green-500 to-green-700 text-white rounded-lg shadow-lg p-6">
                    <h3 className="text-lg font-medium mb-2 opacity-90">Avg Confidence</h3>
                    <p className="text-4xl font-bold">{(stats.averageConfidence * 100).toFixed(1)}%</p>
                  </div>
                </div>

                {/* Top Stone Types */}
                <div className="bg-white rounded-lg shadow-lg p-8">
                  <h3 className="text-2xl font-bold mb-6 text-gray-900">Top Stone Types</h3>
                  <div className="space-y-4">
                    {stats.topStoneTypes.map((item, index) => (
                      <div key={item.type} className="flex items-center">
                        <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-800 flex items-center justify-center font-bold mr-4">
                          {index + 1}
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-medium text-gray-900">
                              {item.type.replace(/_/g, ' ').toUpperCase()}
                            </span>
                            <span className="text-gray-600">{item.count.toLocaleString()}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-gradient-to-r from-purple-600 to-blue-600 h-2 rounded-full transition-all"
                              style={{
                                width: `${(item.count / stats.topStoneTypes[0].count) * 100}%`
                              }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-lg shadow">
                <p className="text-gray-600">No statistics available</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
