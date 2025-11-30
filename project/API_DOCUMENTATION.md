# Jewelry Analysis API Documentation

## Overview

This API provides comprehensive jewelry model analysis, including web scraping, image analysis, stone detection, and 3D visualization data.

**Base URL**: `http://localhost:3001/api`

## Authentication

Currently, the API uses Supabase anonymous key. For production, implement proper authentication.

## Endpoints

### 1. Scraping Endpoints

#### POST /api/scrape/cgtrader
Scrape a jewelry model from CGTrader URL.

**Request Body:**
```json
{
  "url": "https://www.cgtrader.com/3d-print-models/jewelry/rings/..."
}
```

**Response:**
```json
{
  "success": true,
  "model": {
    "url": "...",
    "title": "Cocktail Ring",
    "description": "...",
    "author": "Designer Name",
    "price": "$50",
    "images": [
      {
        "url": "https://...",
        "alt": "Ring image",
        "type": "render"
      }
    ],
    "specifications": {},
    "stoneInfo": {
      "quantities": ["18 stones"],
      "sizes": ["2.5mm"],
      "shapes": ["round"]
    },
    "scrapedDate": "2025-11-03T..."
  },
  "databaseId": 123
}
```

**Example:**
```javascript
const response = await fetch('http://localhost:3001/api/scrape/cgtrader', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    url: 'https://www.cgtrader.com/3d-print-models/jewelry/rings/cocktail-ring-...'
  })
});
const data = await response.json();
```

#### POST /api/analyze/image
Analyze an image for stone detection.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Field: `image` (file)

**Response:**
```json
{
  "success": true,
  "analysis": {
    "detectedStones": [
      {
        "id": 1,
        "position": { "x": 400, "y": 300 },
        "radius": 25,
        "type": "round_brilliant",
        "confidence": 0.95,
        "cvPosition": "center"
      }
    ],
    "totalCount": 18
  }
}
```

**Example:**
```javascript
const formData = new FormData();
formData.append('image', fileInput.files[0]);

const response = await fetch('http://localhost:3001/api/analyze/image', {
  method: 'POST',
  body: formData
});
const data = await response.json();
```

---

### 2. Database Query Endpoints

#### GET /api/models
List all jewelry models with pagination and filtering.

**Query Parameters:**
- `search` (string): Search in title and description
- `author` (string): Filter by author
- `limit` (number): Results per page (default: 10)
- `offset` (number): Pagination offset (default: 0)

**Response:**
```json
{
  "success": true,
  "models": [
    {
      "id": 1,
      "url": "...",
      "title": "Cocktail Ring",
      "author": "Designer",
      "total_stones_ml": 18,
      "scraped_date": "2025-11-03T..."
    }
  ],
  "total": 45,
  "limit": 10,
  "offset": 0
}
```

**Example:**
```javascript
const response = await fetch(
  'http://localhost:3001/api/models?search=ring&limit=20&offset=0'
);
const data = await response.json();
```

#### GET /api/models/:id
Get detailed information about a specific model, including all detected stones.

**Response:**
```json
{
  "success": true,
  "model": {
    "id": 1,
    "title": "Cocktail Ring",
    "description": "...",
    "author": "Designer",
    "stones": [
      {
        "id": 1,
        "stone_number": 1,
        "position_x": 400,
        "position_y": 300,
        "radius": 25,
        "ml_stone_type": "round_brilliant",
        "ml_confidence": 0.95,
        "cv_position": "center",
        "cv_size_category": "large"
      }
    ]
  }
}
```

**Example:**
```javascript
const response = await fetch('http://localhost:3001/api/models/1');
const data = await response.json();
```

#### GET /api/stones
Query stones with filtering options.

**Query Parameters:**
- `stoneType` (string): Filter by stone type (e.g., "round_brilliant")
- `position` (string): Filter by position (e.g., "center", "halo", "side")
- `minConfidence` (number): Minimum ML confidence (0-1)
- `limit` (number): Results per page (default: 50)
- `offset` (number): Pagination offset

**Response:**
```json
{
  "success": true,
  "stones": [
    {
      "id": 1,
      "model_id": "abc-123",
      "stone_number": 1,
      "ml_stone_type": "round_brilliant",
      "ml_confidence": 0.95,
      "cv_position": "center",
      "position_x": 400,
      "position_y": 300
    }
  ],
  "limit": 50,
  "offset": 0
}
```

**Example:**
```javascript
const response = await fetch(
  'http://localhost:3001/api/stones?stoneType=round_brilliant&minConfidence=0.9'
);
const data = await response.json();
```

---

### 3. Search Endpoints

#### POST /api/search
Advanced search with multiple filters.

**Request Body:**
```json
{
  "query": "engagement ring",
  "filters": {
    "author": "Designer Name",
    "minStones": 10,
    "maxStones": 30,
    "dateFrom": "2025-01-01",
    "dateTo": "2025-12-31"
  },
  "limit": 20,
  "offset": 0
}
```

**Response:**
```json
{
  "success": true,
  "results": [
    {
      "id": 1,
      "title": "Engagement Ring",
      "total_stones_ml": 25,
      "author": "Designer Name"
    }
  ],
  "query": "engagement ring",
  "filters": {...},
  "limit": 20,
  "offset": 0
}
```

