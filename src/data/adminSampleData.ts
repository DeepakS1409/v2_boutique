export interface AdminCategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  status: 'active' | 'archived';
}

export interface AdminSizeStockEntry {
  size: string;
  stock: number;
  available?: boolean;
}

export interface AdminProductRecord {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  sellingPrice: number;
  originalPrice?: number | null;
  stock: number;
  primaryColour: string;
  primaryColourHex?: string;
  sizes: string[];
  sizeStocks: AdminSizeStockEntry[];
  preservedSizes?: Array<{ size: string; stock: number }>;
  colours: string[];
  status: 'active' | 'draft';
  images: [string, string];
}

export interface AdminOrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  orderDate: string;
  totalAmount: number;
  paymentStatus: 'Paid' | 'Pay on Delivery' | 'Pending';
  orderStatus: 'Pending' | 'Confirmed' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  itemsSummary: string;
  deliveryCity: string;
}

export interface AdminCustomerRecord {
  id: string;
  name: string;
  mobilePlaceholder: string;
  orderCount: number;
  registeredDate: string;
}

export interface AdminSettingsState {
  boutiqueName: string;
  storeDescription: string;
  contactEmail: string;
  contactPhone: string;
  showFeaturedCollections: boolean;
  showDiscounts: boolean;
  lowStockThreshold: number;
}

export const SAMPLE_ADMIN_CATEGORIES: AdminCategoryRecord[] = [
  { id: 'cat-1', name: 'Outerwear', slug: 'outerwear', description: 'Coats and trenches', status: 'active' },
  { id: 'cat-2', name: 'Dresses', slug: 'dresses', description: 'Silk and cashmere dresses', status: 'active' },
  { id: 'cat-3', name: 'Tailoring', slug: 'tailoring', description: 'Blazers and structured pieces', status: 'active' },
  { id: 'cat-4', name: 'Bottom Wear', slug: 'bottom-wear', description: 'Pleated and wide-leg trousers', status: 'active' },
  { id: 'cat-5', name: 'Tops', slug: 'tops', description: 'Draped silk blouses', status: 'active' },
  { id: 'cat-6', name: 'Accessories', slug: 'accessories', description: 'Cashmere shawls and wraps', status: 'active' },
  { id: 'cat-7', name: 'Ethnic Wear', slug: 'ethnic-wear', description: 'Handwoven silk ensembles', status: 'active' },
];

export const SAMPLE_ADMIN_ORDERS: AdminOrderRecord[] = [
  {
    id: 'ord-1',
    orderNumber: 'V2-20261216-A104',
    customerName: 'Aarav Mehta (Sample)',
    orderDate: '2026-12-16',
    totalAmount: 2450,
    paymentStatus: 'Paid',
    orderStatus: 'Confirmed',
    itemsSummary: '1 × Solstice Double-Faced Coat (M, Sand)',
    deliveryCity: 'Mumbai, Maharashtra',
  },
  {
    id: 'ord-2',
    orderNumber: 'V2-20261215-B209',
    customerName: 'Ananya Sharma (Sample)',
    orderDate: '2026-12-15',
    totalAmount: 1420,
    paymentStatus: 'Paid',
    orderStatus: 'Processing',
    itemsSummary: '1 × Serene Silk Column Dress (S, Ivory)',
    deliveryCity: 'New Delhi, Delhi',
  },
  {
    id: 'ord-3',
    orderNumber: 'V2-20261214-C312',
    customerName: 'Rohan Kapoor (Sample)',
    orderDate: '2026-12-14',
    totalAmount: 1515,
    paymentStatus: 'Pay on Delivery',
    orderStatus: 'Shipped',
    itemsSummary: '1 × Architectural Wool Blazer (L, Espresso)',
    deliveryCity: 'Bengaluru, Karnataka',
  },
  {
    id: 'ord-4',
    orderNumber: 'V2-20261212-D418',
    customerName: 'Meera Nair (Sample)',
    orderDate: '2026-12-12',
    totalAmount: 890,
    paymentStatus: 'Paid',
    orderStatus: 'Delivered',
    itemsSummary: '1 × Palazzo Pleated Trouser (M, Warm Taupe)',
    deliveryCity: 'Kochi, Kerala',
  },
];

export const SAMPLE_ADMIN_CUSTOMERS: AdminCustomerRecord[] = [
  { id: 'cust-1', name: 'Aarav Mehta (Sample)', mobilePlaceholder: '+91 98XXXXXX10', orderCount: 2, registeredDate: '2026-10-05' },
  { id: 'cust-2', name: 'Ananya Sharma (Sample)', mobilePlaceholder: '+91 97XXXXXX24', orderCount: 1, registeredDate: '2026-11-12' },
  { id: 'cust-3', name: 'Rohan Kapoor (Sample)', mobilePlaceholder: '+91 99XXXXXX81', orderCount: 3, registeredDate: '2026-09-18' },
  { id: 'cust-4', name: 'Meera Nair (Sample)', mobilePlaceholder: '+91 96XXXXXX45', orderCount: 1, registeredDate: '2026-12-01' },
];

export const DEFAULT_ADMIN_SETTINGS: AdminSettingsState = {
  boutiqueName: 'V2 BOUTIQUE',
  storeDescription:
    'Timeless luxury clothing made with soft natural fabrics and careful tailoring.',
  contactEmail: '',
  contactPhone: '',
  showFeaturedCollections: true,
  showDiscounts: true,
  lowStockThreshold: 5,
};
