import { apiRequest, getAuthToken, isApiConfigured } from '@/lib/apiClient';
import type {
  AdminCategoryRecord,
  AdminProductRecord,
  AdminSizeStockEntry,
} from '@/data/adminSampleData';

export interface AdminProductPayload {
  name: string;
  category: string;
  description: string;
  sellingPrice: number;
  originalPrice?: number | null;
  primaryColour: string;
  primaryColourHex?: string;
  stock: number;
  sizeStocks: AdminSizeStockEntry[];
  status: 'active' | 'draft';
  images: [string, string];
}

export function canUseAdminProductApi(): boolean {
  return Boolean(isApiConfigured && getAuthToken());
}

export async function fetchAdminProducts(): Promise<AdminProductRecord[]> {
  return apiRequest<AdminProductRecord[]>('/admin/products', {
    method: 'GET',
    auth: true,
  });
}

export async function fetchAdminCategories(): Promise<AdminCategoryRecord[]> {
  return apiRequest<AdminCategoryRecord[]>('/admin/categories', {
    method: 'GET',
    auth: true,
  });
}

export async function createAdminCategory(
  payload: Omit<AdminCategoryRecord, 'id' | 'slug'>
): Promise<AdminCategoryRecord> {
  return apiRequest<AdminCategoryRecord>('/admin/categories', {
    method: 'POST',
    auth: true,
    body: payload,
  });
}

export async function updateAdminCategory(
  id: string,
  payload: Omit<AdminCategoryRecord, 'id' | 'slug'>
): Promise<AdminCategoryRecord> {
  return apiRequest<AdminCategoryRecord>(`/admin/categories/${encodeURIComponent(id)}`, {
    method: 'PUT',
    auth: true,
    body: payload,
  });
}

export async function deleteAdminCategory(id: string): Promise<void> {
  await apiRequest<null>(`/admin/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    auth: true,
  });
}

export async function createAdminProduct(
  payload: AdminProductPayload
): Promise<AdminProductRecord> {
  return apiRequest<AdminProductRecord>('/admin/products', {
    method: 'POST',
    auth: true,
    body: payload,
  });
}

export async function updateAdminProduct(
  id: string,
  payload: AdminProductPayload
): Promise<AdminProductRecord> {
  return apiRequest<AdminProductRecord>(`/admin/products/${id}`, {
    method: 'PUT',
    auth: true,
    body: payload,
  });
}

export async function updateAdminProductStock(
  id: string,
  payload: { stock?: number; sizeStocks?: AdminSizeStockEntry[] }
): Promise<AdminProductRecord> {
  return apiRequest<AdminProductRecord>(`/admin/products/${id}/stock`, {
    method: 'PATCH',
    auth: true,
    body: payload,
  });
}

export async function deleteAdminProduct(id: string): Promise<void> {
  await apiRequest<null>(`/admin/products/${id}`, {
    method: 'DELETE',
    auth: true,
  });
}

export interface AdminVisualSearchMatch {
  id: string;
  name: string;
  slug: string;
  category: string;
  sellingPrice: number;
  stock: number;
  status: 'active' | 'draft';
  availabilityStatus: string;
  secondImage: string;
  similarityPercent: number;
  sizeStocks: AdminSizeStockEntry[];
}

export interface AdminVisualSearchResult {
  matches: AdminVisualSearchMatch[];
  comparedCount: number;
  thresholdPercent: number;
}

export async function visualSearchInventory(
  file: File
): Promise<AdminVisualSearchResult> {
  const formData = new FormData();
  formData.append('image', file);
  return apiRequest<AdminVisualSearchResult>('/admin/inventory/visual-search', {
    method: 'POST',
    auth: true,
    body: formData,
  });
}
