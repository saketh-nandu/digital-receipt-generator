export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  createdAt: number;
  updatedAt: number;
}

export interface ReceiptItem {
  name: string;
  price: number;
  quantity: number;
  total: number;
}

export interface Receipt {
  id: string;
  receiptNumber: string;
  customerName: string;
  customerPhone: string;
  items: ReceiptItem[];
  subtotal: number;
  discount: number;
  taxPercentage: number;
  taxAmount: number;
  total: number;
  paymentMethod: string;
  createdAt: number;
}

export interface ShopSettings {
  shopName: string;
  address: string;
  phone: string;
  email: string;
  gstNumber: string;
  footerMessage: string;
  currency: string;
  defaultTax: number;
}

export interface AppState {
  lastReceiptNumber: number;
}

const DB_NAME = 'DigitalReceiptDB';
const DB_VERSION = 1;
const STORE_PRODUCTS = 'products';
const STORE_RECEIPTS = 'receipts';
const STORE_SETTINGS = 'settings';
const STORE_APPSTATE = 'appState';
const SETTINGS_KEY = 'shop';
const APPSTATE_KEY = 'counter';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PRODUCTS)) {
        db.createObjectStore(STORE_PRODUCTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_RECEIPTS)) {
        db.createObjectStore(STORE_RECEIPTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_APPSTATE)) {
        db.createObjectStore(STORE_APPSTATE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx<T>(
  store: string,
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      })
  );
}

function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* ---------- Products ---------- */

export async function getAllProducts(): Promise<Product[]> {
  const all = await tx<Product[]>(STORE_PRODUCTS, 'readonly', (s) =>
    s.getAll()
  );
  return all.sort((a, b) => a.name.localeCompare(b.name));
}

export async function saveProduct(
  p: Omit<Product, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<Product> {
  const now = Date.now();
  const product: Product = {
    id: p.id ?? uid(),
    name: p.name.trim(),
    category: p.category.trim(),
    price: p.price,
    createdAt: p.id ? (await getProduct(p.id))?.createdAt ?? now : now,
    updatedAt: now,
  };
  await tx(STORE_PRODUCTS, 'readwrite', (s) => s.put(product));
  return product;
}

export async function getProduct(id: string): Promise<Product | undefined> {
  return tx<Product | undefined>(STORE_PRODUCTS, 'readonly', (s) => s.get(id));
}

export async function deleteProduct(id: string): Promise<void> {
  await tx(STORE_PRODUCTS, 'readwrite', (s) => s.delete(id));
}

/* ---------- Receipts ---------- */

export async function getAllReceipts(): Promise<Receipt[]> {
  const all = await tx<Receipt[]>(STORE_RECEIPTS, 'readonly', (s) =>
    s.getAll()
  );
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveReceipt(r: Omit<Receipt, 'id'>): Promise<Receipt> {
  const receipt: Receipt = { ...r, id: uid() };
  await tx(STORE_RECEIPTS, 'readwrite', (s) => s.put(receipt));
  return receipt;
}

export async function deleteReceipt(id: string): Promise<void> {
  await tx(STORE_RECEIPTS, 'readwrite', (s) => s.delete(id));
}

export async function getReceipt(id: string): Promise<Receipt | undefined> {
  return tx<Receipt | undefined>(STORE_RECEIPTS, 'readonly', (s) => s.get(id));
}

/* ---------- Settings ---------- */

const defaultSettings: ShopSettings = {
  shopName: '',
  address: '',
  phone: '',
  email: '',
  gstNumber: '',
  footerMessage: 'Thank You! Visit Again :)',
  currency: '₹',
  defaultTax: 0,
};

export async function getSettings(): Promise<ShopSettings> {
  const row = await tx<ShopSettings | undefined>(STORE_SETTINGS, 'readonly', (s) =>
    s.get(SETTINGS_KEY)
  );
  return { ...defaultSettings, ...(row ?? {}) };
}

export async function saveSettings(s: ShopSettings): Promise<void> {
  await tx(STORE_SETTINGS, 'readwrite', (st) =>
    st.put({ key: SETTINGS_KEY, ...s })
  );
}

/* ---------- App state ---------- */

export async function getNextReceiptNumber(): Promise<string> {
  const row = await tx<AppState | undefined>(STORE_APPSTATE, 'readonly', (s) =>
    s.get(APPSTATE_KEY)
  );
  const next = (row?.lastReceiptNumber ?? 0) + 1;
  await tx(STORE_APPSTATE, 'readwrite', (s) =>
    s.put({ key: APPSTATE_KEY, lastReceiptNumber: next })
  );
  return '#' + String(next).padStart(6, '0');
}

/* ---------- Export / Import / Clear ---------- */

export async function exportAllData(): Promise<string> {
  const [products, receipts, settings, appState] = await Promise.all([
    getAllProducts(),
    getAllReceipts(),
    getSettings(),
    tx<AppState | undefined>(STORE_APPSTATE, 'readonly', (s) => s.get(APPSTATE_KEY)),
  ]);
  return JSON.stringify(
    { products, receipts, settings, appState, exportedAt: new Date().toISOString() },
    null,
    2
  );
}

export async function importAllData(json: string): Promise<void> {
  const data = JSON.parse(json) as {
    products?: Product[];
    receipts?: Receipt[];
    settings?: ShopSettings;
    appState?: AppState;
  };
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction(
      [STORE_PRODUCTS, STORE_RECEIPTS, STORE_SETTINGS, STORE_APPSTATE],
      'readwrite'
    );
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
    if (data.products) {
      t.objectStore(STORE_PRODUCTS).clear();
      for (const p of data.products) t.objectStore(STORE_PRODUCTS).put(p);
    }
    if (data.receipts) {
      t.objectStore(STORE_RECEIPTS).clear();
      for (const r of data.receipts) t.objectStore(STORE_RECEIPTS).put(r);
    }
    if (data.settings) {
      t.objectStore(STORE_SETTINGS).put({ key: SETTINGS_KEY, ...data.settings });
    }
    if (data.appState) {
      t.objectStore(STORE_APPSTATE).put({ key: APPSTATE_KEY, ...data.appState });
    }
  });
}

export async function clearAllData(): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction(
      [STORE_PRODUCTS, STORE_RECEIPTS, STORE_SETTINGS, STORE_APPSTATE],
      'readwrite'
    );
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
    t.objectStore(STORE_PRODUCTS).clear();
    t.objectStore(STORE_RECEIPTS).clear();
    t.objectStore(STORE_SETTINGS).clear();
    t.objectStore(STORE_APPSTATE).clear();
  });
}
