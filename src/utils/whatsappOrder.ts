import type { CustomerOrder } from '@/services/orderService';

function normalizeWhatsAppDigits(raw?: string): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `91${digits}`;
  }
  return digits;
}

export function getBoutiqueWhatsAppNumber(): string | null {
  const configured = import.meta.env.VITE_BOUTIQUE_WHATSAPP_NUMBER as
    | string
    | undefined;
  return normalizeWhatsAppDigits(configured);
}

function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function buildWhatsAppOrderMessage(order: CustomerOrder): string {
  const addr = order.deliveryAddress;
  const addressParts = [
    addr.houseFlat,
    addr.street,
    addr.area,
    addr.city,
    addr.state,
    addr.pinCode ? `- ${addr.pinCode}` : '',
    addr.landmark ? `(Landmark: ${addr.landmark})` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const itemLines = order.items.map(
    (item, idx) =>
      `${idx + 1}. ${item.productNameSnapshot} (${item.selectedSize}, ${item.selectedColour}) x ${item.quantity} @ ${formatMoney(item.unitPrice)} = ${formatMoney(item.lineTotal)}`
  );

  const lines = [
    'V2 BOUTIQUE - New Order',
    `Order ID: ${order.orderNumber}`,
    `Customer: ${addr.fullName}`,
    `Mobile: ${addr.mobileNumber}`,
    `Delivery Address: ${addressParts}`,
    '',
    'Ordered Items:',
    ...itemLines,
    '',
    `Subtotal: ${formatMoney(order.subtotal)}`,
    `Delivery Charge: ${order.deliveryCharge === 0 ? 'Free' : formatMoney(order.deliveryCharge)}`,
    `Final Total: ${formatMoney(order.totalAmount)}`,
    'Payment Status: Pending',
  ];

  return lines.join('\n');
}

export function buildWhatsAppOrderUrl(order: CustomerOrder): string | null {
  const phone = getBoutiqueWhatsAppNumber();
  if (!phone) return null;
  const message = buildWhatsAppOrderMessage(order);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
