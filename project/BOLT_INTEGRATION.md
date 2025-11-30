# Bolt App Integration Guide

## Quick Start

This guide shows you how to integrate the Jewelry Analysis API into your Bolt.new application.

## Step 1: Start the API Server

```bash
# In your project directory
npm install
npm run api
```

The API will be available at `http://localhost:3001`

## Step 2: Add API Client to Your Bolt App

Create a new file `src/lib/jewelryApi.ts`:

```typescript
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export interface JewelryModel {
  id: number;
  title: string;
  author: string;
  description: string;
  price: string;
  total_stones_ml: number;
  scraped_date: string;
}

export interface Stone {
  id: number;
  stone_number: number;
  position_x: number;
  position_y: number;
  radius: number;
  ml_stone_type: string;
  ml_confidence: number;
  cv_position: string;
  cv_size_category: string;
}

export class JewelryAPI {

  // Scrape a CGTrader model
  static async scrapeModel(url: string) {
    const response = await fetch(`${API_URL}/scrape/cgtrader`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url }),
    });

    if (!response.ok) {
      throw new Error('Failed to scrape model');
    }

    return response.json();
  }

  // Get all models
  static async getModels(options?: {
    search?: string;
    author?: string;
    limit?: number;
    offset?: number;
  }) {
    const params = new URLSearchParams();

    if (options?.search) params.append('search', options.search);
    if (options?.author) params.append('author', options.author);
    if (options?.limit) params.append('limit', options.limit.toString());
    if (options?.offset) params.append('offset', options.offset.toString());

    const response = await fetch(`${API_URL}/models?${params}`);

    if (!response.ok) {
      throw new Error('Failed to fetch models');
    }

    return response.json();
  }

  // Get model details
  static async getModelDetails(id: number) {
    const response = await fetch(`${API_URL}/models/${id}`);

    if (!response.ok) {
      throw new Error('Failed to fetch model details');
    }

    return response.json();
  }

  // Get stones with filters
  static async getStones(options?: {
    stoneType?: string;
    position?: string;
    minConfidence?: number;
    limit?: number;
    offset?: number;
  }) {
    const params = new URLSearchParams();

    if (options?.stoneType) params.append('stoneType', options.stoneType);
    if (options?.position) params.append('position', options.position);
    if (options?.minConfidence) params.append('minConfidence', options.minConfidence.toString());
    if (options?.limit) params.append('limit', options.limit.toString());
    if (options?.offset) params.append('offset', options.offset.toString());

    const response = await fetch(`${API_URL}/stones?${params}`);

    if (!response.ok) {
      throw new Error('Failed to fetch stones');
    }

    return response.json();
  }

  // Search models
  static async search(query: string, filters?: {
    author?: string;
    minStones?: number;
    maxStones?: number;
    dateFrom?: string;
    dateTo?: string;
  }) {
    const response = await fetch(`${API_URL}/search`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, filters }),
    });

    if (!response.ok) {
      throw new Error('Search failed');
    }

    return response.json();
  }

  // Get statistics
  static async getStats() {
    const response = await fetch(`${API_URL}/stats`);

    if (!response.ok) {
      throw new Error('Failed to fetch statistics');
    }

    return response.json();
  }

  // Get 3D viewer data
  static async get3DData(modelId: number) {
    const response = await fetch(`${API_URL}/models/${modelId}/3d-data`);

    if (!response.ok) {
      throw new Error('Failed to fetch 3D data');
    }

    return response.json();
  }

  // Analyze image
  static async analyzeImage(imageFile: File) {
    const formData = new FormData();
    formData.append('image', imageFile);

    const response = await fetch(`${API_URL}/analyze/image`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Failed to analyze image');
    }

    return response.json();
  }
}
```

## Step 3: Create React Components

### Model Browser Component

Create `src/components/ModelBrowser.tsx`:

```tsx
import { useState, useEffect } from 'react';
import { JewelryAPI, JewelryModel } from '../lib/jewelryApi';

export function ModelBrowser() {
  const [models, setModels] = useState<JewelryModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadModels();
  }, [search]);

  async function loadModels() {
    setLoading(true);
    try {
      const data = await JewelryAPI.getModels({ search, limit: 20 });
      setModels(data.models);
    } catch (error) {
      console.error('Failed to load models:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Jewelry Models</h1>

      <input
        type="text"
        placeholder="Search models..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full px-4 py-2 border rounded-lg mb-6"
      />

      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {models.map((model) => (
            <div key={model.id} className="border rounded-lg p-4 hover:shadow-lg transition">
              <h3 className="font-bold text-xl mb-2">{model.title}</h3>
              <p className="text-gray-600 mb-2">By {model.author}</p>
              <p className="text-sm text-gray-500 mb-2">{model.description.slice(0, 100)}...</p>
              <div className="flex justify-between items-center">
                <span className="text-purple-600 font-semibold">{model.price}</span>
                <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm">
                  {model.total_stones_ml} stones
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

### Scraper Component

Create `src/components/ModelScraper.tsx`:

```tsx
import { useState } from 'react';
import { JewelryAPI } from '../lib/jewelryApi';

