import { useEffect, useState } from 'react';
import { X, Package, Gem, Clock, Calendar, FileText } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { FabricationOrder, StlFile, OrderStone, LooseStone, StlStoneRequirement, OrderHistory } from '../lib/database.types';

interface OrderWithStl extends FabricationOrder {
  stl_file?: StlFile;
}

interface OrderStoneWithDetails extends OrderStone {
  stone?: LooseStone;
  requirement?: StlStoneRequirement;
}

interface Props {
  order: OrderWithStl;
  onClose: () => void;
}

function OrderDetails({ order, onClose }: Props) {
  const [orderStones, setOrderStones] = useState<OrderStoneWithDetails[]>([]);
  const [history, setHistory] = useState<OrderHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrderDetails();
  }, [order.id]);

  async function loadOrderDetails() {
    try {
      const [workshopStonesResult, orderStonesResult, historyResult] = await Promise.all([
        supabase
          .from('workshop_order_stones')
          .select('*')
          .eq('order_id', order.id),
        supabase
          .from('order_stones')
          .select(`
            *,
            stone:loose_stones(*),
            requirement:stl_stone_requirements(*)
          `)
          .eq('order_id', order.id),
        supabase
          .from('order_history')
          .select('*')
          .eq('order_id', order.id)
          .order('created_at', { ascending: false }),
      ]);

      const workshopStones = workshopStonesResult.data || [];
      const fabricationStones = orderStonesResult.data as OrderStoneWithDetails[] || [];

      setOrderStones(workshopStones.length > 0 ? workshopStones as any : fabricationStones);
      setHistory(historyResult.data || []);
    } catch (error) {
      console.error('Error loading order details:', error);
    } finally {
      setLoading(false);
    }
  }

  const totalCost = orderStones.reduce((sum, os) => {
    if (os.stone?.price_per_ct && os.stone?.carat_weight) {
      return sum + (os.stone.price_per_ct * os.stone.carat_weight * os.quantity_used);
    }
    return sum;
  }, 0);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'IN_PRODUCTION':
        return 'bg-blue-100 text-blue-800';
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-slate-200 max-h-[90vh] overflow-y-auto">
      <div className="sticky top-0 bg-white flex items-center justify-between p-6 border-b border-slate-200 z-10">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{order.order_number}</h2>
          <p className="text-sm text-slate-600 mt-1">Order Details</p>
        </div>
        <button
          onClick={onClose}
          className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <X className="w-5 h-5 text-slate-600" />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-50 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-3">
                <Package className="w-5 h-5 text-slate-600" />
                <h3 className="font-semibold text-slate-900">Order Information</h3>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Order Number:</span>
                  <span className="font-medium text-slate-900">{order.order_number}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-600">Status:</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                    {order.status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Created:</span>
                  <span className="font-medium text-slate-900">
                    {new Date(order.created_at).toLocaleString()}
                  </span>
                </div>
                {order.due_date && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Due Date:</span>
                    <span className="font-medium text-slate-900">
                      {new Date(order.due_date).toLocaleDateString()}
                    </span>
                  </div>
                )}
                {order.completed_date && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Completed:</span>
                    <span className="font-medium text-green-600">
                      {new Date(order.completed_date).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {order.stl_file && (
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-3">
                  <Package className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-blue-900">STL Model</h3>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-blue-700">Model Number:</span>
                    <span className="font-medium text-blue-900">{order.stl_file.model_number}</span>
                  </div>
                  {order.stl_file.description && (
                    <div className="flex justify-between">
                      <span className="text-blue-700">Description:</span>
                      <span className="font-medium text-blue-900">{order.stl_file.description}</span>
                    </div>
                  )}
                  {order.stl_file.ring_size && (
                    <div className="flex justify-between">
                      <span className="text-blue-700">Ring Size:</span>
                      <span className="font-medium text-blue-900">{order.stl_file.ring_size}</span>
                    </div>
                  )}
                  {order.stl_file.band_width && (
                    <div className="flex justify-between">
                      <span className="text-blue-700">Band Width:</span>
                      <span className="font-medium text-blue-900">{order.stl_file.band_width}mm</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {order.workshop_notes && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <FileText className="w-5 h-5 text-yellow-700" />
                <h3 className="font-semibold text-yellow-900">Workshop Notes</h3>
              </div>
              <p className="text-sm text-yellow-800">{order.workshop_notes}</p>
            </div>
          )}

          <div>
            <div className="flex items-center space-x-2 mb-4">
              <Gem className="w-5 h-5 text-slate-600" />
              <h3 className="font-semibold text-slate-900">Stones Used</h3>
            </div>

            {orderStones.length === 0 ? (
              <div className="bg-slate-50 rounded-lg p-6 text-center">
                <p className="text-slate-600">No stones assigned to this order</p>
              </div>
            ) : (
              <div className="space-y-3">
                {orderStones.map((os: any) => (
                  <div key={os.id} className="bg-white border border-slate-200 rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h4 className="font-semibold text-slate-900">
                          {os.stone_type || os.requirement?.stone_type} - {os.shape || os.requirement?.shape || 'UNKNOWN'}
                        </h4>
                        {(os.position || os.requirement?.position) && (
                          <p className="text-xs text-slate-600 mt-1">Position: {os.position || os.requirement?.position}</p>
                        )}
                        {os.barcode && (
                          <p className="text-xs text-slate-500 font-mono mt-1">ID: {os.barcode}</p>
                        )}
                      </div>
                      <span className="text-sm font-medium text-slate-900">Qty: {os.quantity || os.quantity_used}</span>
                    </div>

                    <div className="bg-slate-50 rounded p-3 space-y-1 text-xs">
                      {os.dimensions && (
                        <div className="flex justify-between">
                          <span className="text-slate-600">Dimensions:</span>
                          <span className="font-medium text-slate-900">{os.dimensions}</span>
                        </div>
                      )}
                      {os.size && (
                        <div className="flex justify-between">
                          <span className="text-slate-600">Size:</span>
                          <span className="font-medium text-slate-900">{os.size}</span>
                        </div>
                      )}
                      {os.carat_weight && (
                        <div className="flex justify-between">
                          <span className="text-slate-600">Carat:</span>
                          <span className="font-medium text-slate-900">{os.carat_weight} ct</span>
                        </div>
                      )}
                      {os.color && (
                        <div className="flex justify-between">
                          <span className="text-slate-600">Color:</span>
                          <span className="font-medium text-slate-900">{os.color}</span>
                        </div>
                      )}
                      {os.clarity && (
                        <div className="flex justify-between">
                          <span className="text-slate-600">Clarity:</span>
                          <span className="font-medium text-slate-900">{os.clarity}</span>
                        </div>
                      )}
                      {os.price_per_carat && (
                        <div className="flex justify-between">
                          <span className="text-slate-600">Price/ct:</span>
                          <span className="font-medium text-slate-900">${os.price_per_carat.toFixed(2)}</span>
                        </div>
                      )}
                      {os.total_price && (
                        <div className="flex justify-between">
                          <span className="text-slate-600">Total:</span>
                          <span className="font-semibold text-emerald-700">${os.total_price.toFixed(2)}</span>
                        </div>
                      )}
                      {os.stone && (
                        <>
                          {os.stone.queen_id && (
                            <div className="flex justify-between">
                              <span className="text-slate-600">Queen ID:</span>
                              <span className="font-medium text-slate-900">{os.stone.queen_id}</span>
                            </div>
                          )}
                          {os.stone.size && (
                            <div className="flex justify-between">
                              <span className="text-slate-600">Size:</span>
                              <span className="font-medium text-slate-900">{os.stone.size}</span>
                            </div>
                          )}
                          {os.stone.carat_weight && (
                            <div className="flex justify-between">
                              <span className="text-slate-600">Carat:</span>
                              <span className="font-medium text-slate-900">{os.stone.carat_weight} ct</span>
                            </div>
                          )}
                          {os.stone.price_per_ct && os.stone.carat_weight && (
                            <div className="flex justify-between">
                              <span className="text-slate-600">Cost:</span>
                              <span className="font-medium text-green-600">
                                ${(os.stone.price_per_ct * os.stone.carat_weight * os.quantity_used).toFixed(2)}
                              </span>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}

                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-green-900">Total Estimated Cost:</span>
                    <span className="text-2xl font-bold text-green-600">${totalCost.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {history.length > 0 && (
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Clock className="w-5 h-5 text-slate-600" />
                <h3 className="font-semibold text-slate-900">Order History</h3>
              </div>
              <div className="space-y-2">
                {history.map((h) => (
                  <div key={h.id} className="bg-slate-50 rounded-lg p-3 text-sm">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-slate-900">{h.action}</span>
                      <span className="text-xs text-slate-600">
                        {new Date(h.created_at).toLocaleString()}
                      </span>
                    </div>
                    {h.details && Object.keys(h.details).length > 0 && (
                      <div className="text-xs text-slate-600 mt-1">
                        {JSON.stringify(h.details, null, 2)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex space-x-3 pt-4 border-t border-slate-200">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default OrderDetails;
