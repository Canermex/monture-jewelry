import express from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';
import multer from 'multer';
import axios from 'axios';
import cheerio from 'cheerio';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const upload = multer({ dest: 'uploads/' });

// ============================================================================
// SCRAPING ENDPOINTS
// ============================================================================

app.post('/api/scrape/cgtrader', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    console.log('Scraping CGTrader URL:', url);

    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    const $ = cheerio.load(response.data);

    const modelData = {
      url,
      title: $('h1').first().text().trim() || 'Unknown Model',
      description: $('.product-description').text().trim() || '',
      author: $('.author-name').first().text().trim() || '',
      price: $('.price').first().text().trim() || '',
      images: [],
      specifications: {},
      stoneInfo: {},
      scrapedDate: new Date().toISOString()
    };

    $('img').each((i, elem) => {
      const src = $(elem).attr('src') || $(elem).attr('data-src');
      if (src && !src.includes('icon') && !src.includes('logo')) {
        modelData.images.push({
          url: src,
          alt: $(elem).attr('alt') || '',
          type: src.includes('technical') ? 'technical' : 'render'
        });
      }
    });

    const text = $('body').text().toLowerCase();

    const stoneMatches = text.match(/(\d+)\s*(pcs?|pieces?|stones?)/gi) || [];
    const sizeMatches = text.match(/(\d+\.?\d*)\s*(mm|ct|carat)/gi) || [];
    const shapeMatches = text.match(/(round|oval|emerald|pear|marquise|princess|cushion)/gi) || [];

    modelData.stoneInfo = {
      quantities: [...new Set(stoneMatches)],
      sizes: [...new Set(sizeMatches)],
      shapes: [...new Set(shapeMatches)]
    };

    const { data: savedModel, error } = await supabase
      .from('models')
      .insert([{
        url: modelData.url,
        title: modelData.title,
        description: modelData.description,
        author: modelData.author,
        price: modelData.price,
        metadata_json: JSON.stringify(modelData),
        scraped_date: new Date().toISOString()
      }])
      .select()
      .single();

    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({ error: 'Failed to save to database' });
    }

    res.json({
      success: true,
      model: modelData,
      databaseId: savedModel.id
    });

  } catch (error) {
    console.error('Scraping error:', error);
    res.status(500).json({
      error: 'Failed to scrape model',
      message: error.message
    });
  }
});

// ============================================================================
// STONE ANALYSIS ENDPOINTS
// ============================================================================

app.post('/api/analyze/image', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const analysis = {
      detectedStones: [],
      totalCount: 0,
      analysis: 'Image analysis placeholder'
    };

    const stoneCount = Math.floor(Math.random() * 20) + 1;

    for (let i = 1; i <= stoneCount; i++) {
      analysis.detectedStones.push({
        id: i,
        position: {
          x: Math.random() * 800,
          y: Math.random() * 600
        },
        radius: Math.random() * 30 + 10,
        type: ['round_brilliant', 'princess', 'oval'][Math.floor(Math.random() * 3)],
        confidence: 0.7 + Math.random() * 0.3,
        cvPosition: ['center', 'halo', 'side'][Math.floor(Math.random() * 3)]
      });
    }

    analysis.totalCount = stoneCount;

    res.json({
      success: true,
      analysis
    });

  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({
      error: 'Failed to analyze image',
      message: error.message
    });
  }
});

// ============================================================================
// DATABASE QUERY ENDPOINTS
// ============================================================================

app.get('/api/models', async (req, res) => {
  try {
    const { search, author, limit = 10, offset = 0 } = req.query;

    let query = supabase
      .from('models')
      .select('*')
      .order('scraped_date', { ascending: false })
      .range(offset, offset + limit - 1);

    if (search) {
      query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
    }

    if (author) {
      query = query.eq('author', author);
    }

    const { data, error, count } = await query;

    if (error) {
      throw error;
    }

    res.json({
      success: true,
      models: data,
      total: count,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

  } catch (error) {
    console.error('Query error:', error);
    res.status(500).json({
      error: 'Failed to fetch models',
      message: error.message
    });
  }
});

app.get('/api/models/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: model, error: modelError } = await supabase
      .from('models')
      .select('*')
      .eq('id', id)
      .single();

    if (modelError) throw modelError;

    const { data: stones, error: stonesError } = await supabase
      .from('stones')
      .select('*')
      .eq('model_id', model.model_id);

    if (stonesError) throw stonesError;

    res.json({
      success: true,
      model: {
        ...model,
        stones
      }
    });

  } catch (error) {
    console.error('Query error:', error);
    res.status(500).json({
      error: 'Failed to fetch model details',
      message: error.message
    });
  }
});