**Example:**
```javascript
const response = await fetch('http://localhost:3001/api/search', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    query: 'engagement ring',
    filters: {
      minStones: 10,
      maxStones: 30
    }
  })
});
const data = await response.json();
```

---

### 4. Statistics Endpoints

#### GET /api/stats
Get catalog statistics and analytics.

**Response:**
```json
{
  "success": true,
  "stats": {
    "totalModels": 150,
    "totalStones": 3420,
    "stoneTypeDistribution": {
      "round_brilliant": 2100,
      "princess": 520,
      "emerald": 380,
      "oval": 420
    },
    "averageConfidence": 0.87,
    "topStoneTypes": [
      { "type": "round_brilliant", "count": 2100 },
      { "type": "princess", "count": 520 }
    ]
  }
}
```

**Example:**
```javascript
const response = await fetch('http://localhost:3001/api/stats');
const data = await response.json();
```

---

### 5. 3D Viewer Endpoints

#### GET /api/models/:id/3d-data
Get data formatted for 3D viewer with stone positions and colors.

**Response:**
```json
{
  "success": true,
  "viewerData": {
    "model": {
      "id": 1,
      "title": "Cocktail Ring",
      "author": "Designer",
      "hasModel": false
    },
    "stones": [
      {
        "id": 1,
        "position": { "x": 400, "y": 300, "z": 0 },
        "radius": 5,
        "type": "round_brilliant",
        "confidence": 0.95,
        "cvPosition": "center",
        "sizeCategory": "large",
        "color": [1.0, 1.0, 1.0, 1.0]
      }
    ]
  }
}
```

**Example:**
```javascript
const response = await fetch('http://localhost:3001/api/models/1/3d-data');
const data = await response.json();
// Use data.viewerData in Three.js 3D viewer
```

---

### 6. Health Check

#### GET /api/health
Check API health status.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2025-11-03T...",
  "version": "1.0.0"
}
```

---

## Error Handling

All endpoints return errors in this format:

```json
{
  "error": "Error type",
  "message": "Detailed error message"
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `400` - Bad Request (invalid parameters)
- `404` - Not Found
- `500` - Internal Server Error

---

## Integration Examples

### React/TypeScript Example

```typescript
// api.ts
const API_BASE_URL = 'http://localhost:3001/api';

export async function scrapeModel(url: string) {
  const response = await fetch(`${API_BASE_URL}/scrape/cgtrader`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ url })
  });

  if (!response.ok) {
    throw new Error('Failed to scrape model');
  }

  return response.json();
}

export async function getModels(search?: string, limit = 10) {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  params.append('limit', limit.toString());

  const response = await fetch(`${API_BASE_URL}/models?${params}`);
  return response.json();
}

export async function getModelDetails(id: number) {
  const response = await fetch(`${API_BASE_URL}/models/${id}`);
  return response.json();
}

export async function getStats() {
  const response = await fetch(`${API_BASE_URL}/stats`);
  return response.json();
}
```

### React Component Example

```tsx
import { useState, useEffect } from 'react';
import { getModels, scrapeModel } from './api';

function JewelryBrowser() {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadModels();
  }, []);

  async function loadModels() {
    setLoading(true);
    try {
      const data = await getModels('', 20);
      setModels(data.models);
    } catch (error) {
      console.error('Failed to load models:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleScrape(url: string) {
    setLoading(true);
    try {
      const result = await scrapeModel(url);
      alert(`Model scraped: ${result.model.title}`);
      loadModels(); // Refresh list
    } catch (error) {
      console.error('Failed to scrape:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1>Jewelry Models</h1>
      {loading ? <p>Loading...</p> : (
        <ul>
          {models.map(model => (
            <li key={model.id}>
              <h3>{model.title}</h3>
              <p>Author: {model.author}</p>
              <p>Stones: {model.total_stones_ml}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

---

## Running the API

### Development Mode

```bash
# Install dependencies
npm install

# Start API server only
npm run api

# Start both frontend and API
npm run dev:all
```

### Production Mode

```bash
# Build frontend
npm run build

# Start API server
NODE_ENV=production npm run api
```

---

## Environment Variables

Create a `.env` file:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
PORT=3001
```

---

## Rate Limiting

**Recommended limits for production:**
- Scraping: 10 requests per minute
- Database queries: 100 requests per minute
- Image analysis: 20 requests per minute

Implement with `express-rate-limit`:

```javascript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/', limiter);
```

---

## CORS Configuration

For production, configure specific origins:

```javascript
app.use(cors({
  origin: ['https://yourdomain.com', 'https://app.yourdomain.com'],
  credentials: true
}));
```

---

## Testing

### Test Scraping Endpoint

```bash
curl -X POST http://localhost:3001/api/scrape/cgtrader \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.cgtrader.com/3d-print-models/jewelry/rings/..."}'
```

### Test Models Endpoint

```bash
curl http://localhost:3001/api/models?limit=5
```

### Test Stats Endpoint

```bash
curl http://localhost:3001/api/stats
```

---

## Support

For issues or questions, refer to the main documentation or create an issue in the repository.

## Version History

- **1.0.0** (2025-11-03): Initial API release
  - Scraping endpoints
  - Database queries
  - Search functionality
  - Statistics
  - 3D viewer data
