import { useState, useEffect } from 'react';
import { Gem, FileText, BarChart3, Download, Image, Settings as SettingsIcon, BookOpen, Box, Layers, TrendingUp, FileBarChart, LogOut } from 'lucide-react';
import UnifiedCatalog from './components/UnifiedCatalog';
import LooseStonesManager from './components/LooseStonesManager';
import OrdersManager from './components/OrdersManager';
import Dashboard from './components/Dashboard';
import UnifiedScraper from './components/UnifiedScraper';
import DesignGallery from './components/DesignGallery';
import Settings from './components/Settings';
import MarketPrices from './components/MarketPrices';
import ReportsManager from './components/ReportsManager';
import LoginPage from './components/LoginPage';
import { DialogProvider } from './lib/useDialog';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { supabase } from './lib/supabase';

type Tab = 'dashboard' | 'market-prices' | 'all' | 'catalog' | '3d-library' | 'loose-stones' | 'orders' | 'scraper' | 'gallery' | 'reports' | 'settings' | 'business-settings';

function AppContent() {
  const { user, appUser, loading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    const handleNavigateMarketPrices = () => {
      setActiveTab('market-prices');
    };
    const handleNavigateReports = () => {
      setActiveTab('reports');
    };
    window.addEventListener('navigate-to-market-prices', handleNavigateMarketPrices);
    window.addEventListener('navigate-to-reports', handleNavigateReports);
    return () => {
      window.removeEventListener('navigate-to-market-prices', handleNavigateMarketPrices);
      window.removeEventListener('navigate-to-reports', handleNavigateReports);
    };
  }, []);

  useEffect(() => {
    loadLogo();

    const handleLogoUpdate = (event: any) => {
      const { logoUrl } = event.detail;
      setLogoUrl(logoUrl);
    };

    window.addEventListener('logo-updated', handleLogoUpdate);
    return () => {
      window.removeEventListener('logo-updated', handleLogoUpdate);
    };
  }, []);

  async function loadLogo() {
    try {
      const { data } = await supabase
        .from('business_settings')
        .select('logo_url')
        .maybeSingle();

      if (data?.logo_url) {
        setLogoUrl(data.logo_url);
      }
    } catch (error) {
      console.error('Error loading logo:', error);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          {logoUrl ? (
            <div className="w-32 h-32 animate-pulse mx-auto mb-4 flex items-center justify-center">
              <img
                src={logoUrl}
                alt="Company Logo"
                className="w-full h-full object-contain"
                style={{ mixBlendMode: 'screen' }}
              />
            </div>
          ) : (
            <div className="w-20 h-20 bg-gradient-to-br from-green-600 to-green-700 rounded-2xl shadow-lg animate-pulse mx-auto mb-4 flex items-center justify-center">
              <Gem className="w-10 h-10 text-white" />
            </div>
          )}
          <p className="text-slate-300 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user || !appUser) {
    return <LoginPage />;
  }

  const tabs = [
    { id: 'dashboard' as Tab, label: 'Dashboard', icon: BarChart3 },
    { id: 'all' as Tab, label: 'All', icon: Layers },
    { id: 'catalog' as Tab, label: 'Catalog', icon: BookOpen },
    { id: '3d-library' as Tab, label: '3D Library', icon: Box },
    { id: 'loose-stones' as Tab, label: 'Stone Inventory', icon: Gem },
    { id: 'orders' as Tab, label: 'Workshop Orders', icon: FileText },
    { id: 'gallery' as Tab, label: 'Design Gallery', icon: Image },
    { id: 'scraper' as Tab, label: 'Import Scraper', icon: Download },
  ];

  return (
    <DialogProvider>
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        <header className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border-b border-slate-700/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between py-3">
              <div className="flex items-center">
                {logoUrl ? (
                  <div className="h-20 w-64 bg-gradient-to-br from-slate-800/20 via-slate-900/30 to-slate-800/20 backdrop-blur-sm rounded-lg overflow-hidden border border-slate-700/20 shadow-lg">
                    <img
                      src={logoUrl}
                      alt="Company Logo"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <Gem className="w-12 h-12 text-green-500" />
                    <h1 className="text-5xl font-bold text-white tracking-tight">ByCaliskan</h1>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <div className="text-right">
                  <p className="text-sm font-medium text-white">{appUser.full_name}</p>
                  <p className="text-xs text-slate-400 capitalize">{appUser.role}</p>
                </div>
                <button
                  onClick={() => setActiveTab('business-settings')}
                  className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-900/20 rounded-lg transition-colors"
                  title="Settings"
                >
                  <SettingsIcon className="w-5 h-5" />
                </button>
                <button
                  onClick={signOut}
                  className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </header>

        <nav className="bg-gradient-to-br from-slate-800/30 to-slate-900/30 backdrop-blur-md border-b border-slate-700/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex space-x-8 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center space-x-2 px-3 py-4 border-b-2 text-sm font-medium transition-all whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'border-green-500 text-green-400'
                        : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'market-prices' && <MarketPrices />}
          {activeTab === 'all' && <UnifiedCatalog filterMode="all" title="All" />}
          {activeTab === 'catalog' && <UnifiedCatalog filterMode="no-3d" title="Catalog" />}
          {activeTab === '3d-library' && <UnifiedCatalog filterMode="3d-only" title="3D Library" />}
          {activeTab === 'loose-stones' && <LooseStonesManager />}
          {activeTab === 'orders' && <OrdersManager />}
          {activeTab === 'gallery' && <DesignGallery />}
          {activeTab === 'reports' && <ReportsManager />}
          {activeTab === 'scraper' && <UnifiedScraper />}
          {activeTab === 'settings' && <Settings />}
          {activeTab === 'business-settings' && <Settings />}
        </main>
      </div>
    </DialogProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
