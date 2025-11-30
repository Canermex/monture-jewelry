import { CheckCircle2, AlertCircle, Info, XCircle, X } from 'lucide-react';
import { useEffect } from 'react';

interface Props {
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  onClose: () => void;
  autoClose?: number;
}

export default function NotificationDialog({ type, title, message, onClose, autoClose }: Props) {
  useEffect(() => {
    if (autoClose) {
      const timer = setTimeout(onClose, autoClose);
      return () => clearTimeout(timer);
    }
  }, [autoClose, onClose]);

  const config = {
    success: {
      icon: CheckCircle2,
      bgColor: 'bg-gradient-to-br from-emerald-50 to-teal-50',
      borderColor: 'border-emerald-200',
      iconColor: 'text-emerald-600',
      titleColor: 'text-emerald-900',
      buttonColor: 'bg-emerald-600 hover:bg-emerald-700',
    },
    error: {
      icon: XCircle,
      bgColor: 'bg-gradient-to-br from-rose-50 to-red-50',
      borderColor: 'border-rose-200',
      iconColor: 'text-rose-600',
      titleColor: 'text-rose-900',
      buttonColor: 'bg-rose-600 hover:bg-rose-700',
    },
    warning: {
      icon: AlertCircle,
      bgColor: 'bg-gradient-to-br from-amber-50 to-orange-50',
      borderColor: 'border-amber-200',
      iconColor: 'text-amber-600',
      titleColor: 'text-amber-900',
      buttonColor: 'bg-amber-600 hover:bg-amber-700',
    },
    info: {
      icon: Info,
      bgColor: 'bg-gradient-to-br from-blue-50 to-indigo-50',
      borderColor: 'border-blue-200',
      iconColor: 'text-blue-600',
      titleColor: 'text-blue-900',
      buttonColor: 'bg-blue-600 hover:bg-blue-700',
    },
  };

  const { icon: Icon, bgColor, borderColor, iconColor, titleColor, buttonColor } = config[type];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className={`relative w-full max-w-md ${bgColor} border-2 ${borderColor} rounded-2xl shadow-2xl animate-in zoom-in duration-300`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-full hover:bg-white/50 transition-colors"
        >
          <X className="w-5 h-5 text-gray-600" />
        </button>

        <div className="p-8">
          <div className="flex items-start gap-4">
            <div className={`flex-shrink-0 ${iconColor}`}>
              <Icon className="w-10 h-10" strokeWidth={2} />
            </div>

            <div className="flex-1 pt-1">
              <h3 className={`text-xl font-semibold ${titleColor} mb-2`}>
                {title}
              </h3>
              {message && (
                <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {message}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end mt-6">
            <button
              onClick={onClose}
              className={`px-6 py-2.5 ${buttonColor} text-white font-medium rounded-lg transition-all hover:shadow-lg active:scale-95`}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
