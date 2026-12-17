import { supabase } from '@/lib/supabase';

const BUCKET_NAME = 'product-images';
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
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }

  const validationError = validateProductImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const storagePath = `products/${productId}/photo-${position}-${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(storagePath, file, {
      cacheControl: '31536000',
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) {
    throw new Error('Could not upload the image. Please check your admin sign-in.');
  }

  const { data: publicData } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(storagePath);

  if (previousStoragePath && previousStoragePath !== storagePath) {
    await supabase.storage.from(BUCKET_NAME).remove([previousStoragePath]);
  }

  return {
    imageUrl: publicData.publicUrl,
    storagePath,
  };
}

export async function deleteProductImageFromStorage(storagePath: string): Promise<void> {
  if (!supabase || !storagePath) return;
  await supabase.storage.from(BUCKET_NAME).remove([storagePath]);
}
