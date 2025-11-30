import { X, Download } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { downloadPDF, getPDFDataUrl } from '../lib/pdfGenerator';

interface PDFPreviewModalProps {
  pdf: jsPDF;
  filename: string;
  onClose: () => void;
}

export default function PDFPreviewModal({ pdf, filename, onClose }: PDFPreviewModalProps) {
  const pdfDataUrl = getPDFDataUrl(pdf);

  const handleDownload = () => {
    downloadPDF(pdf, filename);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col border-2 border-slate-300">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-4 text-white flex items-center justify-between rounded-t-2xl shadow-lg">
          <div>
            <h2 className="text-xl font-bold">PDF Preview</h2>
            <p className="text-blue-100 text-sm mt-1">{filename}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 px-4 py-2 bg-white text-blue-600 rounded-lg hover:bg-blue-50 transition-colors font-semibold shadow-md"
            >
              <Download className="w-4 h-4" />
              Download
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-blue-700 rounded-lg transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-100 p-4">
          <div className="bg-white shadow-lg mx-auto" style={{ width: '210mm' }}>
            <iframe
              src={pdfDataUrl}
              className="w-full border-0"
              style={{ height: '297mm' }}
              title="PDF Preview"
            />
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center rounded-b-2xl">
          <p className="text-sm text-slate-600">
            Review the PDF before downloading
          </p>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors font-semibold"
            >
              Close
            </button>
            <button
              onClick={handleDownload}
              className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all font-semibold flex items-center gap-2 shadow-md"
            >
              <Download className="w-4 h-4" />
              Download PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
