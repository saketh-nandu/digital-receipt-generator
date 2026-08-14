import { useState, useEffect } from 'react';
import { Store, Save } from 'lucide-react';
import { getSettings, saveSettings, type ShopSettings } from '@/lib/db';
import { useToast } from '@/components/Toast';

export default function SettingsPage({ onSaved }: { onSaved: () => void }) {
  const [form, setForm] = useState<ShopSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const { show } = useToast();

  useEffect(() => {
    getSettings().then(setForm);
  }, []);

  if (!form) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-stone-300 border-t-emerald-600" />
      </div>
    );
  }

  const update = (field: keyof ShopSettings, value: string | number) => {
    setForm((f) => ({ ...f!, [field]: value }));
  };

  const handleSave = async () => {
    if (!form.shopName.trim()) {
      show('Shop name is required', 'error');
      return;
    }
    setSaving(true);
    await saveSettings(form);
    setSaving(false);
    onSaved();
    show('Settings saved successfully');
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-stone-800">Shop Settings</h1>
        <p className="text-sm text-stone-400 mt-1">Configure your shop details shown on receipts.</p>
      </div>

      <div className="card p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-3 border-b border-stone-100">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <Store size={18} />
          </div>
          <h2 className="text-base font-bold text-stone-800">Shop Information</h2>
        </div>

        <div>
          <label className="label" htmlFor="shopName">Shop Name <span className="text-red-500">*</span></label>
          <input
            id="shopName"
            className="input"
            value={form.shopName}
            onChange={(e) => update('shopName', e.target.value)}
            placeholder="Sri Lakshmi Stores"
          />
        </div>

        <div>
          <label className="label" htmlFor="address">Address</label>
          <textarea
            id="address"
            className="input min-h-[72px] resize-none"
            value={form.address}
            onChange={(e) => update('address', e.target.value)}
            placeholder="123 Main Road, Hyderabad"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="phone">Phone</label>
            <input
              id="phone"
              className="input"
              value={form.phone}
              onChange={(e) => update('phone', e.target.value)}
              placeholder="9876543210"
            />
          </div>
          <div>
            <label className="label" htmlFor="email">Email (optional)</label>
            <input
              id="email"
              className="input"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              placeholder="shop@example.com"
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="gst">GST Number (optional)</label>
          <input
            id="gst"
            className="input"
            value={form.gstNumber}
            onChange={(e) => update('gstNumber', e.target.value)}
            placeholder="29ABCDE1234F1Z5"
          />
        </div>

        <div>
          <label className="label" htmlFor="footer">Receipt Footer / Message</label>
          <input
            id="footer"
            className="input"
            value={form.footerMessage}
            onChange={(e) => update('footerMessage', e.target.value)}
            placeholder="Thank You! Visit Again :)"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="currency">Currency Symbol</label>
            <input
              id="currency"
              className="input"
              value={form.currency}
              onChange={(e) => update('currency', e.target.value)}
              placeholder="₹"
            />
          </div>
          <div>
            <label className="label" htmlFor="tax">Default Tax / GST %</label>
            <input
              id="tax"
              type="number"
              min={0}
              step="0.5"
              className="input"
              value={form.defaultTax}
              onChange={(e) => update('defaultTax', parseFloat(e.target.value) || 0)}
              placeholder="0"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button onClick={handleSave} disabled={saving} className="btn-primary">
            <Save size={18} />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}
