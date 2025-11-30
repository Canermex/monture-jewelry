import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import CreateOrderForm from './CreateOrderForm';

interface OrderTab {
  id: string;
  label: string;
  timestamp: number;
}

interface MultiOrderManagerProps {
  onClose: () => void;
  onSuccess?: () => void;
}

export default function MultiOrderManager({ onClose, onSuccess }: MultiOrderManagerProps) {
  const [tabs, setTabs] = useState<OrderTab[]>([
    { id: '1', label: 'Order #1', timestamp: Date.now() }
  ]);
  const [activeTab, setActiveTab] = useState('1');

  const addNewOrder = () => {
    const newId = String(Date.now());
    const newTab = {
      id: newId,
      label: `Order #${tabs.length + 1}`,
      timestamp: Date.now()
    };
    setTabs([...tabs, newTab]);
    setActiveTab(newId);
  };

  const closeTab = (tabId: string, e: React.MouseEvent) => {
    e.stopPropagation();

    if (tabs.length === 1) {
      onClose();
      return;
    }

    const newTabs = tabs.filter(t => t.id !== tabId);
    setTabs(newTabs);

    if (activeTab === tabId) {
      setActiveTab(newTabs[newTabs.length - 1].id);
    }
  };

  const handleOrderSuccess = () => {
    if (onSuccess) onSuccess();

    if (tabs.length === 1) {
      onClose();
    } else {
      const newTabs = tabs.filter(t => t.id !== activeTab);
      setTabs(newTabs);
      if (newTabs.length > 0) {
        setActiveTab(newTabs[newTabs.length - 1].id);
      } else {
        onClose();
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-7xl w-full max-h-[95vh] overflow-hidden flex flex-col">

        {/* Tabs Header */}
        <div className="bg-slate-100 border-b-2 border-slate-300 flex items-center justify-between px-2 py-2">
          <div className="flex items-center gap-1 flex-1 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`group flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
                  activeTab === tab.id
                    ? 'bg-orange-600 text-white shadow-md'
                    : 'bg-white text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                {tabs.length > 1 && (
                  <button
                    onClick={(e) => closeTab(tab.id, e)}
                    className={`p-0.5 rounded hover:bg-opacity-20 hover:bg-black ${
                      activeTab === tab.id ? 'text-white' : 'text-slate-500'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </button>
            ))}

            <button
              onClick={addNewOrder}
              className="flex items-center gap-1.5 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold text-sm ml-2"
            >
              <Plus className="w-4 h-4" />
              New Order
            </button>
          </div>

          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-200 rounded-lg transition-colors ml-2"
          >
            <X className="w-5 h-5 text-slate-600" />
          </button>
        </div>

        {/* Active Order Content */}
        <div className="flex-1 overflow-y-auto">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={activeTab === tab.id ? 'block' : 'hidden'}
            >
              <CreateOrderForm
                onClose={() => closeTab(tab.id, { stopPropagation: () => {} } as React.MouseEvent)}
                onSuccess={handleOrderSuccess}
                hideHeader={true}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
