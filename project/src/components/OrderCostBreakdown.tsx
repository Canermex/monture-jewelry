import { useState, useEffect } from 'react';
import { DollarSign, TrendingUp, AlertCircle, RefreshCw } from 'lucide-react';
import { fetchLatestMetalPrices, type MetalPricesData } from '../lib/metalPricesService';
import { calculateTotalOrderCost, formatCurrency } from '../lib/costCalculator';
import type { StlFile } from '../lib/database.types';

interface OrderItem {
  file: StlFile;
  quantity: number;
  metalKarat: string;
  assignedStones?: any[];
}

interface Props {
  orderItems: OrderItem[];
  customLaborCosts?: Record<string, number>;
}

export default function OrderCostBreakdown({ orderItems, customLaborCosts }: Props) {
  const [metalPrices, setMetalPrices] = useState<MetalPricesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<string>('');

  useEffect(() => {
    loadPrices();
  }, []);

  async function loadPrices() {
    try {
      setLoading(true);
      setError(null);
      const prices = await fetchLatestMetalPrices();
      setMetalPrices(prices);
      setLastUpdate(new Date(prices.timestamp).toLocaleString());
    } catch (err) {
      console.error('Error loading metal prices:', err);
      setError('Could not load current metal prices');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 border border-green-200">
        <div className="flex items-center gap-3">
          <RefreshCw className="w-5 h-5 animate-spin text-green-600" />
          <span className="text-green-800 font-medium">Loading current metal prices...</span>
        </div>
      </div>
    );
  }

  if (error || !metalPrices) {
    return (
      <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-xl p-6 border border-red-200">
        <div className="flex items-center gap-3 mb-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <span className="text-red-800 font-medium">{error || 'Metal prices unavailable'}</span>
        </div>
        <button
          onClick={loadPrices}
          className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Retry
        </button>
      </div>
    );
  }

  if (orderItems.length === 0) {
    return null;
  }

  const costBreakdown = calculateTotalOrderCost(
    orderItems.map(item => ({
      file: item.file,
      metalKarat: item.metalKarat,
      quantity: item.quantity,
      assignedStones: item.assignedStones,
      customLaborCost: customLaborCosts?.[item.file.id],
    })),
    metalPrices
  );

  return (
    <div className="space-y-4">
      {/* Current Metal Prices Header */}
      <div className="bg-gradient-to-r from-yellow-50 via-amber-50 to-orange-50 rounded-xl p-4 border border-amber-200">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-amber-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Current Metal Prices
          </h3>
          <button
            onClick={loadPrices}
            className="flex items-center gap-2 px-3 py-1 text-sm bg-white border border-amber-300 rounded-lg hover:bg-amber-50 transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            Refresh
          </button>
        </div>
        <div className="grid grid-cols-3 gap-3 text-sm">
          {metalPrices.metals.map(metal => (
            <div key={metal.metal_type} className="bg-white rounded-lg p-3 border border-amber-200">
              <div className="font-semibold text-amber-900">
                {metal.metal_type === 'XAU' ? '💛 Gold' : metal.metal_type === 'XAG' ? '⚪ Silver' : '⚪ Platinum'}
              </div>
              <div className="text-xs text-amber-700 mt-1">
                {formatCurrency(metal.price_per_oz)}/oz
              </div>
            </div>
          ))}
        </div>
        <div className="text-xs text-amber-600 mt-2">
          Last updated: {lastUpdate}
        </div>
      </div>

      {/* Item-by-Item Breakdown */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
        <h3 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
          <DollarSign className="w-5 h-5" />
          Cost Breakdown by Item
        </h3>
        <div className="space-y-3">
          {costBreakdown.items.map((item, index) => {
            const orderItem = orderItems[index];
            return (
              <div key={index} className="bg-white rounded-lg p-3 border border-blue-200">
                <div className="font-medium text-blue-900 mb-2">
                  {orderItem.file.model_number} {orderItem.quantity > 1 && `(×${orderItem.quantity})`}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-blue-700">Metal:</span>
                    <span className="ml-2 font-semibold text-blue-900">
                      {item.metalWeight.toFixed(2)}g × {formatCurrency(item.metalPricePerGram)} = {formatCurrency(item.metalCost)}
                    </span>
                  </div>
                  <div>
                    <span className="text-blue-700">Labor:</span>
                    <span className="ml-2 font-semibold text-blue-900">{formatCurrency(item.laborCost)}</span>
                  </div>
                  {item.stonesCost > 0 && (
                    <div>
                      <span className="text-blue-700">Stones:</span>
                      <span className="ml-2 font-semibold text-blue-900">{formatCurrency(item.stonesCost)}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-blue-700">Total Cost:</span>
                    <span className="ml-2 font-bold text-blue-900">{formatCurrency(item.totalCost)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Total Summary */}
      <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 border border-green-300 shadow-lg">
        <h3 className="font-bold text-green-900 text-lg mb-4 flex items-center gap-2">
          <DollarSign className="w-6 h-6" />
          Order Total Summary
        </h3>
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-green-800">Total Metal Cost:</span>
            <span className="font-semibold text-green-900 text-lg">{formatCurrency(costBreakdown.totalMetalCost)}</span>
          </div>
          {costBreakdown.totalStonesCost > 0 && (
            <div className="flex justify-between items-center">
              <span className="text-green-800">Total Stones Cost:</span>
              <span className="font-semibold text-green-900 text-lg">{formatCurrency(costBreakdown.totalStonesCost)}</span>
            </div>
          )}
          <div className="flex justify-between items-center">
            <span className="text-green-800">Total Labor Cost:</span>
            <span className="font-semibold text-green-900 text-lg">{formatCurrency(costBreakdown.totalLaborCost)}</span>
          </div>
          <div className="h-px bg-green-300 my-2"></div>
          <div className="flex justify-between items-center">
            <span className="font-bold text-green-900">Total Manufacturing Cost:</span>
            <span className="font-bold text-green-900 text-xl">{formatCurrency(costBreakdown.grandTotal)}</span>
          </div>
          <div className="h-px bg-green-300 my-2"></div>
          <div className="flex justify-between items-center">
            <span className="text-green-800">Profit Margin (40%):</span>
            <span className="font-semibold text-green-600 text-lg">+{formatCurrency(costBreakdown.totalProfit)}</span>
          </div>
          <div className="flex justify-between items-center bg-green-200 rounded-lg p-3 mt-3">
            <span className="font-bold text-green-900 text-lg">Suggested Sale Price:</span>
            <span className="font-bold text-green-900 text-2xl">{formatCurrency(costBreakdown.suggestedTotal)}</span>
          </div>
        </div>

        <div className="mt-4 p-3 bg-white rounded-lg border border-green-300">
          <div className="text-xs text-green-700">
            <p className="font-semibold mb-1">💡 Pricing Notes:</p>
            <ul className="list-disc list-inside space-y-1 text-green-600">
              <li>Metal prices are updated in real-time</li>
              <li>Labor costs are estimated based on weight and complexity</li>
              <li>40% profit margin is suggested for retail pricing</li>
              <li>Adjust final price based on market conditions</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
