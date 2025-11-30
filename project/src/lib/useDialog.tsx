import { createContext, useContext, useState, ReactNode } from 'react';
import CustomDialog from '../components/CustomDialog';
import Toast from '../components/Toast';

type DialogType = 'success' | 'error' | 'info' | 'warning' | 'confirm';

interface DialogConfig {
  title?: string;
  message: string;
  type?: DialogType;
  onConfirm?: () => void;
  confirmText?: string;
  cancelText?: string;
}

interface ToastConfig {
  message: string;
  type?: 'success' | 'error' | 'info' | 'warning';
  duration?: number;
}

interface DialogContextType {
  showDialog: (config: DialogConfig) => void;
  showToast: (config: ToastConfig) => void;
  alert: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  confirm: (message: string, onConfirm: () => void, title?: string) => void;
}

const DialogContext = createContext<DialogContextType | undefined>(undefined);

export function DialogProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<(DialogConfig & { isOpen: boolean }) | null>(null);
  const [toasts, setToasts] = useState<Array<ToastConfig & { id: number }>>([]);
  const [toastId, setToastId] = useState(0);

  const showDialog = (config: DialogConfig) => {
    setDialog({ ...config, isOpen: true });
  };

  const showToast = (config: ToastConfig) => {
    const id = toastId;
    setToastId(prev => prev + 1);
    setToasts(prev => [...prev, { ...config, id }]);
  };

  const alert = (message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    showDialog({ message, type });
  };

  const confirm = (message: string, onConfirm: () => void, title?: string) => {
    showDialog({ message, type: 'confirm', onConfirm, title });
  };

  const closeDialog = () => {
    setDialog(null);
  };

  const closeToast = (id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return (
    <DialogContext.Provider value={{ showDialog, showToast, alert, confirm }}>
      {children}

      {dialog && (
        <CustomDialog
          isOpen={dialog.isOpen}
          onClose={closeDialog}
          title={dialog.title}
          message={dialog.message}
          type={dialog.type}
          onConfirm={dialog.onConfirm}
          confirmText={dialog.confirmText}
          cancelText={dialog.cancelText}
        />
      )}

      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3">
        {toasts.map(toast => (
          <Toast
            key={toast.id}
            message={toast.message}
            type={toast.type}
            duration={toast.duration}
            onClose={() => closeToast(toast.id)}
          />
        ))}
      </div>
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error('useDialog must be used within DialogProvider');
  }
  return context;
}
