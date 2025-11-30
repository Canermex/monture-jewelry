import { X, Printer } from 'lucide-react';
import { useEffect } from 'react';
import type { FabricationOrder, StlFile } from '../lib/database.types';

interface OrderItem {
  stl_files: StlFile;
  quantity: number;
  metal_type: string | null;
  metal_color: string | null;
  size: string | null;
  weight: number | null;
  notes: string | null;
}

interface Workshop {
  name: string;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
}

interface ThermalReceiptModalProps {
  order: FabricationOrder;
  orderItems: OrderItem[];
  workshop: Workshop | null;
  onClose: () => void;
}

export default function ThermalReceiptModal({ order, orderItems, workshop, onClose }: ThermalReceiptModalProps) {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col border-2 border-slate-300">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white flex items-center justify-between p-4 rounded-t-2xl shadow-lg">
          <div>
            <h2 className="text-xl font-bold text-white">Thermal Receipt Preview</h2>
            <p className="text-sm text-blue-100 mt-1">Order: {order.order_number}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-blue-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="bg-slate-50 border-2 border-slate-300 rounded-lg p-4 mb-4">
            <div className="flex items-start space-x-3 text-sm">
              <Printer className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900 mb-2">Printer Setup Instructions:</p>
                <ol className="space-y-1 text-slate-700 list-decimal list-inside">
                  <li>Make sure your USB thermal printer is connected and turned on</li>
                  <li>Click "Print Receipt" button below</li>
                  <li>In the print dialog, select your thermal printer from the list</li>
                  <li>Set paper size to 80mm or 3 inches width</li>
                  <li>Set margins to minimum or none</li>
                  <li>Click Print to send to your thermal printer</li>
                </ol>
              </div>
            </div>
          </div>

          <div className="bg-white border-2 border-slate-300 rounded-lg mx-auto thermal-receipt-preview" style={{ width: '80mm', maxWidth: '100%' }}>
            <div className="p-4">
              <div className="text-center border-b-2 border-dashed border-slate-300 pb-3 mb-3">
                <h1 className="text-base font-bold">ByCaliskan</h1>
                <p className="text-xs">Jewelry Fabrication Management</p>
                <h2 className="text-sm font-bold mt-2">WORKSHOP ORDER</h2>
                <p className="text-sm mt-1">Order #{order.order_number}</p>
                {order.operation_number && (
                  <p className="text-sm">Op. #{order.operation_number}</p>
                )}
                <p className="text-xs mt-1">{new Date(order.created_at).toLocaleString()}</p>
              </div>

              {workshop && (
                <div className="border-b-2 border-dashed border-slate-300 pb-3 mb-3">
                  <h2 className="font-bold text-sm mb-1">WORKSHOP:</h2>
                  <p className="text-sm font-semibold">{workshop.name}</p>
                  {workshop.contact_person && <p className="text-xs">Contact: {workshop.contact_person}</p>}
                  {workshop.phone && <p className="text-xs">Phone: {workshop.phone}</p>}
                  {workshop.email && <p className="text-xs">Email: {workshop.email}</p>}
                </div>
              )}

              <div className="border-b-2 border-dashed border-slate-300 pb-3 mb-3">
                <h2 className="font-bold text-sm mb-2">ORDER DETAILS:</h2>
                <div className="space-y-1 text-xs">
                  <p><span className="font-semibold">Status:</span> {order.status}</p>
                  {order.expected_delivery_date && (
                    <p><span className="font-semibold">Expected:</span> {new Date(order.expected_delivery_date).toLocaleDateString()}</p>
                  )}
                  {order.return_date && (
                    <p><span className="font-semibold">Return:</span> {new Date(order.return_date).toLocaleDateString()}</p>
                  )}
                  {order.total_price && (
                    <p><span className="font-semibold">Total Price:</span> ${order.total_price.toFixed(2)}</p>
                  )}
                </div>
              </div>

              <div className="mb-3">
                <h2 className="font-bold text-sm mb-2 text-center">ITEMS ({orderItems.length})</h2>
                {orderItems.map((item, index) => (
                  <div key={index} className="border-2 border-slate-200 rounded p-2 mb-2">
                    {item.stl_files.thumbnail_url && (
                      <img
                        src={item.stl_files.thumbnail_url}
                        alt={item.stl_files.name}
                        className="w-full h-24 object-contain bg-slate-50 rounded mb-2"
                      />
                    )}
                    <p className="font-bold text-xs mb-1">#{index + 1} {item.stl_files.name}</p>
                    <div className="text-xs space-y-0.5">
                      {item.stl_files.model_number && (
                        <p><span className="font-semibold">Model #:</span> {item.stl_files.model_number}</p>
                      )}
                      <p><span className="font-semibold">Quantity:</span> {item.quantity}</p>
                      {item.size && <p><span className="font-semibold">Ring Size:</span> {item.size}</p>}
                      {item.metal_type && (
                        <p><span className="font-semibold">Metal:</span> {item.metal_type}{item.metal_color && ` ${item.metal_color}`}</p>
                      )}
                      {item.weight && <p><span className="font-semibold">Weight:</span> {item.weight}g</p>}
                      {item.stl_files.category && (
                        <p><span className="font-semibold">Category:</span> {item.stl_files.category}</p>
                      )}
                      {item.notes && (
                        <p className="text-slate-600"><span className="font-semibold">Notes:</span> {item.notes}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {order.notes && (
                <div className="border-t-2 border-dashed border-slate-300 pt-3 mb-3">
                  <h2 className="font-bold text-sm mb-1">ADDITIONAL NOTES:</h2>
                  <p className="text-xs whitespace-pre-wrap">{order.notes}</p>
                </div>
              )}

              <div className="text-center border-t-2 border-dashed border-slate-300 pt-3 mt-4">
                <p className="text-xs font-bold">ByCaliskan</p>
                <p className="text-xs">Jewelry Fabrication Management</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-slate-700 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Printer className="w-5 h-5" />
            <span>Print Receipt</span>
          </button>
        </div>
      </div>

      <style>{`
        .thermal-print-only {
          display: none;
        }

        @media print {
          @page {
            size: 80mm auto;
            margin: 0;
          }

          * {
            visibility: hidden;
          }

          .thermal-print-only {
            display: block !important;
            visibility: visible !important;
            position: absolute;
            left: 0;
            top: 0;
            width: 80mm;
            background: white;
          }

          .thermal-print-only * {
            visibility: visible !important;
          }

          .thermal-print-only img {
            display: block !important;
            max-width: 100%;
            page-break-inside: avoid;
          }

          .thermal-print-only .border-slate-300 {
            border-color: #000 !important;
          }

          .thermal-print-only .border-slate-200 {
            border-color: #333 !important;
          }

          .thermal-print-only .text-slate-600 {
            color: #000 !important;
          }

          .thermal-print-only .bg-slate-50 {
            background-color: #f5f5f5 !important;
          }
        }
      `}</style>

      <div className="thermal-print-only">
        <div className="p-4" style={{ width: '80mm', backgroundColor: 'white' }}>
          <div className="text-center border-b-2 border-dashed border-slate-300 pb-3 mb-3">
            <h1 className="text-base font-bold">ByCaliskan</h1>
            <p className="text-xs">Jewelry Fabrication Management</p>
            <h2 className="text-sm font-bold mt-2">WORKSHOP ORDER</h2>
            <p className="text-sm mt-1">Order #{order.order_number}</p>
            {order.operation_number && (
              <p className="text-sm">Op. #{order.operation_number}</p>
            )}
            <p className="text-xs mt-1">{new Date(order.created_at).toLocaleString()}</p>
          </div>

          {workshop && (
            <div className="border-b-2 border-dashed border-slate-300 pb-3 mb-3">
              <h2 className="font-bold text-sm mb-1">WORKSHOP:</h2>
              <p className="text-sm font-semibold">{workshop.name}</p>
              {workshop.contact_person && <p className="text-xs">Contact: {workshop.contact_person}</p>}
              {workshop.phone && <p className="text-xs">Phone: {workshop.phone}</p>}
              {workshop.email && <p className="text-xs">Email: {workshop.email}</p>}
            </div>
          )}

          <div className="border-b-2 border-dashed border-slate-300 pb-3 mb-3">
            <h2 className="font-bold text-sm mb-2">ORDER DETAILS:</h2>
            <div className="space-y-1 text-xs">
              <p><span className="font-semibold">Status:</span> {order.status}</p>
              {order.expected_delivery_date && (
                <p><span className="font-semibold">Expected:</span> {new Date(order.expected_delivery_date).toLocaleDateString()}</p>
              )}
              {order.return_date && (
                <p><span className="font-semibold">Return:</span> {new Date(order.return_date).toLocaleDateString()}</p>
              )}
              {order.total_price && (
                <p><span className="font-semibold">Total Price:</span> ${order.total_price.toFixed(2)}</p>
              )}
            </div>
          </div>

          <div className="mb-3">
            <h2 className="font-bold text-sm mb-2 text-center">ITEMS ({orderItems.length})</h2>
            {orderItems.map((item, index) => (
              <div key={index} className="border-2 border-slate-200 rounded p-2 mb-2">
                {item.stl_files.thumbnail_url && (
                  <img
                    src={item.stl_files.thumbnail_url}
                    alt={item.stl_files.name}
                    style={{ width: '100%', height: '60mm', objectFit: 'contain', backgroundColor: '#f8fafc', borderRadius: '4px', marginBottom: '8px' }}
                  />
                )}
                <p className="font-bold text-xs mb-1">#{index + 1} {item.stl_files.name}</p>
                <div className="text-xs space-y-0.5">
                  {item.stl_files.model_number && (
                    <p><span className="font-semibold">Model #:</span> {item.stl_files.model_number}</p>
                  )}
                  <p><span className="font-semibold">Quantity:</span> {item.quantity}</p>
                  {item.size && <p><span className="font-semibold">Ring Size:</span> {item.size}</p>}
                  {item.metal_type && (
                    <p><span className="font-semibold">Metal:</span> {item.metal_type}{item.metal_color && ` ${item.metal_color}`}</p>
                  )}
                  {item.weight && <p><span className="font-semibold">Weight:</span> {item.weight}g</p>}
                  {item.stl_files.category && (
                    <p><span className="font-semibold">Category:</span> {item.stl_files.category}</p>
                  )}
                  {item.notes && (
                    <p className="text-slate-600"><span className="font-semibold">Notes:</span> {item.notes}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {order.notes && (
            <div className="border-t-2 border-dashed border-slate-300 pt-3 mb-3">
              <h2 className="font-bold text-sm mb-1">ADDITIONAL NOTES:</h2>
              <p className="text-xs whitespace-pre-wrap">{order.notes}</p>
            </div>
          )}

          <div className="text-center border-t-2 border-dashed border-slate-300 pt-3 mt-4">
            <p className="text-xs font-bold">ByCaliskan</p>
            <p className="text-xs">Jewelry Fabrication Management</p>
          </div>
        </div>
      </div>
    </div>
  );
}