export function ModelScraper() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');

  async function handleScrape() {
    if (!url) {
      setError('Please enter a URL');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const data = await JewelryAPI.scrapeModel(url);
      setResult(data);
    } catch (err) {
      setError('Failed to scrape model. Please check the URL and try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Scrape CGTrader Model</h2>

      <div className="mb-4">
        <input
          type="text"
          placeholder="Enter CGTrader URL..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="w-full px-4 py-2 border rounded-lg"
        />
      </div>

      <button
        onClick={handleScrape}
        disabled={loading}
        className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 disabled:bg-gray-400"
      >
        {loading ? 'Scraping...' : 'Scrape Model'}
      </button>

      {error && (
        <div className="mt-4 p-4 bg-red-100 text-red-700 rounded-lg">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-6 p-4 bg-green-100 rounded-lg">
          <h3 className="font-bold text-xl mb-2">{result.model.title}</h3>
          <p className="text-gray-700 mb-2">Author: {result.model.author}</p>
          <p className="text-gray-700 mb-2">Price: {result.model.price}</p>
          <p className="text-gray-700">
            Found {result.model.images.length} images and {result.model.stoneInfo.quantities.length} stone references
          </p>
        </div>
      )}
    </div>
  );
}
```

### Statistics Dashboard

Create `src/components/StatsDashboard.tsx`:

```tsx
import { useState, useEffect } from 'react';
import { JewelryAPI } from '../lib/jewelryApi';

export function StatsDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const data = await JewelryAPI.getStats();
      setStats(data.stats);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <p>Loading statistics...</p>;
  if (!stats) return <p>No data available</p>;

  return (
    <div className="p-6">
      <h2 className="text-3xl font-bold mb-6">Catalog Statistics</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-gradient-to-br from-purple-500 to-purple-700 text-white p-6 rounded-lg">
          <h3 className="text-lg mb-2">Total Models</h3>
          <p className="text-4xl font-bold">{stats.totalModels}</p>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-700 text-white p-6 rounded-lg">
          <h3 className="text-lg mb-2">Total Stones</h3>
          <p className="text-4xl font-bold">{stats.totalStones}</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-700 text-white p-6 rounded-lg">
          <h3 className="text-lg mb-2">Avg Confidence</h3>
          <p className="text-4xl font-bold">{(stats.averageConfidence * 100).toFixed(1)}%</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-xl font-bold mb-4">Top Stone Types</h3>
        <div className="space-y-3">
          {stats.topStoneTypes.map((item: any) => (
            <div key={item.type} className="flex justify-between items-center">
              <span className="font-medium">{item.type.replace(/_/g, ' ')}</span>
              <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full">
                {item.count}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

## Step 4: Add to Your Main App

Update `src/App.tsx`:

```tsx
import { useState } from 'react';
import { ModelBrowser } from './components/ModelBrowser';
import { ModelScraper } from './components/ModelScraper';
import { StatsDashboard } from './components/StatsDashboard';

function App() {
  const [activeTab, setActiveTab] = useState<'browse' | 'scrape' | 'stats'>('browse');

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-900">Jewelry Analysis Platform</h1>
        </div>
      </header>

      <nav className="bg-white border-b">
        <div className="container mx-auto px-4">
          <div className="flex space-x-8">
            <button
              onClick={() => setActiveTab('browse')}
              className={`py-4 px-2 border-b-2 font-medium ${
                activeTab === 'browse'
                  ? 'border-purple-600 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Browse Models
            </button>
            <button
              onClick={() => setActiveTab('scrape')}
              className={`py-4 px-2 border-b-2 font-medium ${
                activeTab === 'scrape'
                  ? 'border-purple-600 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Scrape New Model
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={`py-4 px-2 border-b-2 font-medium ${
                activeTab === 'stats'
                  ? 'border-purple-600 text-purple-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Statistics
            </button>
          </div>
        </div>
      </nav>

      <main className="container mx-auto">
        {activeTab === 'browse' && <ModelBrowser />}
        {activeTab === 'scrape' && <ModelScraper />}
        {activeTab === 'stats' && <StatsDashboard />}
      </main>
    </div>
  );
}

export default App;
```

## Step 5: Configure Environment

Add to your `.env`:

```env
VITE_API_URL=http://localhost:3001/api
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_key
```

## Step 6: Run Everything

```bash
# Terminal 1: Start API
npm run api

# Terminal 2: Start Bolt app
npm run dev
```

Or run both together:

```bash
npm run dev:all
```

## Features You Can Add

1. **Image Upload & Analysis**
   - Drag-and-drop image upload
   - Real-time stone detection
   - Visual feedback

2. **3D Viewer**
   - Interactive 3D model display
   - Stone customization
   - Color picker

3. **Advanced Search**
   - Multiple filters
   - Saved searches
   - Export results

4. **Model Comparison**
   - Side-by-side comparison
   - Stone count analysis
   - Price comparison

## API Endpoints Summary

- `POST /api/scrape/cgtrader` - Scrape model
- `GET /api/models` - List models
- `GET /api/models/:id` - Model details
- `GET /api/stones` - Query stones
- `POST /api/search` - Advanced search
- `GET /api/stats` - Statistics
- `GET /api/models/:id/3d-data` - 3D data
- `POST /api/analyze/image` - Image analysis

## Need Help?

Check `API_DOCUMENTATION.md` for detailed API reference.

Happy coding! 🚀
