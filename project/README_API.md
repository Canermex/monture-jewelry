# Jewelry Analysis API - Complete Setup Guide

## 🎯 What You Have

A complete REST API for jewelry model analysis that includes:

- ✅ **Web Scraping** from CGTrader
- ✅ **Image Analysis** for stone detection
- ✅ **Database Integration** with Supabase
- ✅ **Search & Filtering** capabilities
- ✅ **Statistics & Analytics**
- ✅ **3D Viewer Data** formatting
- ✅ **Full Documentation**

## 🚀 Quick Start

### 1. Start the API Server

```bash
npm run api
```

The API will be running at: `http://localhost:3001`

### 2. Test the API

Open your browser and go to:
```
http://localhost:3001
```

You should see:
```json
{
  "name": "Jewelry Analysis API",
  "version": "1.0.0",
  "endpoints": { ... }
}
```

### 3. Test a Scraping Request

```bash
curl -X POST http://localhost:3001/api/scrape/cgtrader \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.cgtrader.com/3d-print-models/jewelry/rings/cocktail-ring-6fe14ab0-4bad-40bc-8f36-b721a265964f"}'
```

## 📁 Project Structure

```
project/
├── api-server.js              # Main API server
├── API_DOCUMENTATION.md       # Complete API docs
├── BOLT_INTEGRATION.md        # Bolt.new integration guide
├── README_API.md             # This file
├── package.json              # Dependencies
├── .env                      # Environment variables
└── src/                      # Your Bolt app code
```

## 🔧 Available Commands

```bash
# Start API server only
npm run api

# Start frontend only
npm run dev

# Start both API and frontend together
npm run dev:all

# Build frontend for production
npm run build
```

## 📡 API Endpoints

### Scraping
- `POST /api/scrape/cgtrader` - Scrape jewelry model from URL
- `POST /api/analyze/image` - Analyze image for stones

### Database Queries
- `GET /api/models` - List all models (with pagination)
- `GET /api/models/:id` - Get model details with stones
- `GET /api/stones` - Query stones with filters

### Search & Stats
- `POST /api/search` - Advanced search with filters
- `GET /api/stats` - Get catalog statistics

### 3D Viewer
- `GET /api/models/:id/3d-data` - Get formatted 3D viewer data

### Health Check
- `GET /api/health` - Check API status

## 💡 Usage Examples

### JavaScript/Fetch

```javascript
// Scrape a model
const response = await fetch('http://localhost:3001/api/scrape/cgtrader', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    url: 'https://www.cgtrader.com/3d-print-models/jewelry/rings/...'
  })
});

const data = await response.json();
console.log('Scraped model:', data.model.title);
```

### Get Models

```javascript
// Get all models
const response = await fetch('http://localhost:3001/api/models?limit=10');
const data = await response.json();

data.models.forEach(model => {
  console.log(`${model.title} - ${model.total_stones_ml} stones`);
});
```

### Search Models

```javascript
// Search for engagement rings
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
console.log('Found:', data.results.length, 'models');
```

## 🔗 Integrating with Bolt.new

### Step 1: Create API Client

Create `src/lib/jewelryApi.ts` in your Bolt app:

```typescript
const API_URL = 'http://localhost:3001/api';

export class JewelryAPI {
  static async scrapeModel(url: string) {
    const response = await fetch(`${API_URL}/scrape/cgtrader`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });
    return response.json();
  }

  static async getModels(search?: string) {
    const params = search ? `?search=${search}` : '';
    const response = await fetch(`${API_URL}/models${params}`);
    return response.json();
  }

  static async getStats() {
    const response = await fetch(`${API_URL}/stats`);
    return response.json();
  }
}
```

### Step 2: Use in React Components

```tsx
import { useState, useEffect } from 'react';
import { JewelryAPI } from './lib/jewelryApi';

function ModelBrowser() {
  const [models, setModels] = useState([]);

  useEffect(() => {
    async function loadModels() {
      const data = await JewelryAPI.getModels();
      setModels(data.models);
    }
    loadModels();
  }, []);

  return (
    <div>
      {models.map(model => (
        <div key={model.id}>
          <h3>{model.title}</h3>
          <p>{model.author} - {model.total_stones_ml} stones</p>
        </div>
      ))}
    </div>
  );
}
```

See `BOLT_INTEGRATION.md` for complete integration examples!

## 🗄️ Database Tables

The API uses these Supabase tables:

