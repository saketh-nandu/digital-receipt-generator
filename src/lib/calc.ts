import type { ReceiptItem, ShopSettings } from './db';

export function formatMoney(amount: number, currency = '₹'): string {
  const rounded = Math.round((amount + Number.EPSILON) * 100) / 100;
  return currency + rounded.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export function calcItemTotal(price: number, quantity: number): number {
  return Math.max(0, Math.round((price * quantity + Number.EPSILON) * 100) / 100);
}

export function calcSubtotal(items: ReceiptItem[]): number {
  return items.reduce((sum, i) => sum + i.total, 0);
}

export function calcTaxable(subtotal: number, discount: number): number {
  return Math.max(0, subtotal - Math.max(0, discount));
}

export function calcTaxAmount(taxable: number, taxPercentage: number): number {
  return Math.max(0, Math.round((taxable * taxPercentage) / 100 * 100) / 100);
}

export function calcGrandTotal(taxable: number, taxAmount: number): number {
  return Math.max(0, Math.round((taxable + taxAmount) * 100) / 100);
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function isToday(ts: number): boolean {
  const d = new Date(ts);
  const n = new Date();
  return (
    d.getDate() === n.getDate() &&
    d.getMonth() === n.getMonth() &&
    d.getFullYear() === n.getFullYear()
  );
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function validateSettings(s: ShopSettings): string | null {
  if (!s.shopName.trim()) return 'Shop name is required before generating receipts.';
  return null;
}