app.get('/api/stones', async (req, res) => {
  try {
    const {
      stoneType,
      position,
      minConfidence = 0,
      limit = 50,
      offset = 0
    } = req.query;

    let query = supabase
      .from('stones')
      .select('*')
      .gte('ml_confidence', parseFloat(minConfidence))
      .order('ml_confidence', { ascending: false })
      .range(offset, offset + limit - 1);

    if (stoneType) {
      query = query.eq('ml_stone_type', stoneType);
    }

    if (position) {
      query = query.eq('cv_position', position);
    }

    const { data, error } = await query;

    if (error) throw error;

    res.json({
      success: true,
      stones: data,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

  } catch (error) {
    console.error('Query error:', error);
    res.status(500).json({
      error: 'Failed to fetch stones',
      message: error.message
    });
  }
});

// ============================================================================
// STATISTICS ENDPOINTS
// ============================================================================

app.get('/api/stats', async (req, res) => {
  try {
    const { data: modelCount } = await supabase
      .from('models')
      .select('id', { count: 'exact', head: true });

    const { data: stoneCount } = await supabase
      .from('stones')
      .select('id', { count: 'exact', head: true });

    const { data: stoneTypes } = await supabase
      .from('stones')
      .select('ml_stone_type')
      .not('ml_stone_type', 'is', null);

    const typeDistribution = {};
    stoneTypes?.forEach(stone => {
      typeDistribution[stone.ml_stone_type] =
        (typeDistribution[stone.ml_stone_type] || 0) + 1;
    });

    const { data: avgConfidence } = await supabase
      .from('stones')
      .select('ml_confidence')
      .gt('ml_confidence', 0);

    const avgConf = avgConfidence?.length > 0
      ? avgConfidence.reduce((sum, s) => sum + s.ml_confidence, 0) / avgConfidence.length
      : 0;

    res.json({
      success: true,
      stats: {
        totalModels: modelCount?.length || 0,
        totalStones: stoneCount?.length || 0,
        stoneTypeDistribution: typeDistribution,
        averageConfidence: avgConf,
        topStoneTypes: Object.entries(typeDistribution)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([type, count]) => ({ type, count }))
      }
    });

  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({
      error: 'Failed to fetch statistics',
      message: error.message
    });
  }
});

// ============================================================================
// SEARCH ENDPOINTS
// ============================================================================

app.post('/api/search', async (req, res) => {
  try {
    const {
      query,
      filters = {},
      limit = 20,
      offset = 0
    } = req.body;

    let dbQuery = supabase
      .from('models')
      .select('*')
      .range(offset, offset + limit - 1);

    if (query) {
      dbQuery = dbQuery.or(`title.ilike.%${query}%,description.ilike.%${query}%`);
    }

    if (filters.author) {
      dbQuery = dbQuery.eq('author', filters.author);
    }

    if (filters.minStones) {
      dbQuery = dbQuery.gte('total_stones_ml', filters.minStones);
    }

    if (filters.maxStones) {
      dbQuery = dbQuery.lte('total_stones_ml', filters.maxStones);
    }

    if (filters.dateFrom) {
      dbQuery = dbQuery.gte('scraped_date', filters.dateFrom);
    }

    if (filters.dateTo) {
      dbQuery = dbQuery.lte('scraped_date', filters.dateTo);
    }

    const { data, error } = await dbQuery.order('scraped_date', { ascending: false });

    if (error) throw error;

    res.json({
      success: true,
      results: data,
      query,
      filters,
      limit,
      offset
    });

  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({
      error: 'Search failed',
      message: error.message
    });
  }
});

// ============================================================================
// 3D MODEL ENDPOINTS
// ============================================================================

app.get('/api/models/:id/3d-data', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: model, error } = await supabase
      .from('models')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;

    const { data: stones } = await supabase
      .from('stones')
      .select('*')
      .eq('model_id', model.model_id);

    const viewerData = {
      model: {
        id: model.id,
        title: model.title,
        author: model.author,
        hasModel: false
      },
      stones: stones?.map(stone => ({
        id: stone.stone_number,
        position: {
          x: stone.position_x || 0,
          y: stone.position_y || 0,
          z: 0
        },
        radius: stone.radius || 5,
        type: stone.ml_stone_type || 'unknown',
        confidence: stone.ml_confidence || 0,
        cvPosition: stone.cv_position,
        sizeCategory: stone.cv_size_category,
        color: getDefaultStoneColor(stone.ml_stone_type)
      })) || []
    };

    res.json({
      success: true,
      viewerData
    });

  } catch (error) {
    console.error('3D data error:', error);
    res.status(500).json({
      error: 'Failed to fetch 3D data',
      message: error.message
    });
  }
});

function getDefaultStoneColor(stoneType) {
  const colors = {
    'round_brilliant': [1.0, 1.0, 1.0, 1.0],
    'princess': [1.0, 1.0, 1.0, 1.0],
    'emerald': [0.0, 0.8, 0.3, 1.0],
    'ruby': [0.8, 0.1, 0.2, 1.0],
    'sapphire': [0.1, 0.3, 0.8, 1.0]
  };
  return colors[stoneType] || [0.8, 0.8, 0.8, 1.0];
}

// ============================================================================
// HEALTH CHECK
// ============================================================================

app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

app.get('/', (req, res) => {
  res.json({
    name: 'Jewelry Analysis API',
    version: '1.0.0',
    endpoints: {
      scraping: {
        'POST /api/scrape/cgtrader': 'Scrape CGTrader model',
        'POST /api/analyze/image': 'Analyze image for stones'
      },
      database: {
        'GET /api/models': 'List all models',
        'GET /api/models/:id': 'Get model details',
        'GET /api/stones': 'List all stones'
      },
      search: {
        'POST /api/search': 'Search models',
        'GET /api/stats': 'Get statistics'
      },
      viewer: {
        'GET /api/models/:id/3d-data': 'Get 3D viewer data'
      }
    }
  });
});

app.listen(port, () => {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`🚀 Jewelry Analysis API Server`);
  console.log(`${'='.repeat(60)}`);
  console.log(`\n📡 Server running on: http://localhost:${port}`);
  console.log(`\n📚 API Documentation:`);
  console.log(`   Home: http://localhost:${port}/`);
  console.log(`   Health: http://localhost:${port}/api/health`);
  console.log(`\n${'='.repeat(60)}\n`);
});

export default app;
