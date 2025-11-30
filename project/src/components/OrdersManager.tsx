import { useEffect, useState } from 'react';
import { Plus, Search, Eye, FileText, CheckCircle, Clock, XCircle, Download, Printer } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { FabricationOrder, StlFile } from '../lib/database.types';
import MultiOrderManager from './MultiOrderManager';
import OrderDetails from './OrderDetails';
import { generateOrderPDFPreview } from '../lib/pdfGenerator';
import PDFPreviewModal from './PDFPreviewModal';
import ThermalReceiptModal from './ThermalReceiptModal';
import type { jsPDF } from 'jspdf';

interface OrderWithStl extends FabricationOrder {
  stl_file?: StlFile;
}

function OrdersManager() {
  const [orders, setOrders] = useState<OrderWithStl[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<OrderWithStl | null>(null);
  const [pdfPreview, setPdfPreview] = useState<{ pdf: jsPDF; filename: string } | null>(null);
  const [thermalReceipt, setThermalReceipt] = useState<{ order: OrderWithStl; orderItems: any[]; workshop: any } | null>(null);

  useEffect(() => {
    loadOrders();
  }, []);

  async function loadOrders() {
    try {
      const { data, error } = await supabase
        .from('workshop_orders')
        .select(`
          *,
          stl_file:stl_files(*)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data as OrderWithStl[] || []);
    } catch (error) {
      console.error('Error loading orders:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(orderId: string, newStatus: string) {
    try {
      const currentOrder = orders.find((o) => o.id === orderId);
      const updates: any = { status: newStatus };
      if (newStatus === 'COMPLETED') {
        updates.completed_date = new Date().toISOString().split('T')[0];
      }

      const { error } = await supabase
        .from('workshop_orders')
        .update(updates)
        .eq('id', orderId);

      if (error) throw error;

      if (newStatus === 'COMPLETED') {
        const { data: orderStones } = await supabase
          .from('workshop_order_stones')
          .select('*')
          .eq('order_id', orderId);

        if (orderStones) {
          for (const stone of orderStones) {
            if (stone.stone_id) {
              const { data: currentStone } = await supabase
                .from('loose_stones')
                .select('quantity_reserved, quantity_used')
                .eq('id', stone.stone_id)
                .single();

              if (currentStone) {
                await supabase
                  .from('loose_stones')
                  .update({
                    quantity_reserved: Math.max(0, (currentStone.quantity_reserved || 0) - stone.quantity),
                    quantity_used: (currentStone.quantity_used || 0) + stone.quantity
                  })
                  .eq('id', stone.stone_id);
              }
            }
          }
        }
      } else if (newStatus === 'CANCELLED' && currentOrder?.status === 'PENDING') {
        const { data: orderStones } = await supabase
          .from('workshop_order_stones')
          .select('*')
          .eq('order_id', orderId);

        if (orderStones) {
          for (const stone of orderStones) {
            if (stone.stone_id) {
              const { data: currentStone } = await supabase
                .from('loose_stones')
                .select('quantity_reserved')
                .eq('id', stone.stone_id)
                .single();

              if (currentStone) {
                await supabase
                  .from('loose_stones')
                  .update({
                    quantity_reserved: Math.max(0, (currentStone.quantity_reserved || 0) - stone.quantity)
                  })
                  .eq('id', stone.stone_id);
              }
            }
          }
        }
      }

      await supabase.from('order_history').insert([
        {
          order_id: orderId,
          action: 'STATUS_CHANGED',
          details: { old_status: currentOrder?.status, new_status: newStatus },
        },
      ]);

      await loadOrders();
    } catch (error) {
      console.error('Error updating order status:', error);
      alert('Error updating order status');
    }
  }

  function handleCloseCreateForm() {
    setShowCreateForm(false);
    loadOrders();
  }

  function handleCloseDetails() {
    setViewingOrder(null);
    loadOrders();
  }

  async function handleGenerateOrderPDF(order: OrderWithStl) {
    try {
      const { data: orderItems, error: itemsError } = await supabase
        .from('workshop_order_items')
        .select(`
          *,
          stl_files (*)
        `)
        .eq('order_id', order.id);

      if (itemsError) throw itemsError;

      const { data: workshop, error: workshopError } = await supabase
        .from('workshops')
        .select('*')
        .eq('id', order.workshop_id || '')
        .maybeSingle();

      if (workshopError) console.error('Error loading workshop:', workshopError);

      const { data: orderStones } = await supabase
        .from('workshop_order_stones')
        .select('*')
        .eq('order_id', order.id);

      const pdf = await generateOrderPDFPreview(order, orderItems || [], workshop, orderStones || []);
      setPdfPreview({
        pdf,
        filename: `Order_${order.order_number}.pdf`
      });
    } catch (error) {
      console.error('Error generating order PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    }
  }

  async function handlePrintReceipt(order: OrderWithStl) {
    try {
      const { data: orderItems, error: itemsError } = await supabase
        .from('workshop_order_items')
        .select(`
          *,
          stl_files (*)
        `)
        .eq('order_id', order.id);

      if (itemsError) throw itemsError;

      const { data: workshop, error: workshopError } = await supabase
        .from('workshops')
        .select('*')
        .eq('id', order.workshop_id || '')
        .maybeSingle();

      if (workshopError) console.error('Error loading workshop:', workshopError);

      setThermalReceipt({ order, orderItems: orderItems || [], workshop });
    } catch (error) {
      console.error('Error generating receipt:', error);
      alert('Failed to generate receipt. Please try again.');
    }
  }

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.stl_file?.model_number.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <Clock className="w-5 h-5" />;
      case 'IN_PRODUCTION':
        return <FileText className="w-5 h-5" />;
      case 'COMPLETED':
        return <CheckCircle className="w-5 h-5" />;
      case 'CANCELLED':
        return <XCircle className="w-5 h-5" />;
      default:
        return <FileText className="w-5 h-5" />;
    }
  };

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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (showCreateForm) {
    return (
      <MultiOrderManager
        onClose={handleCloseCreateForm}
        onSuccess={() => {
          setShowCreateForm(false);
          loadOrders();
        }}
      />
    );
  }

  if (viewingOrder) {
    return <OrderDetails order={viewingOrder} onClose={handleCloseDetails} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Workshop Orders</h2>
          <p className="text-slate-600 mt-1">Create and track jewelry workshop orders</p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span>Create Workshop Order</span>
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search by order number or model..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center space-x-4">
          <div className="flex space-x-2">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setStatusFilter('PENDING')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === 'PENDING'
                  ? 'bg-yellow-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Pending
            </button>
            <button
              onClick={() => setStatusFilter('IN_PRODUCTION')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === 'IN_PRODUCTION'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              In Production
            </button>
            <button
              onClick={() => setStatusFilter('COMPLETED')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === 'COMPLETED'
                  ? 'bg-green-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Completed
            </button>
          </div>
          <span className="text-sm text-slate-600">
            Showing {filteredOrders.length} of {orders.length} orders
          </span>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-12 text-center">
          <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-2">No orders found</h3>
          <p className="text-slate-600 mb-4">
            {searchTerm || statusFilter !== 'all'
              ? 'Try adjusting your filters'
              : 'Get started by creating your first workshop order'}
          </p>
          {!searchTerm && statusFilter === 'all' && (
            <button
              onClick={() => setShowCreateForm(true)}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              <span>Create First Order</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOrders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-lg shadow-sm border border-slate-200 hover:shadow-md transition-shadow"
            >
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-slate-900">{order.order_number}</h3>
                    {order.stl_file && (
                      <p className="text-sm text-slate-600 mt-1">{order.stl_file.model_number}</p>
                    )}
                  </div>
                  <div className={`flex items-center space-x-1 px-2 py-1 rounded-full ${getStatusColor(order.status)}`}>
                    {getStatusIcon(order.status)}
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Status:</span>
                    <span className="font-medium text-slate-900">{order.status}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Created:</span>
                    <span className="font-medium text-slate-900">
                      {new Date(order.created_at).toLocaleDateString()}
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

                {order.workshop_notes && (
                  <div className="mt-4 p-3 bg-slate-50 rounded-lg">
                    <p className="text-xs text-slate-600">{order.workshop_notes}</p>
                  </div>
                )}

                <div className="mt-4 pt-4 border-t border-slate-200 space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => setViewingOrder(order)}
                      className="flex items-center justify-center space-x-1 px-2 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors text-sm"
                    >
                      <Eye className="w-4 h-4" />
                      <span>View</span>
                    </button>
                    <button
                      onClick={() => handleGenerateOrderPDF(order)}
                      className="flex items-center justify-center space-x-1 px-2 py-2 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors text-sm"
                    >
                      <Download className="w-4 h-4" />
                      <span>PDF</span>
                    </button>
                    <button
                      onClick={() => handlePrintReceipt(order)}
                      className="flex items-center justify-center space-x-1 px-2 py-2 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors text-sm"
                      title="Print thermal receipt"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Print</span>
                    </button>
                  </div>

                  {order.status === 'PENDING' && (
                    <button
                      onClick={() => handleStatusChange(order.id, 'IN_PRODUCTION')}
                      className="w-full px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                    >
                      Start Production
                    </button>
                  )}

                  {order.status === 'IN_PRODUCTION' && (
                    <button
                      onClick={() => handleStatusChange(order.id, 'COMPLETED')}
                      className="w-full px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                    >
                      Mark Complete
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreateForm && (
        <MultiOrderManager
          onClose={handleCloseCreateForm}
          onSuccess={() => {
            setShowCreateForm(false);
            loadOrders();
          }}
        />
      )}

      {viewingOrder && (
        <OrderDetails
          order={viewingOrder}
          onClose={handleCloseDetails}
        />
      )}

      {pdfPreview && (
        <PDFPreviewModal
          pdf={pdfPreview.pdf}
          filename={pdfPreview.filename}
          onClose={() => setPdfPreview(null)}
        />
      )}

      {thermalReceipt && (
        <ThermalReceiptModal
          order={thermalReceipt.order}
          orderItems={thermalReceipt.orderItems}
          workshop={thermalReceipt.workshop}
          onClose={() => setThermalReceipt(null)}
        />
      )}
    </div>
  );
}

export default OrdersManager;
