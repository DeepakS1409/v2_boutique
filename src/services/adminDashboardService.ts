import { apiRequest, getAuthToken, isApiConfigured } from '@/lib/apiClient';

export interface AdminDashboardMetrics {
  totalSales: number;
  totalOrders: number;
  totalProducts: number;
  totalCustomers: number;
}

export interface AdminSalesDay {
  date: string;
  label: string;
  sales: number;
  orders: number;
}

export interface AdminRecentOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  image?: string;
  itemsCount?: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string | null;
}

export interface AdminBestSellingProduct {
  productId: string;
  name: string;
  image: string;
  unitsSold: number;
  revenue: number;
}

export interface AdminLowStockAlert {
  id: string;
  name: string;
  category: string;
  image?: string;
  stockQuantity: number;
  status: string;
}

export interface AdminPaymentRecord {
  id: string;
  orderId: string;
  provider: string;
  providerPaymentId: string | null;
  amount: number;
  status: string;
  createdAt: string | null;
}

export interface AdminDashboardSummary {
  metrics: AdminDashboardMetrics;
  orderStatusSummary: Record<string, number>;
  salesOverview: AdminSalesDay[];
  recentOrders: AdminRecentOrder[];
  bestSellingProducts: AdminBestSellingProduct[];
  lowStockAlerts: AdminLowStockAlert[];
  payments: AdminPaymentRecord[];
}

export async function fetchAdminDashboardSummary(): Promise<AdminDashboardSummary> {
  if (!isApiConfigured || !getAuthToken()) {
    throw new Error('Admin API session is not connected.');
  }

  return apiRequest<AdminDashboardSummary>('/admin/dashboard', {
    method: 'GET',
    auth: true,
  });
}