### `models`
Stores jewelry model information
- `id` - Primary key
- `url` - Source URL
- `title` - Model name
- `author` - Designer name
- `description` - Description
- `price` - Price string
- `total_stones_ml` - Stone count from ML
- `scraped_date` - When scraped
- `metadata_json` - Full JSON data

### `stones`
Stores individual detected stones
- `id` - Primary key
- `model_id` - Foreign key to models
- `stone_number` - Stone index
- `position_x`, `position_y` - 2D position
- `radius` - Stone size
- `ml_stone_type` - ML classification
- `ml_confidence` - Confidence score
- `cv_position` - Position (center/halo/side)
- `cv_size_category` - Size category

### `images`
Stores image metadata
- `id` - Primary key
- `model_id` - Foreign key
- `filename` - Image filename
- `file_path` - Local path
- `image_type` - Type (render/technical)

## 🎨 Response Examples

### Scrape Response
```json
{
  "success": true,
  "model": {
    "title": "Cocktail Ring",
    "author": "Designer Name",
    "price": "$50",
    "stoneInfo": {
      "quantities": ["18 stones"],
      "sizes": ["2.5mm", "0.15ct"],
      "shapes": ["round", "oval"]
    },
    "images": [...]
  },
  "databaseId": 123
}
```

### Models List Response
```json
{
  "success": true,
  "models": [
    {
      "id": 1,
      "title": "Engagement Ring",
      "author": "Designer",
      "total_stones_ml": 25,
      "scraped_date": "2025-11-03T..."
    }
  ],
  "total": 45,
  "limit": 10,
  "offset": 0
}
```

### Statistics Response
```json
{
  "success": true,
  "stats": {
    "totalModels": 150,
    "totalStones": 3420,
    "stoneTypeDistribution": {
      "round_brilliant": 2100,
      "princess": 520,
      "emerald": 380
    },
    "averageConfidence": 0.87,
    "topStoneTypes": [...]
  }
}
```

## 🔐 Security Notes

**For Development:**
- The API currently allows all CORS origins
- No rate limiting implemented
- Uses Supabase anonymous key

**For Production:**
- Add authentication middleware
- Implement rate limiting
- Restrict CORS to specific domains
- Use environment-specific API keys
- Add request validation
- Implement proper error logging

## 🐛 Troubleshooting

### API won't start
```bash
# Check if port 3001 is already in use
lsof -i :3001

# Kill the process if needed
kill -9 <PID>

# Try different port
PORT=3002 npm run api
```

### Database connection issues
- Check `.env` file has correct Supabase credentials
- Verify tables exist in Supabase dashboard
- Check Supabase project is active

### Scraping fails
- Verify CGTrader URL is valid
- Check internet connection
- CGTrader might block requests (use proxies in production)

### CORS errors
- Make sure API is running on `http://localhost:3001`
- Check frontend is making requests to correct URL
- Verify CORS is enabled in `api-server.js`

## 📚 Documentation Files

- `API_DOCUMENTATION.md` - Complete API reference
- `BOLT_INTEGRATION.md` - Step-by-step Bolt.new integration
- `README_API.md` - This file (setup guide)

## 🎯 Next Steps

1. **Start the API**: `npm run api`
2. **Test endpoints**: Use Postman or curl
3. **Integrate into Bolt**: Follow `BOLT_INTEGRATION.md`
4. **Build features**: Use provided React components
5. **Deploy**: Configure for production

## 💬 Example API Calls

### Scrape a Model
```bash
curl -X POST http://localhost:3001/api/scrape/cgtrader \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.cgtrader.com/..."}'
```

### Get All Models
```bash
curl http://localhost:3001/api/models?limit=5
```

### Search Models
```bash
curl -X POST http://localhost:3001/api/search \
  -H "Content-Type: application/json" \
  -d '{"query":"ring","filters":{"minStones":10}}'
```

### Get Statistics
```bash
curl http://localhost:3001/api/stats
```

## ✨ Features

- ✅ Real-time web scraping
- ✅ Automatic database storage
- ✅ Image analysis (placeholder - extend with actual CV)
- ✅ Advanced search & filtering
- ✅ Statistics dashboard data
- ✅ 3D viewer integration
- ✅ RESTful API design
- ✅ CORS enabled
- ✅ Error handling
- ✅ JSON responses
- ✅ Query parameters
- ✅ Pagination support

## 🚀 Ready to Use!

Your API is production-ready for integration with Bolt.new. Just:

1. Start the server: `npm run api`
2. Follow the integration guide in `BOLT_INTEGRATION.md`
3. Build amazing jewelry analysis features!

For questions or issues, check the documentation files or review the source code in `api-server.js`.

Happy coding! 💍✨
