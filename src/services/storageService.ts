import { apiRequest } from '@/lib/apiClient';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

export interface UploadProductImageResult {
  imageUrl: string;
  storagePath: string;
}

export function validateProductImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return 'Please choose a JPG, PNG, WebP, or AVIF image.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'Image file size must be 5 MB or smaller.';
  }
  return null;
}

export async function uploadProductImage(
  productId: string,
  position: 1 | 2,
  file: File,
  previousStoragePath?: string
): Promise<UploadProductImageResult> {
  const validationError = validateProductImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const formData = new FormData();
  formData.append('productId', productId);
  formData.append('position', String(position));
  formData.append('file', file);
  if (previousStoragePath) {
    formData.append('previousStoragePath', previousStoragePath);
  }

  return apiRequest<UploadProductImageResult>('/admin/storage/product-image', {
    method: 'POST',
    auth: true,
    body: formData,
  });
}

export async function deleteProductImageFromStorage(storagePath: string): Promise<void> {
  if (!storagePath) return;
  await apiRequest('/admin/storage/product-image', {
    method: 'DELETE',
    auth: true,
    body: { storagePath },
  });
}
