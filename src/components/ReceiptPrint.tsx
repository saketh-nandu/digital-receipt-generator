import type { Receipt, ShopSettings } from '@/lib/db';
import { formatMoney, formatDate, formatTime } from '@/lib/calc';

export default function ReceiptPrint({
  receipt,
  settings,
}: {
  receipt: Receipt;
  settings: ShopSettings | null;
}) {
  const currency = settings?.currency ?? '₹';

  return (
    <div
      id="print-receipt"
      className="mx-auto max-w-[320px] bg-white text-stone-800 p-6 font-mono text-[13px] leading-relaxed"
      style={{ fontFamily: 'var(--font-mono), monospace' }}
    >
      {/* Header */}
      <div className="text-center">
        {settings?.shopName && (
          <p className="font-bold uppercase text-[15px] tracking-wide">{settings.shopName}</p>
        )}
        {settings?.address && (
          <p className="text-[12px] mt-0.5">{settings.address}</p>
        )}
        {settings?.phone && (
          <p className="text-[12px] mt-0.5">Phone: {settings.phone}</p>
        )}
        {settings?.gstNumber && (
          <p className="text-[12px] mt-0.5">GSTIN: {settings.gstNumber}</p>
        )}
      </div>

      {/* Divider */}
      <div className="border-t border-dashed border-stone-300 my-2" />

      {/* Receipt meta */}
      <div className="flex justify-between text-[12px]">
        <span>Receipt No: {receipt.receiptNumber}</span>
      </div>
      <div className="flex justify-between text-[12px]">
        <span>Date: {formatDate(receipt.createdAt)}</span>
        <span>Time: {formatTime(receipt.createdAt)}</span>
      </div>
      <div className="text-[12px] mt-0.5">
        Customer: {receipt.customerName || 'Walk-in Customer'}
        {receipt.customerPhone ? ` (${receipt.customerPhone})` : ''}
      </div>

      {/* Divider */}
      <div className="border-t border-dashed border-stone-300 my-2" />

      {/* Items */}
      <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-2 text-[12px] font-semibold">
        <span>Item</span>
        <span className="text-right">Qty</span>
        <span className="text-right">Price</span>
        <span className="text-right">Total</span>
      </div>
      <div className="border-t border-dashed border-stone-300 my-1" />
      {receipt.items.map((item, i) => (
        <div key={i} className="grid grid-cols-[1fr_auto_auto_auto] gap-x-2 text-[12px] py-0.5">
          <span className="truncate">{item.name}</span>
          <span className="text-right tabular-nums">{item.quantity}</span>
          <span className="text-right tabular-nums">{formatMoney(item.price, currency)}</span>
          <span className="text-right tabular-nums">{formatMoney(item.total, currency)}</span>
        </div>
      ))}

      {/* Divider */}
      <div className="border-t border-dashed border-stone-300 my-2" />

      {/* Totals */}
      <div className="flex justify-between text-[12px]">
        <span>Subtotal</span>
        <span className="tabular-nums">{formatMoney(receipt.subtotal, currency)}</span>
      </div>
      {receipt.discount > 0 && (
        <div className="flex justify-between text-[12px]">
          <span>Discount</span>
          <span className="tabular-nums">-{formatMoney(receipt.discount, currency)}</span>
        </div>
      )}
      {receipt.taxPercentage > 0 && (
        <div className="flex justify-between text-[12px]">
          <span>GST ({receipt.taxPercentage}%)</span>
          <span className="tabular-nums">{formatMoney(receipt.taxAmount, currency)}</span>
        </div>
      )}
      <div className="border-t border-dashed border-stone-300 my-1" />
      <div className="flex justify-between font-bold text-[14px]">
        <span>TOTAL</span>
        <span className="tabular-nums">{formatMoney(receipt.total, currency)}</span>
      </div>

      {/* Divider */}
      <div className="border-t border-dashed border-stone-300 my-2" />

      {/* Payment + footer */}
      <div className="text-[12px]">Payment: {receipt.paymentMethod}</div>
      <div className="text-center mt-3 text-[13px]">
        {settings?.footerMessage || 'Thank You! Visit Again :)'}
      </div>
    </div>
  );
}
