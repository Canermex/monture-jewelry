import { X, Mail, Printer, MessageCircle } from 'lucide-react';
import type { jsPDF } from 'jspdf';

interface ShareDialogProps {
  isOpen: boolean;
  onClose: () => void;
  pdf: jsPDF;
  filename: string;
  modelNumber: string;
}

export default function ShareDialog({ isOpen, onClose, pdf, filename, modelNumber }: ShareDialogProps) {
  if (!isOpen) return null;

  const handlePrint = () => {
    const pdfBlob = pdf.output('blob');
    const blobUrl = URL.createObjectURL(pdfBlob);

    const printWindow = window.open(blobUrl, '_blank');
    if (printWindow) {
      printWindow.onload = () => {
        printWindow.print();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 100);
      };
    }
  };

  const handleEmail = () => {
    const pdfBase64 = pdf.output('dataurlstring');
    const subject = `Jewelry Design - ${modelNumber}`;
    const body = `Please find attached the design details for ${modelNumber}.\n\n`;

    const mailtoLink = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoLink;
  };

  const handleWhatsApp = () => {
    const pdfBlob = pdf.output('blob');
    const blobUrl = URL.createObjectURL(pdfBlob);

    const message = `Jewelry Design - ${modelNumber}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}%0A%0ANote: PDF attachment needs to be sent separately`;

    window.open(whatsappUrl, '_blank');

    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    link.click();

    setTimeout(() => URL.revokeObjectURL(blobUrl), 100);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full transform transition-all animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition-colors"
        >
          <X className="w-5 h-5 text-gray-400" />
        </button>

        <div className="p-6">
          <h3 className="text-2xl font-bold text-gray-900 mb-2">
            Share Design
          </h3>
          <p className="text-gray-600 mb-6">
            Choose how you'd like to share this design
          </p>

          <div className="space-y-3">
            <button
              onClick={handlePrint}
              className="w-full flex items-center gap-4 p-4 bg-gradient-to-r from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200 border-2 border-blue-200 rounded-xl transition-all group"
            >
              <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                <Printer className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1 text-left">
                <h4 className="font-semibold text-gray-900 text-lg">Print</h4>
                <p className="text-sm text-gray-600">Send to printer</p>
              </div>
            </button>

            <button
              onClick={handleEmail}
              className="w-full flex items-center gap-4 p-4 bg-gradient-to-r from-green-50 to-green-100 hover:from-green-100 hover:to-green-200 border-2 border-green-200 rounded-xl transition-all group"
            >
              <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                <Mail className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1 text-left">
                <h4 className="font-semibold text-gray-900 text-lg">Email</h4>
                <p className="text-sm text-gray-600">Send via email</p>
              </div>
            </button>

            <button
              onClick={handleWhatsApp}
              className="w-full flex items-center gap-4 p-4 bg-gradient-to-r from-emerald-50 to-emerald-100 hover:from-emerald-100 hover:to-emerald-200 border-2 border-emerald-200 rounded-xl transition-all group"
            >
              <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                <MessageCircle className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1 text-left">
                <h4 className="font-semibold text-gray-900 text-lg">WhatsApp</h4>
                <p className="text-sm text-gray-600">Share via WhatsApp</p>
              </div>
            </button>
          </div>
        </div>

        <div className="px-6 pb-6">
          <button
            onClick={onClose}
            className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
