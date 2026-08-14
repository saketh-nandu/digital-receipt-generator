import { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Eye,
  Trash2,
  Printer,
  ArrowLeft,
  History as HistoryIcon,
  X,
  Download,
} from 'lucide-react';
import {
  getAllReceipts,
  deleteReceipt,
  getSettings,
  type Receipt,
  type ShopSettings,
} from '@/lib/db';
import { formatMoney, formatDate, formatTime } from '@/lib/calc';
import { useToast } from '@/components/Toast';
import Modal from '@/components/Modal';
import ReceiptPrint from '@/components/ReceiptPrint';
import EmptyState from '@/components/EmptyState';
import { downloadReceiptHTML } from '@/lib/download';
import type { Page } from '@/App';

export default function HistoryPage({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [search, setSearch] = useState('');
  const [viewing, setViewing] = useState<Receipt | null>(null);
  const { show } = useToast();

  const load = async () => {
    const [r, s] = await Promise.all([getAllReceipts(), getSettings()]);
    setReceipts(r);
    setSettings(s);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (!search) return receipts;
    const q = search.toLowerCase();
    return receipts.filter(
      (r) =>
        r.receiptNumber.toLowerCase().includes(q) ||
        (r.customerName || '').toLowerCase().includes(q) ||
        String(r.total).includes(q)
    );
  }, [receipts, search]);

  const handleDelete = async (r: Receipt) => {
    if (!confirm(`Delete receipt ${r.receiptNumber}?`)) return;
    await deleteReceipt(r.id);
    show('Receipt deleted');
    load();
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    if (viewing) downloadReceiptHTML(viewing, settings);
  };

  const currency = settings?.currency ?? '₹';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">Receipt History</h1>
          <p className="text-sm text-stone-400 mt-1">Search, view, print, or delete past receipts.</p>
        </div>
        <button onClick={() => onNavigate('new')} className="btn-primary self-start sm:self-auto">
          <HistoryIcon size={18} />
          New Receipt
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
        <input
          className="input pl-10"
          placeholder="Search by receipt number, customer, or amount..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {receipts.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<HistoryIcon size={28} />}
            title="No receipts yet"
            message="Create your first receipt to see it here."
            action={
              <button onClick={() => onNavigate('new')} className="btn-primary">
                New Receipt
              </button>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-sm text-stone-400">No receipts match your search.</p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="card overflow-hidden hidden sm:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-100 bg-stone-50/50">
                  <th className="text-left font-semibold text-stone-500 px-5 py-3">Receipt</th>
                  <th className="text-left font-semibold text-stone-500 px-5 py-3">Date</th>
                  <th className="text-left font-semibold text-stone-500 px-5 py-3">Customer</th>
                  <th className="text-right font-semibold text-stone-500 px-5 py-3">Total</th>
                  <th className="text-right font-semibold text-stone-500 px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-stone-50/50 transition">
                    <td className="px-5 py-3 font-semibold text-stone-700">{r.receiptNumber}</td>
                    <td className="px-5 py-3 text-stone-500">
                      {formatDate(r.createdAt)}
                      <span className="text-xs text-stone-400 ml-1.5">{formatTime(r.createdAt)}</span>
                    </td>
                    <td className="px-5 py-3 text-stone-600">{r.customerName || 'Walk-in'}</td>
                    <td className="px-5 py-3 text-right font-bold text-stone-700 tabular-nums">
                      {formatMoney(r.total, currency)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => setViewing(r)} className="btn-ghost px-2 py-1.5" title="View">
                          <Eye size={16} />
                        </button>
                        <button onClick={() => { setViewing(r); setTimeout(handlePrint, 100); }} className="btn-ghost px-2 py-1.5" title="Print">
                          <Printer size={16} />
                        </button>
                        <button onClick={() => handleDelete(r)} className="btn-ghost px-2 py-1.5 text-red-500 hover:bg-red-50" title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="sm:hidden space-y-2.5">
            {filtered.map((r) => (
              <div key={r.id} className="card p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-stone-700 text-sm">{r.receiptNumber}</span>
                  <span className="font-bold text-stone-700 tabular-nums">{formatMoney(r.total, currency)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-stone-400">{formatDate(r.createdAt)} · {formatTime(r.createdAt)}</p>
                    <p className="text-xs text-stone-500 mt-0.5">{r.customerName || 'Walk-in'}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setViewing(r)} className="btn-ghost px-2 py-1.5">
                      <Eye size={16} />
                    </button>
                    <button onClick={() => handleDelete(r)} className="btn-ghost px-2 py-1.5 text-red-500">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* View modal */}
      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Receipt Preview" maxWidth="max-w-sm">
        {viewing && (
          <div className="print-ancestor">
            <div className="border border-stone-200 rounded-xl overflow-hidden mb-4 print-ancestor">
              <ReceiptPrint receipt={viewing} settings={settings} />
            </div>
            <div className="flex gap-2 no-print">
              <button onClick={() => setViewing(null)} className="btn-secondary flex-1">
                <ArrowLeft size={16} />
                Close
              </button>
              <button onClick={handleDownload} className="btn-secondary flex-1">
                <Download size={16} />
                Download
              </button>
              <button onClick={handlePrint} className="btn-primary flex-1">
                <Printer size={16} />
                Print
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
