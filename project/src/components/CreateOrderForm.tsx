import { useState, useEffect } from 'react';
import { Search, X, Package, Sparkles, Save, Plus, Trash2, ChevronDown, ChevronUp, Building2, Calendar, Info } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { StlFile } from '../lib/database.types';
import StoneInventorySelector from './StoneInventorySelector';
import LooseStoneForm from './LooseStoneForm';
import OrderCostBreakdown from './OrderCostBreakdown';
import ItemPreviewModal from './ItemPreviewModal';

interface CreateOrderFormProps {
  onClose: () => void;
  onSuccess?: () => void;
  hideHeader?: boolean;
}

interface Workshop {
  id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  active: boolean;
}

interface AssignedStone {
  id: string;
  stoneId?: string;
  quantity: number;
  stoneType: string;
  shape: string;
  size: string;
  position: string;
  barcode?: string;
  color?: string;
  clarity?: string;
  caratWeight?: number;
  pricePerCarat?: number;
  totalPrice?: number;
  dimensions?: string;
  photoUrl?: string;
}

interface OrderItemConfig {
  file: StlFile;
  quantity: number;
  metalKarat: string;
  metalColor: string;
  stones: string;
  notes: string;
  expanded: boolean;
  assignedStones: AssignedStone[];
}

const JEWELRY_TYPES = [
  { value: 'ring', label: 'Ring', icon: '💍' },
  { value: 'earrings', label: 'Earrings', icon: '👂' },
  { value: 'pendant', label: 'Pendant', icon: '📿' },
  { value: 'necklace', label: 'Necklace', icon: '📿' },
  { value: 'bracelet', label: 'Bracelet', icon: '⌚' },
  { value: 'brooch', label: 'Brooch', icon: '🎀' },
  { value: 'anklet', label: 'Anklet', icon: '👣' },
  { value: 'other', label: 'Other', icon: '✨' }
];

const METAL_KARATS = ['10kt', '14kt', '18kt', '22kt', '925 Silver', 'Platinum'];
const METAL_COLORS = ['Yellow', 'White', 'Rose', 'Green', 'Tri-Color', 'Black'];

