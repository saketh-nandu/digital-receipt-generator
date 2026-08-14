import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus,
  Minus,
  Trash2,
  Search,
  PackagePlus,
  Printer,
  Check,
  ArrowLeft,
  Wallet,
  Banknote,
  CreditCard,
  MoreHorizontal,
  Download,
} from 'lucide-react';
import {
  getAllProducts,
  getNextReceiptNumber,
  saveReceipt,
  saveProduct,
  type Product,
  type ReceiptItem,
  type ShopSettings,
  type Receipt,
} from '@/lib/db';
import {
  calcItemTotal,
  calcSubtotal,
  calcTaxable,
  calcTaxAmount,
  calcGrandTotal,
  formatMoney,
  validateSettings,
} from '@/lib/calc';
import { useToast } from '@/components/Toast';
import Modal from '@/components/Modal';
import ReceiptPrint from '@/components/ReceiptPrint';
import { downloadReceiptHTML } from '@/lib/download';
import type { Page } from '@/App';

const PAYMENTS = [
  { id: 'Cash', icon: Banknote },
  { id: 'UPI', icon: Wallet },
  { id: 'Card', icon: CreditCard },
  { id: 'Other', icon: MoreHorizontal },
];

export default function NewReceipt({
  settings,
  onSaved,
  onNavigate,
}: {
  settings: ShopSettings | null;
  onSaved: () => void;
  onNavigate: (p: Page) => void;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [items, setItems] = useState<ReceiptItem[]>([]);
  const [search, setSearch] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discount, setDiscount] = useState('');
  const [taxPct, setTaxPct] = useState('');
  const [payment, setPayment] = useState('Cash');
  const [customModal, setCustomModal] = useState(false);
  const [savedReceipt, setSavedReceipt] = useState<Receipt | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // custom item form
  const [cName, setCName] = useState('');
  const [cPrice, setCPrice] = useState('');
  const [cQty, setCQty] = useState('1');
  const [cSave, setCSave] = useState(false);

  const { show } = useToast();

  useEffect(() => {
    getAllProducts().then(setProducts);
    if (settings) {
      setTaxPct(String(settings.defaultTax || 0));
    }
  }, [settings]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    if (savedReceipt) {
      const timer = setTimeout(() => window.print(), 300);
      return () => clearTimeout(timer);
    }
  }, [savedReceipt]);

  const currency = settings?.currency ?? '₹';

  const filteredProducts = useMemo(
    () =>
      products.filter((p) =>
        !search || p.name.toLowerCase().includes(search.toLowerCase())
      ),
    [products, search]
  );

  const subtotal = calcSubtotal(items);
  const discountNum = Math.min(parseFloat(discount) || 0, subtotal);
  const taxNum = parseFloat(taxPct) || 0;
  const taxable = calcTaxable(subtotal, discountNum);
  const taxAmount = calcTaxAmount(taxable, taxNum);
  const grandTotal = calcGrandTotal(taxable, taxAmount);

  const addItem = (name: string, price: number) => {
    setItems((prev) => {
      const existing = prev.find(
        (i) => i.name.toLowerCase() === name.toLowerCase()
      );
      if (existing) {
        return prev.map((i) =>
          i.name === existing.name
            ? {
                ...i,
                quantity: i.quantity + 1,
                total: calcItemTotal(i.price, i.quantity + 1),
              }
            : i
        );
      }
      return [...prev, { name, price, quantity: 1, total: calcItemTotal(price, 1) }];
    });
  };

  const changeQty = (index: number, delta: number) => {
    setItems((prev) =>
      prev
        .map((it, i) => {
          if (i !== index) return it;
          const newQty = it.quantity + delta;
          if (newQty <= 0) return null;
          return { ...it, quantity: newQty, total: calcItemTotal(it.price, newQty) };
        })
        .filter(Boolean) as ReceiptItem[]
    );
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddCustom = async () => {
    const trimmed = cName.trim();
    if (!trimmed) {
      show('Item name cannot be empty', 'error');
      return;
    }
    const p = parseFloat(cPrice);
    if (isNaN(p) || p < 0) {
      show('Price cannot be negative', 'error');
      return;
    }
    const q = parseInt(cQty);
    if (isNaN(q) || q <= 0) {
      show('Quantity must be greater than zero', 'error');
      return;
    }
    setItems((prev) => {
      const existing = prev.find((i) => i.name.toLowerCase() === trimmed.toLowerCase());
      if (existing) {
        return prev.map((i) =>
          i.name === existing.name
            ? { ...i, quantity: i.quantity + q, total: calcItemTotal(i.price, i.quantity + q) }
            : i
        );
      }
      return [...prev, { name: trimmed, price: p, quantity: q, total: calcItemTotal(p, q) }];
    });
    if (cSave) {
      const dup = products.find((p) => p.name.toLowerCase() === trimmed.toLowerCase());
      if (!dup) {
        await saveProduct({ name: trimmed, category: 'Custom', price: p });
        setProducts(await getAllProducts());
      }
    }
    setCName('');
    setCPrice('');
    setCQty('1');
    setCSave(false);
    setCustomModal(false);
    show('Custom item added');
  };

  const handleGenerate = async () => {
    if (!settings || !settings.shopName.trim()) {
      show('Please configure your shop name in Settings first', 'error');
      return;
    }
    if (items.length === 0) {
      show('Add at least one item to the receipt', 'error');
      return;
    }
    const err = validateSettings(settings);
    if (err) {
      show(err, 'error');
      return;
    }

    const receiptNumber = await getNextReceiptNumber();
    const receipt: Omit<Receipt, 'id'> = {
      receiptNumber,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      items,
      subtotal,
      discount: discountNum,
      taxPercentage: taxNum,
      taxAmount,
      total: grandTotal,
      paymentMethod: payment,
      createdAt: Date.now(),
    };
    const saved = await saveReceipt(receipt);
    setSavedReceipt(saved);
    onSaved();
    show('Receipt generated');
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    if (savedReceipt) downloadReceiptHTML(savedReceipt, settings);
  };

  const handleNewReceipt = () => {
    setSavedReceipt(null);
    setItems([]);
    setCustomerName('');
    setCustomerPhone('');
    setDiscount('');
    setTaxPct(String(settings?.defaultTax || 0));
    setPayment('Cash');
  };

  // Saved receipt view
  if (savedReceipt) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between no-print">
          <button onClick={handleNewReceipt} className="btn-secondary">
            <ArrowLeft size={18} />
            New Receipt
          </button>
          <div className="flex gap-2">
            <button onClick={() => onNavigate('history')} className="btn-secondary">
              View History
            </button>
            <button onClick={handleDownload} className="btn-secondary">
              <Download size={18} />
              Download
            </button>
            <button onClick={handlePrint} className="btn-primary">
              <Printer size={18} />
              Print Receipt
            </button>
          </div>
        </div>

        <div className="flex justify-center print-ancestor">
          <div className="card overflow-hidden shadow-md print-ancestor">
            <ReceiptPrint receipt={savedReceipt} settings={settings} />
          </div>
        </div>

        <div className="text-center no-print">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700">
            <Check size={16} />
            Receipt {savedReceipt.receiptNumber} saved successfully
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between no-print">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">New Receipt</h1>
          <p className="text-sm text-stone-400 mt-1">Click products to add, adjust quantities, and generate.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 no-print">
        {/* Left: Product picker */}
        <div className="lg:col-span-3 space-y-4">
          {/* Customer */}
          <div className="card p-4">
            <h2 className="text-sm font-bold text-stone-700 mb-3">Customer Details (optional)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                className="input"
                placeholder="Customer name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
              <input
                className="input"
                placeholder="Phone number"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
          </div>

          {/* Quick add */}
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-stone-700">Quick Add</h2>
              <button onClick={() => setCustomModal(true)} className="btn-secondary py-2 px-3 text-xs">
                <PackagePlus size={16} />
                Custom Item
              </button>
            </div>
            <div className="relative mb-3">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                ref={searchRef}
                className="input pl-10"
                placeholder="Search products... (press / to focus)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {products.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-stone-400 mb-3">
                  No products saved. Add products for faster billing, or use Custom Item.
                </p>
                <button onClick={() => onNavigate('products')} className="btn-secondary text-xs">
                  Go to Products
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {filteredProducts.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => addItem(p.name, p.price)}
                    className="group flex flex-col items-start rounded-xl border border-stone-200 bg-white p-3 text-left transition hover:border-emerald-400 hover:bg-emerald-50/30 active:scale-[0.97]"
                  >
                    <span className="text-sm font-semibold text-stone-700 group-hover:text-emerald-700">
                      {p.name}
                    </span>
                    <span className="text-xs text-stone-400 mt-0.5">
                      {formatMoney(p.price, currency)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Cart */}
        <div className="lg:col-span-2">
          <div className="card p-4 sticky top-4">
            <h2 className="text-sm font-bold text-stone-700 mb-3">Receipt Cart</h2>

            {items.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm text-stone-400">No items added yet.</p>
                <p className="text-xs text-stone-300 mt-1">Click products from Quick Add.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[280px] overflow-y-auto">
                {items.map((item, i) => (
                  <div key={i} className="flex items-center gap-2 rounded-lg border border-stone-100 p-2.5">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-stone-700 truncate">{item.name}</p>
                      <p className="text-xs text-stone-400">{formatMoney(item.price, currency)} each</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => changeQty(i, -1)} className="flex h-7 w-7 items-center justify-center rounded-md bg-stone-100 text-stone-600 hover:bg-stone-200">
                        <Minus size={14} />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                      <button onClick={() => changeQty(i, 1)} className="flex h-7 w-7 items-center justify-center rounded-md bg-stone-100 text-stone-600 hover:bg-stone-200">
                        <Plus size={14} />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-stone-700 tabular-nums w-16 text-right">
                      {formatMoney(item.total, currency)}
                    </span>
                    <button onClick={() => removeItem(i)} className="text-stone-300 hover:text-red-500 ml-1">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Totals */}
            <div className="mt-4 pt-4 border-t border-stone-100 space-y-2.5">
              <div className="flex justify-between text-sm">
                <span className="text-stone-500">Subtotal</span>
                <span className="font-semibold tabular-nums">{formatMoney(subtotal, currency)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-stone-500">Discount</span>
                <div className="flex items-center gap-1">
                  <span className="text-stone-400 text-xs">{currency}</span>
                  <input
                    type="number"
                    min={0}
                    max={subtotal}
                    className="input w-24 py-1.5 text-right"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-stone-500">Tax / GST %</span>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  className="input w-24 py-1.5 text-right"
                  value={taxPct}
                  onChange={(e) => setTaxPct(e.target.value)}
                  placeholder="0"
                />
              </div>
              <div className="flex justify-between pt-2 border-t border-stone-100">
                <span className="font-bold text-stone-800">TOTAL</span>
                <span className="text-lg font-bold text-emerald-700 tabular-nums">
                  {formatMoney(grandTotal, currency)}
                </span>
              </div>
            </div>

            {/* Payment */}
            <div className="mt-4">
              <p className="text-sm font-medium text-stone-600 mb-2">Payment Method</p>
              <div className="grid grid-cols-4 gap-1.5">
                {PAYMENTS.map((p) => {
                  const Icon = p.icon;
                  const active = payment === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setPayment(p.id)}
                      className={`flex flex-col items-center gap-1 rounded-lg py-2.5 text-xs font-medium transition ${
                        active
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-stone-50 text-stone-500 hover:bg-stone-100'
                      }`}
                    >
                      <Icon size={16} />
                      {p.id}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Generate */}
            <button
              onClick={handleGenerate}
              disabled={items.length === 0}
              className="btn-primary w-full mt-4"
            >
              <Check size={18} />
              Generate Receipt
            </button>
          </div>
        </div>
      </div>

      {/* Custom item modal */}
      <Modal open={customModal} onClose={() => setCustomModal(false)} title="Add Custom Item">
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="cName">Item Name <span className="text-red-500">*</span></label>
            <input
              id="cName"
              className="input"
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              placeholder="Custom item"
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="cPrice">Price <span className="text-red-500">*</span></label>
              <input
                id="cPrice"
                type="number"
                min={0}
                step="0.5"
                className="input"
                value={cPrice}
                onChange={(e) => setCPrice(e.target.value)}
                placeholder="50"
              />
            </div>
            <div>
              <label className="label" htmlFor="cQty">Quantity</label>
              <input
                id="cQty"
                type="number"
                min={1}
                className="input"
                value={cQty}
                onChange={(e) => setCQty(e.target.value)}
                placeholder="1"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-stone-600 cursor-pointer">
            <input
              type="checkbox"
              checked={cSave}
              onChange={(e) => setCSave(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300 text-emerald-600 focus:ring-emerald-500"
            />
            Save this item to products
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setCustomModal(false)} className="btn-secondary">
              Cancel
            </button>
            <button onClick={handleAddCustom} className="btn-primary">
              Add to Receipt
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
