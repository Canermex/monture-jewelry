import { useEffect, useState } from 'react';
import {
  BarChart3, RefreshCw, FileText, TrendingUp, Package, Gem,
  Activity, Clock, Wrench, Box,
  ArrowUpRight, ArrowDownRight, User, Loader2
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { generateOrderPDFPreview } from '../lib/pdfGenerator';
import { useAuth } from '../contexts/AuthContext';

interface Stats {
  totalStlFiles: number;
  totalLooseStones: number;
  availableStones: number;
  pendingOrders: number;
  inProductionOrders: number;
  completedOrders: number;
  totalRevenue: number;
  recentUploads: number;
}

interface ActivityLog {
  id: string;
  user_id: string;
  action_type: string;
  entity_type: string;
  description: string;
  created_at: string;
  user_name?: string;
}

interface WorkshopActivity {
  id: string;
  operation_number: string;
  status: string;
  workshop_name?: string;
  updated_at: string;
}

interface InventoryMovement {
  id: string;
  description: string;
  type: 'stone' | 'item';
  change: 'added' | 'updated' | 'removed';
  created_at: string;
}

function Dashboard() {
  const { appUser } = useAuth();
  const [stats, setStats] = useState<Stats>({
    totalStlFiles: 0,
    totalLooseStones: 0,
    availableStones: 0,
    pendingOrders: 0,
    inProductionOrders: 0,
    completedOrders: 0,
    totalRevenue: 0,
    recentUploads: 0,
  });
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [workshopActivity, setWorkshopActivity] = useState<WorkshopActivity[]>([]);
  const [inventoryMovements, setInventoryMovements] = useState<InventoryMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingPdfFor, setGeneratingPdfFor] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  async function loadDashboardData() {
    try {
      setLoading(true);

      const [stlFiles, looseStones, orders, logs, workshops] = await Promise.all([
        supabase.from('stl_files').select('id, created_at', { count: 'exact' }),
        supabase.from('loose_stones').select('id, status, total_price', { count: 'exact' }),
        supabase.from('workshop_orders').select('id, status, operation_number, workshop_id, updated_at', { count: 'exact' }),
        supabase
          .from('activity_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(20),
        supabase.from('workshops_directory').select('id, name'),
      ]);

      const now = new Date();
      const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const recentUploads = stlFiles.data?.filter(f => new Date(f.created_at) > last7Days).length || 0;

      const availableStones = looseStones.data?.filter(s => s.status === 'AVAILABLE').length || 0;
      const pendingOrders = orders.data?.filter(o => o.status === 'PENDING').length || 0;
      const inProductionOrders = orders.data?.filter(o => o.status === 'IN_PRODUCTION').length || 0;
      const completedOrders = orders.data?.filter(o => o.status === 'COMPLETED').length || 0;

      const totalRevenue = looseStones.data?.reduce((sum, stone) => {
        return sum + (stone.total_price || 0);
      }, 0) || 0;

      setStats({
        totalStlFiles: stlFiles.count || 0,
        totalLooseStones: looseStones.count || 0,
        availableStones,
        pendingOrders,
        inProductionOrders,
        completedOrders,
        totalRevenue,
        recentUploads,
      });

      const workshopsMap = new Map(workshops.data?.map(w => [w.id, w.name]) || []);

      const recentWorkshopActivity: WorkshopActivity[] = orders.data
        ?.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
        .slice(0, 8)
        .map(order => ({
          id: order.id,
          operation_number: order.operation_number,
          status: order.status,
          workshop_name: order.workshop_id ? workshopsMap.get(order.workshop_id) : undefined,
          updated_at: order.updated_at,
        })) || [];

      setWorkshopActivity(recentWorkshopActivity);

      const userIds = [...new Set(logs.data?.map(l => l.user_id).filter(Boolean) || [])];
      const { data: users } = await supabase
        .from('app_users')
        .select('id, full_name')
        .in('id', userIds);

      const usersMap = new Map(users?.map(u => [u.id, u.full_name]) || []);

      const enrichedLogs: ActivityLog[] = logs.data?.map(log => ({
        ...log,
        user_name: log.user_id ? usersMap.get(log.user_id) : 'System',
      })) || [];

      setActivityLogs(enrichedLogs);

      const inventoryLogs = enrichedLogs
        .filter(log => log.entity_type === 'loose_stone' || log.entity_type === 'stl_file')
        .slice(0, 8)
        .map(log => ({
          id: log.id,
          description: log.description,
          type: log.entity_type === 'loose_stone' ? 'stone' as const : 'item' as const,
          change: log.action_type === 'create' ? 'added' as const :
                  log.action_type === 'update' ? 'updated' as const : 'removed' as const,
          created_at: log.created_at,
        }));

      setInventoryMovements(inventoryLogs);

    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  }

  function navigateToReports() {
    const event = new CustomEvent('navigate-to-reports');
    window.dispatchEvent(event);
  }

  function navigateToMarketPrices() {
    const event = new CustomEvent('navigate-to-market-prices');
    window.dispatchEvent(event);
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'COMPLETED': return 'bg-green-100 text-green-800 border-green-300';
      case 'IN_PRODUCTION': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'PENDING': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'SHIPPED': return 'bg-purple-100 text-purple-800 border-purple-300';
      default: return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  }

  function getActionIcon(actionType: string) {
    switch (actionType) {
      case 'create': return <ArrowUpRight className="w-4 h-4 text-green-600" />;
      case 'update': return <RefreshCw className="w-4 h-4 text-blue-600" />;
      case 'delete': return <ArrowDownRight className="w-4 h-4 text-red-600" />;
      case 'assign': return <Wrench className="w-4 h-4 text-orange-600" />;
      default: return <Activity className="w-4 h-4 text-slate-300" />;
    }
  }

  function formatTimeAgo(date: string) {
    const now = new Date();
    const then = new Date(date);
    const seconds = Math.floor((now.getTime() - then.getTime()) / 1000);

    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    return then.toLocaleDateString();
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 text-green-400 animate-spin" />
          <p className="text-slate-300 text-sm font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
        <div className="flex items-center justify-end">
          <button
            onClick={() => loadDashboardData()}
            className="flex items-center gap-2 px-3 py-1.5 bg-slate-700/50 border border-slate-600/50 rounded-lg hover:bg-slate-700 transition-colors text-slate-300 hover:text-white text-sm"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-4 text-white shadow-md">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-[10px] font-medium text-blue-100 uppercase tracking-wide">Catalog Items</p>
                <p className="text-2xl font-bold mt-1">{stats.totalStlFiles}</p>
                <p className="text-[10px] text-blue-100 mt-1 flex items-center gap-1">
                  <ArrowUpRight className="w-2.5 h-2.5" />
                  {stats.recentUploads} added this week
                </p>
              </div>
              <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-lg flex items-center justify-center">
                <Box className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-4 text-white shadow-md">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-[10px] font-medium text-green-100 uppercase tracking-wide">Stone Inventory</p>
                <p className="text-2xl font-bold mt-1">{stats.totalLooseStones}</p>
                <p className="text-[10px] text-green-100 mt-1">{stats.availableStones} available</p>
              </div>
              <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-lg flex items-center justify-center">
                <Gem className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg p-4 text-white shadow-md">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-[10px] font-medium text-orange-100 uppercase tracking-wide">Active Orders</p>
                <p className="text-2xl font-bold mt-1">
                  {stats.pendingOrders + stats.inProductionOrders}
                </p>
                <p className="text-[10px] text-orange-100 mt-1">{stats.completedOrders} completed</p>
              </div>
              <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-slate-700 to-slate-800 rounded-lg p-4 text-white shadow-md">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-[10px] font-medium text-slate-300 uppercase tracking-wide">Inventory Value</p>
                <p className="text-2xl font-bold mt-1">${(stats.totalRevenue / 1000).toFixed(1)}K</p>
                <p className="text-[10px] text-slate-300 mt-1">${stats.totalRevenue.toFixed(2)} total</p>
              </div>
              <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-lg flex items-center justify-center">
                <span className="text-xl font-bold">$</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-800/50 backdrop-blur-md rounded-xl shadow-lg border border-slate-700/50 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-bold text-white">Recent Activity</h2>
              </div>
              <span className="text-xs text-slate-500">{activityLogs.length} events</span>
            </div>
            {activityLogs.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">No recent activity</p>
            ) : (
              <div className="max-h-[400px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-800/50 pr-2">
                <div className="space-y-2">
                  {activityLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start gap-3 p-3 bg-slate-900/40 rounded-lg hover:bg-slate-900/60 transition-colors"
                    >
                      <div className="flex-shrink-0 mt-0.5">
                        {getActionIcon(log.action_type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white font-medium">{log.description}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-slate-500 flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {log.user_name || 'System'}
                          </span>
                          <span className="text-xs text-slate-500">•</span>
                          <span className="text-xs text-slate-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatTimeAgo(log.created_at)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-slate-800/50 backdrop-blur-md rounded-xl shadow-lg border border-slate-700/50 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Wrench className="w-5 h-5 text-orange-600" />
                <h2 className="text-lg font-bold text-white">Workshop Activity</h2>
              </div>
              <span className="text-xs text-slate-500">{workshopActivity.length} orders</span>
            </div>
            {workshopActivity.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">No workshop orders yet</p>
            ) : (
              <div className="max-h-[400px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-800/50 pr-2">
                <div className="space-y-2">
                  {workshopActivity.map((order) => (
                  <button
                    key={order.id}
                    onClick={async () => {
                      setGeneratingPdfFor(order.id);
                      try {
                        const { data: workshopOrder, error: wsError } = await supabase
                          .from('workshop_orders')
                          .select('*, pdf_url')
                          .eq('id', order.id)
                          .maybeSingle();

                        if (wsError) throw wsError;

                        if (workshopOrder?.pdf_url) {
                          const base64Response = await fetch(workshopOrder.pdf_url);
                          const blob = await base64Response.blob();
                          const pdfUrl = URL.createObjectURL(blob);
                          window.open(pdfUrl, '_blank');
                        } else {
                          const { data: fullOrder, error } = await supabase
                            .from('workshop_orders')
                            .select('*')
                            .eq('id', order.id)
                            .single();

                          if (error) throw error;

                          const { data: orderItems } = await supabase
                            .from('workshop_order_items')
                            .select('*, stl_files (*)')
                            .eq('order_id', order.id);

                          const { data: workshop } = await supabase
                            .from('workshops')
                            .select('*')
                            .eq('id', fullOrder.workshop_id)
                            .maybeSingle();

                          const { data: orderStones } = await supabase
                            .from('workshop_order_stones')
                            .select('*')
                            .eq('order_id', order.id);

                          const pdf = await generateOrderPDFPreview(fullOrder, orderItems || [], workshop, orderStones || []);
                          const pdfBlob = pdf.output('blob');
                          const pdfUrl = URL.createObjectURL(pdfBlob);
                          window.open(pdfUrl, '_blank');
                        }
                      } catch (error) {
                        console.error('Error opening PDF:', error);
                        alert('Error opening order PDF. Please try again.');
                      } finally {
                        setGeneratingPdfFor(null);
                      }
                    }}
                    disabled={generatingPdfFor === order.id}
                    className="w-full flex items-center justify-between p-3 bg-slate-900/40 rounded-lg hover:bg-slate-900/60 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait"
                  >
                    <div className="flex-1 text-left">
                      <p className="text-sm font-medium text-white">Order #{order.operation_number}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        {order.workshop_name || 'Unassigned'} • {formatTimeAgo(order.updated_at)}
                      </p>
                    </div>
                    {generatingPdfFor === order.id ? (
                      <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
                    ) : (
                      <span className={`px-2 py-1 text-xs font-medium rounded-full border ${getStatusColor(order.status)}`}>
                        {order.status}
                      </span>
                    )}
                  </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-800/50 backdrop-blur-md rounded-xl shadow-lg border border-slate-700/50 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-green-600" />
                <h2 className="text-lg font-bold text-white">Inventory Movements</h2>
              </div>
              <span className="text-xs text-slate-500">Last {inventoryMovements.length}</span>
            </div>
            {inventoryMovements.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">No inventory changes</p>
            ) : (
              <div className="max-h-[400px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-800/50 pr-2">
                <div className="space-y-2">
                  {inventoryMovements.map((movement) => (
                    <div
                      key={movement.id}
                      className="flex items-center gap-3 p-3 bg-slate-900/40 rounded-lg hover:bg-slate-900/60 transition-colors"
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        movement.change === 'added' ? 'bg-green-100' :
                        movement.change === 'updated' ? 'bg-blue-100' : 'bg-red-100'
                      }`}>
                        {movement.type === 'stone' ? (
                          <Gem className={`w-4 h-4 ${
                            movement.change === 'added' ? 'text-green-600' :
                            movement.change === 'updated' ? 'text-blue-600' : 'text-red-600'
                          }`} />
                        ) : (
                          <Box className={`w-4 h-4 ${
                            movement.change === 'added' ? 'text-green-600' :
                            movement.change === 'updated' ? 'text-blue-600' : 'text-red-600'
                          }`} />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-white">{movement.description}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{formatTimeAgo(movement.created_at)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-slate-800/50 backdrop-blur-md rounded-xl shadow-lg border border-slate-700/50 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white">Quick Actions</h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={navigateToReports}
                className="flex flex-col items-center justify-center gap-2 p-4 bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-xl hover:from-slate-800 hover:to-slate-700 transition-all shadow-md hover:shadow-lg"
              >
                <FileText className="w-6 h-6" />
                <span className="text-sm font-medium">Reports</span>
              </button>
              <button
                onClick={navigateToMarketPrices}
                className="flex flex-col items-center justify-center gap-2 p-4 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all shadow-md hover:shadow-lg"
              >
                <TrendingUp className="w-6 h-6" />
                <span className="text-sm font-medium">Market Prices</span>
              </button>
              <button
                className="flex flex-col items-center justify-center gap-2 p-4 bg-gradient-to-br from-green-600 to-green-700 text-white rounded-xl hover:from-green-700 hover:to-green-800 transition-all shadow-md hover:shadow-lg"
              >
                <Gem className="w-6 h-6" />
                <span className="text-sm font-medium">Inventory</span>
              </button>
              <button
                className="flex flex-col items-center justify-center gap-2 p-4 bg-gradient-to-br from-orange-600 to-orange-700 text-white rounded-xl hover:from-orange-700 hover:to-orange-800 transition-all shadow-md hover:shadow-lg"
              >
                <BarChart3 className="w-6 h-6" />
                <span className="text-sm font-medium">Analytics</span>
              </button>
            </div>
          </div>
        </div>

    </div>
  );
}

export default Dashboard;
