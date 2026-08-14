import { useState, useEffect } from 'react';
import {
  FilePlus2,
  IndianRupee,
  FileText,
  Package,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import { getAllReceipts, getAllProducts, getSettings, type Receipt, type Product, type ShopSettings } from '@/lib/db';
import { formatMoney, formatTime, isToday, greeting } from '@/lib/calc';
import type { Page } from '@/App';

export default function Dashboard({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [r, p, s] = await Promise.all([
        getAllReceipts(),
        getAllProducts(),
        getSettings(),
      ]);
      setReceipts(r);
      setProducts(p);
      setSettings(s);
      setLoading(false);
    })();
  }, []);

  const todayReceipts = receipts.filter((r) => isToday(r.createdAt));
  const todaySales = todayReceipts.reduce((sum, r) => sum + r.total, 0);
  const recent = receipts.slice(0, 5);
  const currency = settings?.currency ?? '₹';

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-stone-300 border-t-emerald-600" />
      </div>
    );
  }

  const stats = [
    { label: "Today's Sales", value: formatMoney(todaySales, currency), icon: IndianRupee, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Receipts Today', value: String(todayReceipts.length), icon: FileText, color: 'text-blue-600 bg-blue-50' },
    { label: 'Total Products', value: String(products.length), icon: Package, color: 'text-amber-600 bg-amber-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-sm text-stone-400 mb-1">
            {greeting()}, {settings?.shopName || 'Shop Owner'}
          </p>
          <h1 className="text-2xl font-bold text-stone-800">Dashboard</h1>
        </div>
        <button onClick={() => onNavigate('new')} className="btn-primary self-start sm:self-auto">
          <FilePlus2 size={18} />
          New Receipt
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.color}`}>
                  <Icon size={20} strokeWidth={2.5} />
                </div>
              </div>
              <p className="text-sm text-stone-400 mb-0.5">{s.label}</p>
              <p className="stat-num">{s.value}</p>
            </div>
          );
        })}
      </div>

      {/* Recent receipts */}
      <div className="card">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100">
          <h2 className="text-base font-bold text-stone-800 flex items-center gap-2">
            <TrendingUp size={18} className="text-stone-400" />
            Recent Receipts
          </h2>
          <button
            onClick={() => onNavigate('history')}
            className="text-sm font-medium text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
          >
            View All <ArrowRight size={14} />
          </button>
        </div>
        {recent.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-stone-400 mb-4">No receipts yet. Create your first receipt.</p>
            <button onClick={() => onNavigate('new')} className="btn-primary">
              <FilePlus2 size={18} />
              New Receipt
            </button>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {recent.map((r) => (
              <div key={r.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-stone-50 transition">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-stone-100 text-stone-500 text-xs font-bold">
                    {r.receiptNumber.slice(-3)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-stone-700">{r.receiptNumber}</p>
                    <p className="text-xs text-stone-400">
                      {r.customerName || 'Walk-in'} · {formatTime(r.createdAt)}
                    </p>
                  </div>
                </div>
                <p className="text-sm font-bold text-stone-800 tabular-nums">
                  {formatMoney(r.total, currency)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