export default function CreateOrderForm({ onClose, onSuccess, hideHeader }: CreateOrderFormProps) {
  const [step, setStep] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJewelryType, setSelectedJewelryType] = useState('');
  const [filteredModels, setFilteredModels] = useState<StlFile[]>([]);
  const [showStoneSelector, setShowStoneSelector] = useState<string | null>(null);
  const [showAddStoneForm, setShowAddStoneForm] = useState(false);
  const [previewItem, setPreviewItem] = useState<StlFile | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItemConfig[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  const [operationNumber, setOperationNumber] = useState('');
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [selectedWorkshop, setSelectedWorkshop] = useState('');
  const [sentDate] = useState(new Date().toISOString().split('T')[0]);
  const [expectedReturnDate, setExpectedReturnDate] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');

  useEffect(() => {
    loadWorkshops();
    generateOperationNumber();
    loadAllModels();

    const pending = localStorage.getItem('pendingOrderItems');
    if (pending) {
      try {
        const files = JSON.parse(pending) as StlFile[];
        setOrderItems(files.map(file => ({
          file,
          quantity: 1,
          metalKarat: '14kt',
          metalColor: 'Yellow',
          stones: '',
          notes: '',
          expanded: true,
          assignedStones: []
        })));
        localStorage.removeItem('pendingOrderItems');
        if (files.length > 0) {
          setStep(2);
        }
      } catch (e) {
        console.error('Error loading pending items:', e);
      }
    }
  }, []);

  async function loadAllModels() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('stl_files')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      setFilteredModels(data || []);
    } catch (error) {
      console.error('Error loading models:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadWorkshops() {
    try {
      const { data, error } = await supabase
        .from('workshops')
        .select('*')
        .eq('active', true)
        .order('name');

      if (error) throw error;
      setWorkshops(data || []);
      if (data && data.length > 0) {
        setSelectedWorkshop(data[0].id);
      }
    } catch (error) {
      console.error('Error loading workshops:', error);
    }
  }

  async function generateOperationNumber() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    try {
      const { count, error } = await supabase
        .from('workshop_orders')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', `${year}-${month}-${day}T00:00:00`)
        .lt('created_at', `${year}-${month}-${day}T23:59:59`);

      if (error) throw error;

      const orderCount = (count || 0) + 1;
      const opNum = `OP-${year}${month}${day}-${String(orderCount).padStart(3, '0')}`;
      setOperationNumber(opNum);
    } catch (error) {
      console.error('Error generating operation number:', error);
      setOperationNumber(`OP-${year}${month}${day}-001`);
    }
  }

  useEffect(() => {
    if (searchQuery.length >= 2 || selectedJewelryType) {
      searchModels();
    } else if (searchQuery.length === 0 && !selectedJewelryType) {
      loadAllModels();
    }
  }, [searchQuery, selectedJewelryType]);

  async function searchModels() {
    setLoading(true);
    try {
      let query = supabase
        .from('stl_files')
        .select('*')
        .order('created_at', { ascending: false });

      if (selectedJewelryType) {
        query = query.eq('piece_type', selectedJewelryType);
      }

      if (searchQuery.length >= 2) {
        query = query.or(`model_number.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%,barcode.ilike.%${searchQuery}%`);
      }

      const { data, error } = await query.limit(50);

      if (error) throw error;
      setFilteredModels(data || []);
    } catch (error) {
      console.error('Search error:', error);
      alert('Failed to search models');
    } finally {
      setLoading(false);
    }
  }

  const addItemToOrder = (file: StlFile) => {
    const existing = orderItems.find(item => item.file.id === file.id);
    if (existing) {
      alert('This item is already in the order');
      return;
    }
    setOrderItems([...orderItems, {
      file,
      quantity: 1,
      metalKarat: '14kt',
      metalColor: 'Yellow',
      stones: '',
      notes: '',
      expanded: true,
      assignedStones: []
    }]);
  };

  const removeItemFromOrder = (fileId: string) => {
    setOrderItems(orderItems.filter(item => item.file.id !== fileId));
  };

  const updateItem = (fileId: string, field: keyof OrderItemConfig, value: any) => {
    setOrderItems(orderItems.map(item =>
      item.file.id === fileId ? { ...item, [field]: value } : item
    ));
  };

  const toggleItemExpanded = (fileId: string) => {
    setOrderItems(orderItems.map(item =>
      item.file.id === fileId ? { ...item, expanded: !item.expanded } : item
    ));
  };

  const addStoneFromAI = (fileId: string, group: any) => {
    const newStone: AssignedStone = {
      id: crypto.randomUUID(),
      quantity: group.count || 0,
      stoneType: group.stoneType || 'N/A',
      shape: group.shape || 'N/A',
      size: group.estimatedSize || 'N/A',
      position: group.position || 'N/A'
    };
    setOrderItems(orderItems.map(item =>
      item.file.id === fileId
        ? { ...item, assignedStones: [...item.assignedStones, newStone] }
        : item
    ));
  };

  const removeAssignedStone = (fileId: string, stoneId: string) => {
    setOrderItems(orderItems.map(item =>
      item.file.id === fileId
        ? { ...item, assignedStones: item.assignedStones.filter(s => s.id !== stoneId) }
        : item
    ));
  };

  const addCustomStone = (fileId: string) => {
    setShowStoneSelector(fileId);
  };

  const handleStoneSelect = (fileId: string, stone: any) => {
    const newStone: AssignedStone = {
      id: crypto.randomUUID(),
      stoneId: stone.id,
      quantity: 1,
      stoneType: stone.stone_type,
      shape: stone.shape,
      size: stone.size || 'N/A',
      position: 'Workshop',
      barcode: stone.barcode,
      color: stone.color,
      clarity: stone.clarity,
      caratWeight: stone.carat_weight,
      pricePerCarat: stone.price_per_carat,
      totalPrice: stone.total_price,
      dimensions: stone.dimensions,
      photoUrl: stone.photo_url
    };
    setOrderItems(orderItems.map(item =>
      item.file.id === fileId
        ? { ...item, assignedStones: [...item.assignedStones, newStone] }
        : item
    ));
    setShowStoneSelector(null);
  };

  const handleAddNewStone = () => {
    setShowStoneSelector(null);
    setShowAddStoneForm(true);
  };

  const handleStoneFormClose = () => {
    setShowAddStoneForm(false);
  };

  const handleStoneFormSuccess = () => {
    setShowAddStoneForm(false);
    // Reopen the selector if we had one open
    if (showStoneSelector) {
      setTimeout(() => {
        const fileId = showStoneSelector;
        setShowStoneSelector(null);
        setTimeout(() => setShowStoneSelector(fileId), 100);
      }, 100);
    }
  };

  const updateAssignedStone = (fileId: string, stoneId: string, field: keyof AssignedStone, value: any) => {
    setOrderItems(orderItems.map(item =>
      item.file.id === fileId
        ? {
            ...item,
            assignedStones: item.assignedStones.map(stone =>
              stone.id === stoneId ? { ...stone, [field]: value } : stone
            )
          }
        : item
    ));
  };

  async function createOrder() {
    if (orderItems.length === 0) {
      alert('Please add at least one item to the order');
      return;
    }

    if (!selectedWorkshop) {
      alert('Please select a workshop');
      return;
    }

    if (!expectedReturnDate) {
      alert('Please enter expected return date');
      return;
    }

    setCreating(true);
    try {
      const orderNumber = `WS-${Date.now()}`;

      const { data: order, error: orderError } = await supabase
        .from('workshop_orders')
        .insert({
          order_number: orderNumber,
          operation_number: operationNumber,
          workshop_id: selectedWorkshop,
          sent_to_workshop_date: sentDate,
          expected_return_date: expectedReturnDate,
          stl_file_id: orderItems[0].file.id,
          jewelry_type: selectedJewelryType || orderItems[0].file.piece_type,
          metal_karat: orderItems[0].metalKarat,
          metal_color: orderItems[0].metalColor,
          special_instructions: specialInstructions,
          status: 'PENDING'
        })
        .select()
        .single();

      if (orderError) throw orderError;

      const orderItemsData = orderItems.map(item => ({
        order_id: order.id,
        stl_file_id: item.file.id,
        quantity: item.quantity,
        item_notes: JSON.stringify({
          metalKarat: item.metalKarat,
          metalColor: item.metalColor,
          stones: item.stones,
          notes: item.notes
        })
      }));

      const { data: createdItems, error: itemsError } = await supabase
        .from('workshop_order_items')
        .insert(orderItemsData)
        .select();

      if (itemsError) throw itemsError;

      const allStones = [];
      for (let i = 0; i < orderItems.length; i++) {
        const item = orderItems[i];
        const createdItem = createdItems[i];

        if (item.assignedStones && item.assignedStones.length > 0) {
          const stonesData = item.assignedStones.map(stone => ({
            order_id: order.id,
            order_item_id: createdItem.id,
            stone_id: stone.stoneId || null,
            stone_type: stone.stoneType,
            shape: stone.shape,
            size: stone.size,
            quantity: stone.quantity,
            position: stone.position,
            carat_weight: stone.caratWeight || null,
            price_per_carat: stone.pricePerCarat || null,
            total_price: stone.totalPrice || null,
            dimensions: stone.dimensions || null,
            color: stone.color || null,
            clarity: stone.clarity || null,
            barcode: stone.barcode || null
          }));
          allStones.push(...stonesData);
        }
      }

      if (allStones.length > 0) {
        const { error: stonesError } = await supabase
          .from('workshop_order_stones')
          .insert(allStones);

        if (stonesError) throw stonesError;

        const inventoryStones = allStones.filter((s: any) => s.stone_id);
        for (const stone of inventoryStones) {
          const { data: currentStone } = await supabase
            .from('loose_stones')
            .select('quantity_reserved')
            .eq('id', stone.stone_id)
            .single();

          if (currentStone) {
            await supabase
              .from('loose_stones')
              .update({
                quantity_reserved: (currentStone.quantity_reserved || 0) + stone.quantity
              })
              .eq('id', stone.stone_id);
          }
        }
      }

      await supabase.from('order_history').insert([
        {
          order_id: order.id,
          action: 'ORDER_CREATED',
          details: {
            order_number: orderNumber,
            operation_number: operationNumber,
            items_count: orderItems.length,
            workshop_id: selectedWorkshop
          }
        }
      ]);

      const { data: workshopData } = await supabase
        .from('workshops')
        .select('name, email, admin_email, send_email_notifications')
        .eq('id', selectedWorkshop)
        .single();

      try {
        const { generateOrderPDFPreview, getPDFDataUrl } = await import('../lib/pdfGenerator');
        const pdf = await generateOrderPDFPreview(order, createdItems || [], workshopData, allStones);
        const pdfDataUrl = getPDFDataUrl(pdf);

        await supabase
          .from('workshop_orders')
          .update({ pdf_url: pdfDataUrl })
          .eq('id', order.id);
      } catch (pdfError) {
        console.error('Failed to generate PDF:', pdfError);
      }

      if (workshopData?.send_email_notifications && (workshopData.email || workshopData.admin_email)) {
        try {
          const { data: { session } } = await supabase.auth.getSession();

          await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-workshop-order-email`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${session?.access_token || import.meta.env.VITE_SUPABASE_ANON_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              workshopEmail: workshopData.email || workshopData.admin_email,
              adminEmail: workshopData.admin_email,
              orderNumber,
              operationNumber,
              workshopName: workshopData.name,
              expectedReturn: expectedReturnDate,
              itemsCount: orderItems.length,
            }),
          });
        } catch (emailError) {
          console.error('Email notification failed:', emailError);
        }
      }

      alert(`✓ Workshop order created successfully!\n\nOperation Number: ${operationNumber}\nOrder Number: ${orderNumber}\nItems: ${orderItems.length}\nExpected Return: ${expectedReturnDate}`);
      if (onSuccess) onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creating order:', error);
      alert('Failed to create order: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setCreating(false);
    }
  }

  const content = (
    <>
      {!hideHeader && (
        <div className="bg-gradient-to-r from-orange-600 to-orange-700 p-6 text-white flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold">Create Workshop Order</h2>
            <p className="text-orange-100 mt-1">Fill order details and select items</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-orange-700 rounded-lg transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6">
          {step === 1 ? (
            <div className="space-y-6">
              {/* Order Form at Top */}
              <div className="bg-gradient-to-br from-orange-50 to-white border-2 border-orange-200 rounded-xl p-6">
                <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <Package className="w-6 h-6 text-orange-600" />
                  Order Details
                </h3>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      <Building2 className="inline w-3.5 h-3.5 mr-1" />
                      Workshop *
                    </label>
                    <select
                      value={selectedWorkshop}
                      onChange={(e) => setSelectedWorkshop(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-orange-500 focus:outline-none"
                    >
                      <option value="">Select Workshop</option>
                      {workshops.map(workshop => (
                        <option key={workshop.id} value={workshop.id}>
                          {workshop.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      <Calendar className="inline w-3.5 h-3.5 mr-1" />
                      Expected Return *
                    </label>
                    <input
                      type="date"
                      value={expectedReturnDate}
                      onChange={(e) => setExpectedReturnDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Operation #
                    </label>
                    <input
                      type="text"
                      value={operationNumber}
                      disabled
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-slate-50 text-slate-600"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Special Instructions (Optional)
                  </label>
                  <textarea
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="Any special requirements or notes for this order..."
                    rows={2}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-orange-500 focus:outline-none resize-none"
                  />
                </div>

                {orderItems.length > 0 && (
                  <div className="mt-4 p-3 bg-green-50 border border-green-300 rounded-lg flex items-center justify-between">
                    <span className="text-sm font-semibold text-green-800">
                      {orderItems.length} item{orderItems.length !== 1 ? 's' : ''} selected for order
                    </span>
                    <button
                      onClick={() => setStep(2)}
                      className="px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 font-semibold"
                    >
                      Configure Items →
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Filter by Jewelry Type (Optional)
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => setSelectedJewelryType('')}
                    className={`px-4 py-2 rounded-full border-2 transition-all text-sm font-medium flex items-center gap-1.5 ${
                      !selectedJewelryType
                        ? 'border-orange-500 bg-orange-500 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-orange-400'
                    }`}
                  >
                    <span>🔍</span>
                    <span>All Types</span>
                  </button>
                  {JEWELRY_TYPES.map(type => (
                    <button
                      key={type.value}
                      onClick={() => setSelectedJewelryType(type.value)}
                      className={`px-4 py-2 rounded-full border-2 transition-all text-sm font-medium flex items-center gap-1.5 ${
                        selectedJewelryType === type.value
                          ? 'border-orange-500 bg-orange-500 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-orange-400'
                      }`}
                    >
                      <span>{type.icon}</span>
                      <span>{type.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-3">
                  Search by Model Number, Description, or Barcode
                </label>
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Type at least 2 characters to search..."
                    className="w-full pl-12 pr-4 py-4 text-lg border-2 border-slate-300 rounded-xl focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              {loading && (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-4 border-orange-500 border-t-transparent mx-auto"></div>
                  <p className="text-slate-600 mt-4">Searching models...</p>
                </div>
              )}

              {!loading && filteredModels.length > 0 && (
                <div>
                  <h3 className="font-bold text-slate-900 mb-4">
                    {filteredModels.length} model{filteredModels.length !== 1 ? 's' : ''} available
                  </h3>
                  <div className="grid grid-cols-4 gap-4">
                    {filteredModels.map(model => {
                      const isInOrder = orderItems.some(item => item.file.id === model.id);
                      return (
                        <div
                          key={model.id}
                          className={`border-2 rounded-xl overflow-hidden transition-all ${
                            isInOrder
                              ? 'border-green-500 bg-green-50'
                              : 'border-slate-200 hover:border-orange-400 hover:shadow-lg'
                          }`}
                        >
                          {/* Image */}
                          <div className="relative bg-slate-100 aspect-square">
                            {model.foto1_url ? (
                              <img
                                src={model.foto1_url}
                                alt={model.model_number}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Package className="w-12 h-12 text-slate-300" />
                              </div>
                            )}
                            {isInOrder && (
                              <div className="absolute top-2 right-2 px-2 py-1 bg-green-600 text-white text-xs font-bold rounded">
                                IN ORDER
                              </div>
                            )}
                          </div>

                          {/* Code */}
                          <div className="p-3 bg-white">
                            <div className="font-bold text-sm text-slate-900 truncate mb-2">
                              {model.model_number}
                            </div>

                            {/* Action Buttons */}
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                onClick={() => addItemToOrder(model)}
                                disabled={isInOrder}
                                className={`px-2 py-1.5 text-xs font-semibold rounded flex items-center justify-center gap-1 ${
                                  isInOrder
                                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                                    : 'bg-orange-600 text-white hover:bg-orange-700'
                                }`}
                              >
                                <Plus className="w-3 h-3" />
                                Add
                              </button>
                              <button
                                onClick={() => setPreviewItem(model)}
                                className="px-2 py-1.5 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-700 flex items-center justify-center gap-1"
                              >
                                <Package className="w-3 h-3" />
                                3D
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Order Details */}
              <div className="bg-white border-2 border-slate-200 rounded-xl p-6">
                <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <Sparkles className="w-6 h-6 text-orange-500" />
                  Order Details
                </h3>

                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <div className="flex items-center gap-2 text-blue-900">
                      <Info className="w-5 h-5" />
                      <span className="font-semibold">Operation Number: {operationNumber}</span>
                    </div>
                    <p className="text-blue-700 text-sm mt-1">Auto-generated for tracking</p>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      <Building2 className="inline w-4 h-4 mr-1" />
                      Assign to Workshop *
                    </label>
                    <select
                      value={selectedWorkshop}
                      onChange={(e) => setSelectedWorkshop(e.target.value)}
                      className="w-full px-4 py-3 border-2 border-slate-300 rounded-lg focus:border-orange-500 focus:outline-none"
                    >
                      <option value="">Select Workshop</option>
                      {workshops.map(workshop => (
                        <option key={workshop.id} value={workshop.id}>
                          {workshop.name}
                          {workshop.contact_person && ` - ${workshop.contact_person}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">
                        <Calendar className="inline w-4 h-4 mr-1" />
                        Sent Date *
                      </label>
                      <input
                        type="text"
                        value={new Date(sentDate).toLocaleDateString()}
                        readOnly
                        className="w-full px-4 py-3 border-2 border-slate-300 rounded-lg bg-slate-50 text-slate-700 font-semibold cursor-not-allowed"
                      />
                      <span className="text-xs text-slate-500 mt-1 block">Locked to order creation date</span>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">
                        <Calendar className="inline w-4 h-4 mr-1" />
                        Expected Return Date *
                      </label>
                      <input
                        type="date"
                        value={expectedReturnDate}
                        onChange={(e) => setExpectedReturnDate(e.target.value)}
                        className="w-full px-4 py-3 border-2 border-slate-300 rounded-lg focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                      General Instructions (Optional)
                    </label>
                    <textarea
                      value={specialInstructions}
                      onChange={(e) => setSpecialInstructions(e.target.value)}
                      placeholder="Enter any general instructions for the entire order..."
                      rows={3}
                      className="w-full px-4 py-3 border-2 border-slate-300 rounded-lg focus:border-orange-500 focus:outline-none resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* Individual Item Configuration */}
              <div className="bg-gradient-to-br from-orange-50/60 via-white to-amber-50/60 border border-orange-200/50 rounded-2xl p-6 shadow-sm">
                <h3 className="text-xl font-semibold text-slate-800 mb-4">
                  Configure Each Item ({orderItems.length})
                </h3>
                <div className="space-y-4">
                  {orderItems.map((item, index) => (
                    <div key={item.file.id} className="bg-gradient-to-br from-white via-slate-50/30 to-white rounded-2xl border border-slate-200/60 overflow-hidden shadow-sm">
                      {/* Item Header */}
                      <div
                        className="p-4 bg-gradient-to-r from-rose-50/40 via-amber-50/40 to-blue-50/40 border-b border-slate-200/60 cursor-pointer hover:from-rose-50/60 hover:to-blue-50/60 transition-all"
                        onClick={() => toggleItemExpanded(item.file.id)}
                      >
                        <div className="flex items-center gap-4">
                          {item.file.foto1_url && (
                            <img
                              src={item.file.foto1_url}
                              alt={item.file.model_number}
                              className="w-16 h-16 object-cover rounded"
                            />
                          )}
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-1 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-lg font-semibold text-sm shadow-sm">
                                #{index + 1}
                              </span>
                              <span className="font-semibold text-slate-800 text-lg">{item.file.model_number}</span>
                            </div>
                            <div className="text-sm text-slate-600 mt-1 font-medium">
                              {item.metalKarat} {item.metalColor} {item.metalKarat.includes('Silver') ? 'Silver' : 'Gold'}
                              {item.quantity > 1 && ` • Qty: ${item.quantity}`}
                            </div>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeItemFromOrder(item.file.id);
                            }}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                          {item.expanded ? (
                            <ChevronUp className="w-6 h-6 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-6 h-6 text-slate-400" />
                          )}
                        </div>
                      </div>

                      {/* Item Configuration (Expanded) */}
                      {item.expanded && (
                        <div className="p-4 space-y-4">
                          {/* Original STL File Details */}
                          <div className="bg-gradient-to-br from-blue-50/60 via-white to-purple-50/60 border border-blue-200/50 rounded-xl p-4 shadow-sm">
                            <h4 className="font-medium text-blue-800 text-sm mb-3 flex items-center gap-2">
                              <Info className="w-4 h-4" />
                              Original STL File Details
                            </h4>
                            <div className="grid grid-cols-3 gap-3 text-xs">
                              {item.file.ring_size && (
                                <div>
                                  <span className="text-blue-700 font-medium">Ring Size:</span>
                                  <span className="ml-1 text-blue-900 font-semibold">{item.file.ring_size}</span>
                                </div>
                              )}
                              {item.file.band_width && (
                                <div>
                                  <span className="text-blue-700 font-medium">Band Width:</span>
                                  <span className="ml-1 text-blue-900 font-semibold">{item.file.band_width}mm</span>
                                </div>
                              )}
                              {item.file.weight_14kt_gold && (
                                <div>
                                  <span className="text-blue-700 font-medium">14kt Gold:</span>
                                  <span className="ml-1 text-blue-900 font-semibold">{item.file.weight_14kt_gold}g</span>
                                </div>
                              )}
                              {item.file.weight_18kt_gold && (
                                <div>
                                  <span className="text-blue-700 font-medium">18kt Gold:</span>
                                  <span className="ml-1 text-blue-900 font-semibold">{item.file.weight_18kt_gold}g</span>
                                </div>
                              )}
                              {item.file.weight_925_silver && (
                                <div>
                                  <span className="text-blue-700 font-medium">925 Silver:</span>
                                  <span className="ml-1 text-blue-900 font-semibold">{item.file.weight_925_silver}g</span>
                                </div>
                              )}
                              {item.file.main_stone_shape && (
                                <div>
                                  <span className="text-blue-700 font-medium">Main Stone:</span>
                                  <span className="ml-1 text-blue-900 font-semibold">{item.file.main_stone_shape}</span>
                                </div>
                              )}
                            </div>
                            <p className="text-blue-600 text-xs mt-3 italic bg-white/50 p-2 rounded-lg">
                              Note: If you modify the STL file size, these values will change
                            </p>
                          </div>

                          {/* AI-Detected Stones Information - Compact */}
                          {item.file.stone_groups && item.file.stone_groups.length > 0 && (
                            <div className="bg-gradient-to-br from-purple-50/60 via-white to-pink-50/60 border border-purple-200/50 rounded-xl p-3 shadow-sm">
                              <div className="flex items-center justify-between mb-2">
                                <h4 className="font-semibold text-purple-900 text-xs flex items-center gap-1.5">
                                  <Sparkles className="w-3.5 h-3.5" />
                                  AI-Detected Stone Requirements
                                </h4>
                                <span className="px-2 py-0.5 bg-purple-600 text-white text-xs font-semibold rounded-full">
                                  {item.file.stone_groups.reduce((sum: number, g: any) => sum + (g.count || 0), 0)} Total
                                </span>
                              </div>

                              <div className="space-y-1.5">
                                {item.file.stone_groups.map((group: any, idx: number) => (
                                  <div key={idx} className="flex items-center gap-2 bg-white/60 border border-slate-200/40 rounded-lg px-2.5 py-1.5">
                                    <div
                                      className="w-4 h-4 rounded-full border border-white shadow-sm flex-shrink-0"
                                      style={{ backgroundColor: group.color || '#e0e0e0' }}
                                    />
                                    {item.file.foto1_url && (
                                      <img
                                        src={item.file.foto1_url}
                                        alt=""
                                        className="w-8 h-8 object-cover rounded flex-shrink-0"
                                      />
                                    )}
                                    <div className="flex-1 text-xs leading-tight">
                                      <span className="font-semibold text-slate-800">{group.type || 'Stone'}</span>
                                      <span className="text-slate-600"> • {group.count} pcs • </span>
                                      <span className="text-slate-700">{group.stoneType} {group.shape}</span>
                                      {group.estimatedSize && <span className="text-slate-600"> • {group.estimatedSize}</span>}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Additional Stones Information */}
                          {item.file.additional_stone_description && (
                            <div className="bg-gradient-to-br from-green-50/60 via-white to-emerald-50/60 border border-green-200/50 rounded-xl p-4 shadow-sm">
                              <h4 className="font-medium text-green-800 text-sm mb-2 flex items-center gap-2">
                                <Plus className="w-4 h-4" />
                                Additional Stones
                              </h4>
                              <p className="text-xs text-slate-700 bg-white/60 p-2 rounded-lg">
                                {item.file.additional_stone_description}
                              </p>
                            </div>
                          )}

                          <div className="grid grid-cols-3 gap-3">
                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                                Quantity *
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={item.quantity}
                                onChange={(e) => updateItem(item.file.id, 'quantity', parseInt(e.target.value) || 1)}
                                className="w-full px-3 py-2 border border-slate-300/60 rounded-xl bg-white/60 focus:border-orange-400 focus:bg-white focus:outline-none transition-all"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                                Metal Type *
                              </label>
                              <select
                                value={item.metalKarat}
                                onChange={(e) => updateItem(item.file.id, 'metalKarat', e.target.value)}
                                className="w-full px-3 py-2 border border-slate-300/60 rounded-xl bg-white/60 focus:border-orange-400 focus:bg-white focus:outline-none transition-all"
                              >
                                {METAL_KARATS.map(karat => (
                                  <option key={karat} value={karat}>{karat}</option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                                Metal Color *
                              </label>
                              <select
                                value={item.metalColor}
                                onChange={(e) => updateItem(item.file.id, 'metalColor', e.target.value)}
                                className="w-full px-3 py-2 border border-slate-300/60 rounded-xl bg-white/60 focus:border-orange-400 focus:bg-white focus:outline-none transition-all"
                              >
                                {METAL_COLORS.map(color => (
                                  <option key={color} value={color}>{color}</option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {/* Assigned Stones for Workshop */}
                          <div className="bg-gradient-to-br from-emerald-50/60 via-white to-green-50/60 border border-emerald-200/50 rounded-xl p-4 shadow-sm">
                            <div className="flex items-center justify-between mb-3">
                              <label className="block text-xs font-semibold text-emerald-900 flex items-center gap-1.5">
                                <Package className="w-3.5 h-3.5" />
                                Stones for Workshop Order
                              </label>
                              <button
                                onClick={() => addCustomStone(item.file.id)}
                                className="px-2.5 py-1 bg-emerald-600 text-white text-xs rounded hover:bg-emerald-700 flex items-center gap-1"
                              >
                                <Plus className="w-3 h-3" />
                                Add Stone
                              </button>
                            </div>

                            {item.assignedStones.length === 0 ? (
                              <p className="text-xs text-slate-500 italic py-2 text-center bg-white/40 rounded">
                                No stones assigned yet. Add stones from AI detection above or create custom ones.
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {item.assignedStones.map((stone) => (
                                  <div key={stone.id} className="bg-white border border-slate-200/60 rounded-lg p-3">
                                    <div className="flex items-start gap-3 mb-2">
                                      {stone.photoUrl && (
                                        <img
                                          src={stone.photoUrl}
                                          alt={stone.stoneType}
                                          className="w-16 h-16 object-cover rounded border border-slate-200"
                                        />
                                      )}
                                      <div className="flex-1">
                                        <div className="flex items-start justify-between gap-2 mb-1">
                                          <div>
                                            <div className="font-semibold text-sm text-slate-800">
                                              {stone.stoneType} - {stone.shape}
                                            </div>
                                            {stone.barcode && (
                                              <div className="text-xs font-mono text-slate-500 mt-0.5">
                                                ID: {stone.barcode}
                                              </div>
                                            )}
                                          </div>
                                          <button
                                            onClick={() => removeAssignedStone(item.file.id, stone.id)}
                                            className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                                          >
                                            <Trash2 className="w-4 h-4" />
                                          </button>
                                        </div>

                                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-600 mb-2">
                                          {stone.dimensions && (
                                            <div>
                                              <span className="font-medium text-slate-700">Dimensions:</span> {stone.dimensions}
                                            </div>
                                          )}
                                          {stone.caratWeight && (
                                            <div>
                                              <span className="font-medium text-slate-700">Weight:</span> {stone.caratWeight} ct
                                            </div>
                                          )}
                                          {stone.color && (
                                            <div>
                                              <span className="font-medium text-slate-700">Color:</span> {stone.color}
                                            </div>
                                          )}
                                          {stone.clarity && (
                                            <div>
                                              <span className="font-medium text-slate-700">Clarity:</span> {stone.clarity}
                                            </div>
                                          )}
                                          {stone.pricePerCarat && (
                                            <div>
                                              <span className="font-medium text-slate-700">Price/ct:</span> ${stone.pricePerCarat.toFixed(2)}
                                            </div>
                                          )}
                                          {stone.totalPrice && (
                                            <div>
                                              <span className="font-medium text-emerald-700">Total:</span> <span className="font-semibold text-emerald-700">${stone.totalPrice.toFixed(2)}</span>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                                      <label className="text-xs text-slate-600 font-medium">Qty to use:</label>
                                      <input
                                        type="number"
                                        min="1"
                                        value={stone.quantity}
                                        onChange={(e) => updateAssignedStone(item.file.id, stone.id, 'quantity', parseInt(e.target.value) || 1)}
                                        className="w-20 px-2 py-1 text-xs border border-slate-300/60 rounded bg-white focus:outline-none focus:border-emerald-400"
                                      />
                                      <label className="text-xs text-slate-600 font-medium ml-2">Position:</label>
                                      <input
                                        type="text"
                                        value={stone.position}
                                        onChange={(e) => updateAssignedStone(item.file.id, stone.id, 'position', e.target.value)}
                                        placeholder="e.g., Center, Pave/Accent"
                                        className="flex-1 px-2 py-1 text-xs border border-slate-300/60 rounded bg-white focus:outline-none focus:border-emerald-400"
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-600 mb-1.5">
                              Additional Notes (Optional)
                            </label>
                            <textarea
                              value={item.notes}
                              onChange={(e) => updateItem(item.file.id, 'notes', e.target.value)}
                              placeholder="Any special requirements for this item (e.g., modified ring size, custom adjustments)..."
                              rows={2}
                              className="w-full px-3 py-2 border border-slate-300/60 rounded-xl bg-white/60 focus:border-orange-400 focus:bg-white focus:outline-none resize-none text-sm transition-all"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Cost Breakdown with Metal Prices */}
              <OrderCostBreakdown
                orderItems={orderItems}
              />
            </div>
          )}
        </div>

        <div className="border-t border-slate-200/60 p-6 bg-gradient-to-r from-slate-50/60 via-white to-slate-50/60 flex gap-3">
          {step === 2 && (
            <button
              onClick={() => setStep(1)}
              className="px-6 py-3 bg-white border border-slate-300/60 text-slate-700 rounded-xl hover:bg-slate-100 font-medium shadow-sm transition-all"
            >
              Back
            </button>
          )}
          <button
            onClick={onClose}
            className="px-6 py-3 bg-white border border-slate-300/60 text-slate-700 rounded-xl hover:bg-slate-100 font-medium shadow-sm transition-all"
          >
            Cancel
          </button>
          {step === 1 && orderItems.length > 0 && (
            <button
              onClick={() => setStep(2)}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl hover:from-orange-600 hover:to-amber-600 font-semibold shadow-sm transition-all"
            >
              Continue to Configure Order →
            </button>
          )}
          {step === 2 && (
            <button
              onClick={createOrder}
              disabled={creating || orderItems.length === 0 || !selectedWorkshop || !expectedReturnDate}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl hover:from-green-600 hover:to-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed font-semibold flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              <Save className="w-5 h-5" />
              {creating ? 'Creating Order...' : 'Create Workshop Order'}
            </button>
          )}
        </div>

      {/* Stone Inventory Selector Modal */}
      {showStoneSelector && (
        <StoneInventorySelector
          onClose={() => setShowStoneSelector(null)}
          onSelect={(stone) => handleStoneSelect(showStoneSelector, stone)}
          onAddNew={handleAddNewStone}
          stoneRequirements={
            orderItems.find(item => item.file.id === showStoneSelector)?.file.stone_groups || []
          }
        />
      )}

      {/* Add New Stone Form Modal */}
      {showAddStoneForm && (
        <LooseStoneForm
          onClose={handleStoneFormClose}
          onSuccess={handleStoneFormSuccess}
        />
      )}

      {/* Item Preview Modal with 3D */}
      {previewItem && (
        <ItemPreviewModal
          item={previewItem}
          onClose={() => setPreviewItem(null)}
        />
      )}
    </>
  );

  if (hideHeader) {
    return <div className="h-full flex flex-col bg-white">{content}</div>;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-7xl w-full max-h-[95vh] overflow-hidden flex flex-col border-2 border-slate-300">
        {content}
      </div>
    </div>
  );
}
