import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Lock, Mail, AlertCircle, Loader, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface MetalPrice {
  metal: string;
  displayName: string;
  price: number;
  change: number;
}

interface ExchangeRate {
  from: string;
  to: string;
  rate: number;
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState('admin@bycaliskan.com');
  const [metalPrices, setMetalPrices] = useState<MetalPrice[]>([]);
  const [exchangeRates, setExchangeRates] = useState<ExchangeRate[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const { signIn } = useAuth();

  useEffect(() => {
    loadBusinessSettings();
    loadMarketData();

    const handleLogoUpdate = (event: any) => {
      const { logoUrl } = event.detail;
      if (logoUrl) {
        setLogoUrl(logoUrl);
      }
    };

    window.addEventListener('logo-updated', handleLogoUpdate);
    return () => {
      window.removeEventListener('logo-updated', handleLogoUpdate);
    };
  }, []);

  async function loadBusinessSettings() {
    try {
      const { data } = await supabase
        .from('business_settings')
        .select('logo_url, admin_contact_email')
        .maybeSingle();

      if (data) {
        if (data.logo_url) {
          setLogoUrl(data.logo_url);
        }
        if (data.admin_contact_email) {
          setAdminEmail(data.admin_contact_email);
        }
      }
    } catch (error) {
      console.error('Error loading business settings:', error);
    }
  }

  async function loadMarketData() {
    try {
      const [pricesResult, ratesResult] = await Promise.all([
        supabase
          .from('metal_prices_history')
          .select('metal_type, spot_price, price_per_oz, high_24h, low_24h')
          .order('timestamp', { ascending: false })
          .limit(5),
        supabase
          .from('currency_exchange_rates')
          .select('base_currency, target_currency, rate')
          .order('timestamp', { ascending: false })
          .limit(4)
      ]);

      if (pricesResult.data && pricesResult.data.length > 0) {
        const uniquePrices = new Map();
        pricesResult.data.forEach(item => {
          if (!uniquePrices.has(item.metal_type)) {
            const pricePerGram = parseFloat(item.price_per_oz) / 31.1035;
            const high = parseFloat(item.high_24h) / 31.1035;
            const low = parseFloat(item.low_24h) / 31.1035;
            const change = pricePerGram - low;

            const displayNames: { [key: string]: string } = {
              'XAU': 'Gold',
              'XAG': 'Silver',
              'XPT': 'Platinum',
              'XPD': 'Palladium',
              'XRH': 'Rhodium'
            };

            uniquePrices.set(item.metal_type, {
              metal: item.metal_type,
              displayName: displayNames[item.metal_type] || item.metal_type,
              price: pricePerGram,
              change: ((change / low) * 100)
            });
          }
        });
        setMetalPrices(Array.from(uniquePrices.values()));
      }

      if (ratesResult.data && ratesResult.data.length > 0) {
        const uniqueRates = new Map();
        ratesResult.data.forEach(item => {
          const key = `${item.base_currency}-${item.target_currency}`;
          if (!uniqueRates.has(key)) {
            uniqueRates.set(key, {
              from: item.base_currency,
              to: item.target_currency,
              rate: parseFloat(item.rate)
            });
          }
        });
        setExchangeRates(Array.from(uniqueRates.values()));
      }
    } catch (error) {
      console.error('Error loading market data:', error);
    } finally {
      setDataLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { error } = await signIn(email, password);

    if (error) {
      setError('Invalid email or password. Please try again.');
      setLoading(false);
    }
  };

  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex overflow-hidden">
      <div className="flex-1 flex flex-col lg:flex-row">
        <div className="lg:w-[45%] bg-gradient-to-br from-slate-800/50 to-slate-900/50 backdrop-blur-xl border-r border-slate-700/50 flex flex-col">
          <div className="flex-1 flex flex-col justify-center px-8 lg:px-12 py-8 max-h-screen overflow-hidden">
            <div className="max-w-xl mx-auto w-full space-y-6">
              {logoUrl && (
                <div className="mb-6">
                  <div className="bg-gradient-to-br from-slate-800/20 via-slate-900/30 to-slate-800/20 backdrop-blur-sm rounded-2xl overflow-hidden border border-slate-600/20 shadow-2xl h-[200px]">
                    <img
                      src={logoUrl}
                      alt="Company Logo"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              )}

              <div className="bg-gradient-to-br from-slate-700/30 to-slate-800/30 backdrop-blur-md rounded-2xl p-6 border border-slate-600/50 shadow-2xl">
                {dataLoading ? (
                  <div className="text-center py-8">
                    <Loader className="w-6 h-6 text-slate-400 animate-spin mx-auto" />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold text-slate-300 mb-3">Metal Prices</h3>
                      {metalPrices.map((metal) => (
                        <div
                          key={metal.metal}
                          className="bg-slate-900/40 backdrop-blur-sm rounded-lg p-3 hover:bg-slate-900/60 transition-all border border-slate-600/30"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1 text-center">
                              <div className="text-sm font-medium text-slate-300">{metal.displayName}</div>
                              <div className="text-xs text-slate-400">per gram</div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-bold text-white">
                                ${metal.price.toFixed(2)}
                              </div>
                              <div className={`flex items-center gap-1 justify-end text-xs font-medium ${
                                metal.change >= 0 ? 'text-green-400' : 'text-red-400'
                              }`}>
                                {metal.change >= 0 ? (
                                  <TrendingUp className="w-3 h-3" />
                                ) : (
                                  <TrendingDown className="w-3 h-3" />
                                )}
                                <span>
                                  {metal.change >= 0 ? '+' : ''}{metal.change.toFixed(2)}%
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold text-slate-300 mb-3">Exchange Rates</h3>
                      {exchangeRates.map((rate, idx) => (
                        <div
                          key={idx}
                          className="bg-slate-900/40 backdrop-blur-sm rounded-lg p-3 hover:bg-slate-900/60 transition-all border border-slate-600/30"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1 text-center text-sm font-medium text-slate-300">
                              {rate.from} → {rate.to}
                            </div>
                            <div className="text-lg font-bold text-white">
                              {rate.rate.toFixed(2)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:w-[55%] flex items-center justify-center p-8 lg:p-12">
          <div className="w-full max-w-md">
            <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
              <div className="bg-gradient-to-r from-green-600 to-green-700 py-3 px-5 text-center flex items-center justify-center">
                <img
                  src="/MONTUREsmalltrasparanteback copy.png"
                  alt="Monture By Caliskan Jewelry"
                  className="w-full max-w-[220px] h-auto"
                />
              </div>

              <div className="p-4">
                <div className="text-center mb-3">
                  <p className="text-slate-400 text-[10px] font-light tracking-[0.1em] uppercase">{currentDate}</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-2.5">
                  {error && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-2 flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-red-600 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-[11px] text-red-800 font-medium">{error}</p>
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="email" className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                      </div>
                      <input
                        id="email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="block w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all text-xs"
                        placeholder="your@email.com"
                        autoComplete="email"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="password" className="block text-xs font-semibold text-slate-700 mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                        <Lock className="h-3.5 w-3.5 text-slate-400" />
                      </div>
                      <input
                        id="password"
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="block w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all text-xs"
                        placeholder="Enter your password"
                        autoComplete="current-password"
                      />
                    </div>
                  </div>

                  <div className="flex items-center pt-0.5">
                    <input
                      id="remember-me"
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-3.5 h-3.5 text-green-600 bg-slate-50 border-slate-300 rounded focus:ring-green-500 focus:ring-2"
                    />
                    <label htmlFor="remember-me" className="ml-1.5 block text-xs text-slate-700">
                      Remember me
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-green-600 to-green-700 text-white font-semibold py-2 px-4 rounded-lg hover:from-green-700 hover:to-green-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2 text-sm"
                  >
                    {loading ? (
                      <>
                        <Loader className="w-4 h-4 animate-spin" />
                        <span className="text-xs">Signing in...</span>
                      </>
                    ) : (
                      <span className="text-xs font-semibold">Sign In</span>
                    )}
                  </button>
                </form>

                <div className="mt-3 pt-2.5 border-t border-slate-200">
                  <p className="text-center text-[10px] text-slate-500">
                    Need access? Contact{' '}
                    <a
                      href={`mailto:${adminEmail}`}
                      className="text-green-600 hover:text-green-700 font-medium transition-colors"
                    >
                      {adminEmail}
                    </a>
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 text-center">
              <p className="text-xs text-slate-400">
                &copy; {new Date().getFullYear()} By Caliskan Jewelry. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
