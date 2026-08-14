import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  Package,
  History,
  Settings,
  Database,
  Receipt,
} from 'lucide-react';
import Dashboard from '@/pages/Dashboard';
import NewReceipt from '@/pages/NewReceipt';
import Products from '@/pages/Products';
import HistoryPage from '@/pages/HistoryPage';
import SettingsPage from '@/pages/SettingsPage';
import DataPage from '@/pages/DataPage';
import type { ShopSettings } from '@/lib/db';
import { getSettings } from '@/lib/db';

export type Page =
  | 'dashboard'
  | 'new'
  | 'products'
  | 'history'
  | 'settings'
  | 'data';

const NAV: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'new', label: 'New Receipt', icon: FilePlus2 },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'data', label: 'Data', icon: Database },
];

export default function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [settings, setSettings] = useState<ShopSettings | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadSettings = useCallback(async () => {
    setSettings(await getSettings());
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const navigate = (p: Page) => {
    setPage(p);
    setMobileNavOpen(false);
  };

  const refreshAll = () => {
    setRefreshKey((k) => k + 1);
    loadSettings();
  };

  const navItems = NAV.map((item) => {
    const Icon = item.icon;
    const active = page === item.id;
    return (
      <button
        key={item.id}
        onClick={() => navigate(item.id)}
        className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
          active
            ? 'bg-emerald-600 text-white shadow-sm'
            : 'text-stone-500 hover:bg-stone-200/60 hover:text-stone-700'
        }`}
      >
        <Icon size={18} strokeWidth={active ? 2.5 : 2} />
        {item.label}
      </button>
    );
  });

  return (
    <div className="flex min-h-screen bg-stone-100">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-60 flex-col border-r border-stone-200 bg-white px-4 py-6 no-print">
        <div className="flex items-center gap-2.5 px-2 mb-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Receipt size={22} strokeWidth={2.5} />
          </div>
          <div>
            <p className="text-sm font-bold text-stone-800 leading-tight">Receipt</p>
            <p className="text-xs text-stone-400 leading-tight">Generator</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1">{navItems}</nav>
        <div className="mt-auto px-2 pt-4">
          <p className="text-xs text-stone-400">
            {settings?.shopName || 'Configure your shop'}
          </p>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-30 flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3 no-print">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Receipt size={18} strokeWidth={2.5} />
          </div>
          <span className="font-bold text-stone-800">Receipt Generator</span>
        </div>
        <button
          onClick={() => setMobileNavOpen((o) => !o)}
          className="btn-ghost px-3 py-2"
          aria-label="Toggle navigation"
        >
          <LayoutDashboard size={20} />
        </button>
      </div>

      {/* Mobile nav dropdown */}
      {mobileNavOpen && (
        <div className="md:hidden fixed top-14 left-0 right-0 z-20 bg-white border-b border-stone-200 px-4 py-3 no-print shadow-lg">
          <nav className="grid grid-cols-2 gap-1.5">{navItems}</nav>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 min-w-0 pt-14 md:pt-0">
        <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
          {page === 'dashboard' && (
            <Dashboard key={`d-${refreshKey}`} onNavigate={navigate} />
          )}
          {page === 'new' && (
            <NewReceipt
              key={`n-${refreshKey}`}
              settings={settings}
              onSaved={refreshAll}
              onNavigate={navigate}
            />
          )}
          {page === 'products' && <Products key={`p-${refreshKey}`} />}
          {page === 'history' && (
            <HistoryPage key={`h-${refreshKey}`} onNavigate={navigate} />
          )}
          {page === 'settings' && (
            <SettingsPage key={`s-${refreshKey}`} onSaved={loadSettings} />
          )}
          {page === 'data' && <DataPage key={`da-${refreshKey}`} onCleared={refreshAll} />}
        </div>
      </main>
    </div>
  );
}
