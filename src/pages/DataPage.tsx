import { useState, useRef } from 'react';
import {
  Download,
  Upload,
  Trash2,
  Database,
  AlertTriangle,
  X,
} from 'lucide-react';
import { exportAllData, importAllData, clearAllData } from '@/lib/db';
import { useToast } from '@/components/Toast';
import Modal from '@/components/Modal';

export default function DataPage({ onCleared }: { onCleared: () => void }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { show } = useToast();

  const handleExport = async () => {
    const json = await exportAllData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    show('Data exported successfully');
  };

  const handleImportClick = () => {
    fileRef.current?.click();
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      await importAllData(text);
      show('Data imported successfully');
      onCleared();
    } catch {
      show('Import failed. Invalid backup file.', 'error');
    }
    setImporting(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleClear = async () => {
    await clearAllData();
    setConfirmOpen(false);
    show('All data deleted');
    onCleared();
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-stone-800">Data Management</h1>
        <p className="text-sm text-stone-400 mt-1">Backup, restore, or clear your application data.</p>
      </div>

      {/* Export */}
      <div className="card p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
            <Download size={20} />
          </div>
          <div className="flex-1">
            <h2 className="text-base font-bold text-stone-800">Export Data</h2>
            <p className="text-sm text-stone-400 mt-0.5 mb-3">
              Download all products, receipts, and settings as a JSON backup file.
            </p>
            <button onClick={handleExport} className="btn-secondary">
              <Download size={16} />
              Export as JSON
            </button>
          </div>
        </div>
      </div>

      {/* Import */}
      <div className="card p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 shrink-0">
            <Upload size={20} />
          </div>
          <div className="flex-1">
            <h2 className="text-base font-bold text-stone-800">Import Data</h2>
            <p className="text-sm text-stone-400 mt-0.5 mb-3">
              Restore from a previously exported JSON backup. This replaces all current data.
            </p>
            <button onClick={handleImportClick} disabled={importing} className="btn-secondary">
              <Upload size={16} />
              {importing ? 'Importing...' : 'Import JSON'}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportFile}
            />
          </div>
        </div>
      </div>

      {/* Danger zone */}
      <div className="card border-red-200 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 shrink-0">
            <AlertTriangle size={20} />
          </div>
          <div className="flex-1">
            <h2 className="text-base font-bold text-red-700">Danger Zone</h2>
            <p className="text-sm text-stone-400 mt-0.5 mb-3">
              Permanently delete all products, receipts, and settings from this browser.
            </p>
            <button onClick={() => setConfirmOpen(true)} className="btn-danger">
              <Trash2 size={16} />
              Delete All Data
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-stone-400 px-1">
        <Database size={14} />
        All data is stored locally in your browser via IndexedDB. No data is sent to any server.
      </div>

      {/* Confirm modal */}
      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Delete All Data?">
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl bg-red-50 p-4">
            <AlertTriangle size={20} className="text-red-600 shrink-0 mt-0.5" />
            <p className="text-sm text-red-700">
              This will permanently remove your products, receipts, and shop settings from this browser.
              This action cannot be undone.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setConfirmOpen(false)} className="btn-secondary">
              <X size={16} />
              Cancel
            </button>
            <button onClick={handleClear} className="btn-danger">
              <Trash2 size={16} />
              Delete Everything
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
