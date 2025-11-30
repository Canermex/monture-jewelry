import { useState, useEffect } from 'react';
import { RefreshCw, Scale, DollarSign, Coins, Gem, Sparkles } from 'lucide-react';
import { fetchLatestMetalPrices, clearPriceCache, formatPrice, type MetalPricesData } from '../lib/metalPricesService';

function MarketPrices() {
  const [data, setData] = useState<MetalPricesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadPrices();
    const interval = setInterval(loadPrices, 8 * 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  async function loadPrices() {
    try {
      setError(null);
      const pricesData = await fetchLatestMetalPrices();
      setData(pricesData);
    } catch (err) {
      console.error('Error loading prices:', err);
      setError('Failed to load market prices');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    clearPriceCache();
    await loadPrices();
  }

  function getNextUpdateTime(): string {
    if (!data) return '--:--';
    const nextUpdate = new Date(new Date(data.timestamp).getTime() + 8 * 60 * 60 * 1000);
    return nextUpdate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  function getCurrentTime(): string {
    if (!data) return '--:--';
    return new Date(data.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-slate-400 animate-spin" />
          <p className="text-slate-400 text-sm">Loading market prices...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error || 'No data available'}</p>
          <button
            onClick={handleRefresh}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const goldPrice = data.metals.find(m => m.metal_type === 'XAU');
  const silverPrice = data.metals.find(m => m.metal_type === 'XAG');
  const platinumPrice = data.metals.find(m => m.metal_type === 'XPT');
  const rhodiumPrice = data.metals.find(m => m.metal_type === 'XRH');

  const usdToMxn = data.currencies.find(c => c.base === 'USD')?.rate || 18.35;
  const eurToMxn = data.currencies.find(c => c.base === 'EUR')?.rate || 21.29;
  const cadToMxn = data.currencies.find(c => c.base === 'CAD')?.rate || 13.11;
  const gbpToMxn = data.currencies.find(c => c.base === 'GBP')?.rate || 23.15;

  return (
    <div className="bg-slate-900 text-white -m-8 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">

        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-white mb-2">
            Real-Time Precious Metal Prices & Exchange Rates
          </h1>
          <p className="text-slate-400 text-xs">
            Updated: {getCurrentTime()} · Next update: {getNextUpdateTime()}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
          {goldPrice && (
            <MetalCard
              title="GOLD PRICE"
              Icon={Coins}
              iconColor="text-yellow-400"
              metal={goldPrice}
              refreshing={refreshing}
              onRefresh={handleRefresh}
            />
          )}

          {silverPrice && (
            <MetalCard
              title="SILVER PRICE"
              Icon={Sparkles}
              iconColor="text-slate-300"
              metal={silverPrice}
              refreshing={refreshing}
              onRefresh={handleRefresh}
            />
          )}

          {platinumPrice && (
            <MetalCard
              title="PLATINUM PRICE"
              Icon={Gem}
              iconColor="text-blue-300"
              metal={platinumPrice}
              refreshing={refreshing}
              onRefresh={handleRefresh}
            />
          )}

          {rhodiumPrice && (
            <MetalCard
              title="RHODIUM PRICE"
              Icon={Gem}
              iconColor="text-purple-400"
              metal={rhodiumPrice}
              refreshing={refreshing}
              onRefresh={handleRefresh}
            />
          )}
        </div>

        <div className="max-w-4xl mx-auto">
          <CurrencyExchangeCard
            usdToMxn={usdToMxn}
            eurToMxn={eurToMxn}
            cadToMxn={cadToMxn}
            gbpToMxn={gbpToMxn}
            refreshing={refreshing}
            onRefresh={handleRefresh}
          />
        </div>
      </div>
    </div>
  );
}

interface MetalCardProps {
  title: string;
  Icon: React.ElementType;
  iconColor: string;
  metal: {
    spot_price: number;
    price_per_oz: number;
    high_24h: number;
    low_24h: number;
    purities: { name: string; price_per_gram: number }[];
  };
  refreshing: boolean;
  onRefresh: () => void;
}

function MetalCard({ title, Icon, iconColor, metal, refreshing, onRefresh }: MetalCardProps) {
  return (
    <div className="bg-slate-800/30 backdrop-blur-md rounded-lg p-4 border border-slate-700/50 relative shadow-xl">
      <button
        onClick={onRefresh}
        disabled={refreshing}
        className="absolute top-3 right-3 p-1.5 hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50"
      >
        <RefreshCw className={`w-4 h-4 text-slate-400 ${refreshing ? 'animate-spin' : ''}`} />
      </button>

      <div className="flex items-center gap-2 mb-4">
        <Icon className={`w-6 h-6 ${iconColor}`} />
        <h2 className="text-lg font-bold text-white">{title}</h2>
      </div>

      <div className="mb-4">
        <p className="text-xs text-slate-400 mb-1">Spot Price (per oz)</p>
        <p className="text-3xl font-bold text-white">{formatPrice(metal.price_per_oz)}</p>
      </div>

      <div className="mb-4">
        <div className="flex items-center gap-1.5 mb-2">
          <Scale className="w-3.5 h-3.5 text-slate-400" />
          <p className="text-xs font-medium text-slate-300">Price per Gram</p>
        </div>

        <div className="space-y-1.5">
          {metal.purities.map((purity, idx) => (
            <div key={idx} className="flex items-center justify-between">
              <span className="text-xs text-slate-400">{purity.name}</span>
              <span className="text-sm font-medium text-white">
                {formatPrice(purity.price_per_gram)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-700">
        <div>
          <p className="text-xs text-slate-400 mb-0.5">24h High</p>
          <p className="text-base font-semibold text-green-400">{formatPrice(metal.high_24h)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-400 mb-0.5">24h Low</p>
          <p className="text-base font-semibold text-red-400">{formatPrice(metal.low_24h)}</p>
        </div>
      </div>
    </div>
  );
}

interface CurrencyExchangeCardProps {
  usdToMxn: number;
  eurToMxn: number;
  cadToMxn: number;
  gbpToMxn: number;
  refreshing: boolean;
  onRefresh: () => void;
}

function CurrencyExchangeCard({ usdToMxn, eurToMxn, cadToMxn, gbpToMxn, refreshing, onRefresh }: CurrencyExchangeCardProps) {
  return (
    <div className="bg-slate-800/30 backdrop-blur-md rounded-lg p-4 border border-slate-700/50 relative shadow-xl">
      <button
        onClick={onRefresh}
        disabled={refreshing}
        className="absolute top-3 right-3 p-1.5 hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50"
      >
        <RefreshCw className={`w-4 h-4 text-slate-400 ${refreshing ? 'animate-spin' : ''}`} />
      </button>

      <div className="flex items-center gap-2 mb-4">
        <DollarSign className="w-6 h-6 text-blue-400" />
        <h2 className="text-lg font-bold text-white">EXCHANGE RATES</h2>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="flex flex-col py-2">
          <span className="text-xs text-slate-400 mb-1">USD to MXN</span>
          <span className="text-xl font-bold text-white">
            ${usdToMxn.toFixed(2)}
          </span>
        </div>

        <div className="flex flex-col py-2">
          <span className="text-xs text-slate-400 mb-1">EUR to MXN</span>
          <span className="text-xl font-bold text-white">
            ${eurToMxn.toFixed(2)}
          </span>
        </div>

        <div className="flex flex-col py-2">
          <span className="text-xs text-slate-400 mb-1">CAD to MXN</span>
          <span className="text-xl font-bold text-white">
            ${cadToMxn.toFixed(2)}
          </span>
        </div>

        <div className="flex flex-col py-2">
          <span className="text-xs text-slate-400 mb-1">GBP to MXN</span>
          <span className="text-xl font-bold text-white">
            ${gbpToMxn.toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}

export default MarketPrices;
