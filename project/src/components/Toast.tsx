import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useEffect } from 'react';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastProps {
  message: string;
  type?: ToastType;
  duration?: number;
  onClose: () => void;
}

export default function Toast({ message, type = 'info', duration = 4000, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const config = {
    success: {
      Icon: CheckCircle2,
      bg: 'bg-gradient-to-r from-green-500 to-emerald-600',
      shadow: 'shadow-green-500/30'
    },
    error: {
      Icon: AlertCircle,
      bg: 'bg-gradient-to-r from-red-500 to-rose-600',
      shadow: 'shadow-red-500/30'
    },
    warning: {
      Icon: AlertTriangle,
      bg: 'bg-gradient-to-r from-amber-500 to-orange-600',
      shadow: 'shadow-amber-500/30'
    },
    info: {
      Icon: Info,
      bg: 'bg-gradient-to-r from-blue-500 to-indigo-600',
      shadow: 'shadow-blue-500/30'
    }
  };

  const { Icon, bg, shadow } = config[type];

  return (
    <div className={`${bg} ${shadow} text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 min-w-[320px] max-w-md animate-in slide-in-from-right duration-300`}>
      <Icon className="w-6 h-6 flex-shrink-0" />
      <p className="flex-1 font-medium leading-snug">{message}</p>
      <button
        onClick={onClose}
        className="p-1 rounded-lg hover:bg-white/20 transition-colors"
      >
        <X className="w-5 h-5" />
      </button>
    </div>
  );
}
