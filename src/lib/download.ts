import type { Receipt, ShopSettings } from './db';
import { formatMoney, formatDate, formatTime } from './calc';

export function buildReceiptHTML(receipt: Receipt, settings: ShopSettings | null): string {
  const currency = settings?.currency ?? '₹';
  const shopName = settings?.shopName || '';
  const address = settings?.address || '';
  const phone = settings?.phone || '';
  const gst = settings?.gstNumber || '';
  const footer = settings?.footerMessage || 'Thank You! Visit Again :)';

  const itemsRows = receipt.items
    .map(
      (item) => `<tr>
        <td class="name">${escapeHtml(item.name)}</td>
        <td class="num">${item.quantity}</td>
        <td class="num">${formatMoney(item.price, currency)}</td>
        <td class="num">${formatMoney(item.total, currency)}</td>
      </tr>`
    )
    .join('');

  const discountRow =
    receipt.discount > 0
      ? `<div class="row"><span>Discount</span><span class="num">-${formatMoney(receipt.discount, currency)}</span></div>`
      : '';
  const taxRow =
    receipt.taxPercentage > 0
      ? `<div class="row"><span>GST (${receipt.taxPercentage}%)</span><span class="num">${formatMoney(receipt.taxAmount, currency)}</span></div>`
      : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Receipt ${receipt.receiptNumber}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Courier New', Courier, monospace; background: #f5f5f4; padding: 20px; }
  .receipt { max-width: 320px; margin: 0 auto; background: #fff; padding: 24px; color: #1c1917; font-size: 13px; line-height: 1.6; }
  .center { text-align: center; }
  .shop-name { font-weight: bold; text-transform: uppercase; font-size: 15px; letter-spacing: 0.5px; }
  .meta { font-size: 12px; }
  .divider { border-top: 1px dashed #d6d3d1; margin: 8px 0; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { text-align: left; font-size: 12px; padding-bottom: 4px; }
  th.num, td.num { text-align: right; }
  td { padding: 2px 0; }
  td.name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 140px; }
  .row { display: flex; justify-content: space-between; font-size: 12px; padding: 1px 0; }
  .total { display: flex; justify-content: space-between; font-weight: bold; font-size: 14px; padding-top: 4px; border-top: 1px dashed #d6d3d1; margin-top: 4px; }
  .footer { text-align: center; margin-top: 12px; font-size: 13px; }
  @media print { body { padding: 0; background: #fff; } }
</style>
</head>
<body>
<div class="receipt">
  <div class="center">
    ${shopName ? `<p class="shop-name">${escapeHtml(shopName)}</p>` : ''}
    ${address ? `<p class="meta">${escapeHtml(address)}</p>` : ''}
    ${phone ? `<p class="meta">Phone: ${escapeHtml(phone)}</p>` : ''}
    ${gst ? `<p class="meta">GSTIN: ${escapeHtml(gst)}</p>` : ''}
  </div>
  <div class="divider"></div>
  <div class="row"><span>Receipt No: ${receipt.receiptNumber}</span></div>
  <div class="row"><span>Date: ${formatDate(receipt.createdAt)}</span><span>Time: ${formatTime(receipt.createdAt)}</span></div>
  <div class="meta">Customer: ${escapeHtml(receipt.customerName || 'Walk-in Customer')}${receipt.customerPhone ? ` (${escapeHtml(receipt.customerPhone)})` : ''}</div>
  <div class="divider"></div>
  <table>
    <thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Total</th></tr></thead>
    <tbody>${itemsRows}</tbody>
  </table>
  <div class="divider"></div>
  <div class="row"><span>Subtotal</span><span class="num">${formatMoney(receipt.subtotal, currency)}</span></div>
  ${discountRow}
  ${taxRow}
  <div class="total"><span>TOTAL</span><span>${formatMoney(receipt.total, currency)}</span></div>
  <div class="divider"></div>
  <div class="meta">Payment: ${escapeHtml(receipt.paymentMethod)}</div>
  <div class="footer">${escapeHtml(footer)}</div>
</div>
</body>
</html>`;
}

export function downloadReceiptHTML(receipt: Receipt, settings: ShopSettings | null): void {
  const html = buildReceiptHTML(receipt, settings);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `receipt-${receipt.receiptNumber.replace('#', '')}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
