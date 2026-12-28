import { API_BASE_URL, apiRequest, getAuthToken } from '@/lib/apiClient';

export interface ShippingLabelSummaryRow {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerMobile: string;
  deliveryCity: string;
  orderStatus: string;
  paymentStatus: string;
  totalAmount: number;
  itemCount: number;
  createdAt: string | null;
  estimatedDeliveryDate: string | null;
  hasLabel: boolean;
  labelCode: string | null;
  invoiceNumber: string | null;
  generatedCount: number;
  lastGeneratedAt: string | null;
}

export interface ShippingLabelPayload {
  brandName: string;
  seller: {
    name: string;
    businessAddress: string;
    contactNumber: string;
  };
  order: {
    id: string;
    orderNumber: string;
    orderDate: string | null;
    orderDateFormatted: string;
    estimatedDeliveryDate: string | null;
    estimatedDeliveryFormatted: string;
    orderStatus: string;
    paymentMethod: string;
    paymentStatus: string;
  };
  label: {
    hasLabel: boolean;
    labelCode: string;
    invoiceNumber: string;
    generatedCount: number;
    lastGeneratedAt: string | null;
    barcodeDataUri: string;
    qrDataUri: string;
  };
  customer: {
    name: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pinCode: string;
    landmark: string;
  };
  items: Array<{
    productId: string;
    sku: string;
    name: string;
    category: string;
    size: string;
    colour: string;
    quantity: number;
    sellingPrice: number;
    lineTotal: number;
  }>;
  invoice: {
    totalQuantity: number;
    grossAmount: number;
    discount: number;
    deliveryCharge: number;
    otherCharges: number;
    finalTotal: number;
  };
}

export interface ShippingLabelDetailResponse {
  label: ShippingLabelPayload;
  html: string;
}

export async function fetchShippingLabels(
  q?: string
): Promise<ShippingLabelSummaryRow[]> {
  const query = q?.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
  return apiRequest<ShippingLabelSummaryRow[]>(`/admin/shipping-labels${query}`, {
    method: 'GET',
    auth: true,
  });
}

export async function generateShippingLabel(
  orderId: string
): Promise<ShippingLabelDetailResponse> {
  return apiRequest<ShippingLabelDetailResponse>(
    `/admin/shipping-labels/${encodeURIComponent(orderId)}/generate`,
    {
      method: 'POST',
      auth: true,
    }
  );
}

export async function fetchShippingLabelDetail(
  orderId: string
): Promise<ShippingLabelDetailResponse> {
  return apiRequest<ShippingLabelDetailResponse>(
    `/admin/shipping-labels/${encodeURIComponent(orderId)}`,
    {
      method: 'GET',
      auth: true,
    }
  );
}

function extractScanCode(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      const qp =
        parsed.searchParams.get('scan') || parsed.searchParams.get('code');
      if (qp?.trim()) return qp.trim();
      const parts = parsed.pathname.split('/').filter(Boolean);
      const last = parts[parts.length - 1];
      if (last) return decodeURIComponent(last).trim();
    } catch {
      // Fallback to raw trimmed string
    }
  }
  return trimmed;
}

export async function scanShippingLabelCode(
  code: string
): Promise<ShippingLabelDetailResponse> {
  const cleanCode = extractScanCode(code);
  return apiRequest<ShippingLabelDetailResponse>(
    `/admin/shipping-labels/scan/${encodeURIComponent(cleanCode)}`,
    {
      method: 'GET',
      auth: true,
    }
  );
}

export async function downloadShippingLabelPdf(
  orderId: string,
  orderNumber: string
): Promise<void> {
  const token = getAuthToken();
  const response = await fetch(
    `${API_BASE_URL}/admin/shipping-labels/${encodeURIComponent(orderId)}/pdf`,
    {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  );

  if (!response.ok) {
    let message = `Unable to download PDF (${response.status}).`;
    try {
      const json = (await response.json()) as { message?: string };
      if (json?.message) message = json.message;
    } catch {
      // keep default status message
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `V2-Label-${orderNumber}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
