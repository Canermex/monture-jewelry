# ⚡ Quick Reference Card

## 🚀 One-Command Start

```bash
npm run api
```

API available at: **http://localhost:3001**

## 📡 Essential Endpoints

```javascript
// Base URL
const API = 'http://localhost:3001/api';

// Scrape model
POST ${API}/scrape/cgtrader
Body: { "url": "https://www.cgtrader.com/..." }

// Get models
GET ${API}/models?limit=10&search=ring

// Get stats
GET ${API}/stats

// Search
POST ${API}/search
Body: { "query": "ring", "filters": {...} }
```

## 💻 Copy-Paste Integration

### React Hook (Copy this to your Bolt app)

```typescript
import { useState, useEffect } from 'react';

const API_URL = 'http://localhost:3001/api';

export function useJewelryAPI() {
  const [loading, setLoading] = useState(false);

  async function scrapeModel(url: string) {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/scrape/cgtrader`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      return await res.json();
    } finally {
      setLoading(false);
    }
  }

  async function getModels(search = '') {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/models?search=${search}`);
      return await res.json();
    } finally {
      setLoading(false);
    }
  }

  async function getStats() {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/stats`);
      return await res.json();
    } finally {
      setLoading(false);
    }
  }

  return { scrapeModel, getModels, getStats, loading };
}
```

### Usage in Component

```tsx
function MyComponent() {
  const { scrapeModel, getModels, loading } = useJewelryAPI();
  const [models, setModels] = useState([]);

  useEffect(() => {
    getModels().then(data => setModels(data.models));
  }, []);

  async function handleScrape(url: string) {
    const result = await scrapeModel(url);
    alert(`Scraped: ${result.model.title}`);
  }

  return (
    <div>
      {loading ? 'Loading...' : models.map(m => (
        <div key={m.id}>{m.title}</div>
      ))}
    </div>
  );
}
```

## 🔥 Quick Commands

```bash
# Start API
npm run api

# Start frontend
npm run dev

# Start both
npm run dev:all

# Test API
curl http://localhost:3001/api/health

# View all endpoints
curl http://localhost:3001
```

## 📊 Response Structures

### Model Object
```typescript
interface JewelryModel {
  id: number;
  title: string;
  author: string;
  price: string;
  total_stones_ml: number;
  scraped_date: string;
}
```

### Stats Object
```typescript
interface Stats {
  totalModels: number;
  totalStones: number;
  averageConfidence: number;
  topStoneTypes: Array<{
    type: string;
    count: number;
  }>;
}
```

## 🎯 Common Tasks

### Scrape a Model
```bash
curl -X POST http://localhost:3001/api/scrape/cgtrader \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.cgtrader.com/..."}'
```

### Search Models
```bash
curl -X POST http://localhost:3001/api/search \
  -H "Content-Type: application/json" \
  -d '{"query":"ring","filters":{"minStones":10}}'
```

### Get All Models
```bash
curl http://localhost:3001/api/models?limit=5
```

## 🐛 Troubleshooting

### API won't start
```bash
# Check port
lsof -i :3001

# Kill process
kill -9 <PID>

# Try different port
PORT=3002 npm run api
```

### Can't connect
- ✅ API running? Check terminal
- ✅ Correct URL? http://localhost:3001
- ✅ CORS enabled? Yes, in api-server.js

### Database errors
- ✅ Check .env has Supabase credentials
- ✅ Verify tables exist in Supabase
- ✅ Check connection: `curl http://localhost:3001/api/health`

## 📚 Documentation Files

| File | Purpose |
|------|---------|
| `START_HERE.md` | Quick start guide |
| `API_DOCUMENTATION.md` | Full API reference |
| `BOLT_INTEGRATION.md` | Integration guide |
| `README_API.md` | Setup & troubleshooting |
| `EXAMPLE_COMPONENT.tsx` | Copy-paste component |
| `QUICK_REFERENCE.md` | This file |

## ⚡ Super Quick Start

1. **Terminal 1**: `npm run api`
2. **Browser**: Visit http://localhost:3001
3. **See it work**: Test with curl or your Bolt app
4. **Copy component**: Use `EXAMPLE_COMPONENT.tsx`
5. **Done!** 🎉

## 🎨 Example Response

```json
{
  "success": true,
  "model": {
    "title": "Cocktail Ring",
    "author": "Designer",
    "price": "$50",
    "stoneInfo": {
      "quantities": ["18 stones"],
      "sizes": ["2.5mm"],
      "shapes": ["round"]
    }
  }
}
```

---

**Need more info?** Check the full documentation files above! 📚
