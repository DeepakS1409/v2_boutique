import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { AdminImageLightbox, type LightboxImageItem } from '@/components/admin/AdminImageLightbox';
import { Badge, OrderItemThumb } from '@/components/ui';
import { useAdmin } from '@/context/AdminContext';

export function AdminInventoryPage() {
  const { products, settings, updateStock } = useAdmin();
  const [preview, setPreview] = useState<{
    title: string;
    subtitle: string;
    images: LightboxImageItem[];
  } | null>(null);

  return (
    <>
      <p className="type-body-sm text-secondary">
        Adjust stock levels (local sample state). Low-stock alert threshold is currently{' '}
        <strong>{settings.lowStockThreshold}</strong> units.
      </p>

      <div className="v2-admin-table-wrap">
        <table className="v2-admin-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU / ID</th>
              <th>Available Stock</th>
              <th>Stock Status</th>
              <th>Quick Adjust</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => {
              const isOut = product.stock === 0;
              const isLow = product.stock > 0 && product.stock <= settings.lowStockThreshold;
              const statusLabel = isOut
                ? 'Out of Stock'
                : isLow
                  ? 'Low Stock'
                  : 'In Stock';

              return (
                <tr key={product.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                      <OrderItemThumb
                        src={product.images[0]}
                        alt={product.name}
                        size="sm"
                        onClick={() =>
                          setPreview({
                            title: product.name,
                            subtitle: `${product.category} · ${product.stock} in stock`,
                            images: product.images.map((url, idx) => ({
                              url,
                              label: `${product.name} — Photo ${idx + 1}`,
                            })),
                          })
                        }
                      />
                      <div>
                        <strong>{product.name}</strong>
                        <div className="type-caption text-muted">{product.category}</div>
                      </div>
                    </div>
                  </td>
                  <td className="type-caption text-muted">{product.id.toUpperCase()}</td>
                  <td>
                    <strong>{product.stock}</strong>
                  </td>
                  <td>
                    <Badge variant={isOut ? 'dark' : isLow ? 'accent' : 'outline'}>
                      <span
                        style={{
                          color: isOut
                            ? 'var(--color-error)'
                            : isLow
                              ? 'var(--color-warning)'
                              : 'var(--color-success)',
                        }}
                      >
                        {statusLabel}
                      </span>
                    </Badge>
                  </td>
                  <td>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <button
                        type="button"
                        aria-label={`Decrease stock for ${product.name}`}
                        onClick={() => updateStock(product.id, product.stock - 1)}
                        className="v2-pdp-option-btn"
                        style={{ minWidth: '2.5rem', minHeight: '2.5rem', display: 'grid', placeItems: 'center' }}
                      >
                        <Minus size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Increase stock for ${product.name}`}
                        onClick={() => updateStock(product.id, product.stock + 1)}
                        className="v2-pdp-option-btn"
                        style={{ minWidth: '2.5rem', minHeight: '2.5rem', display: 'grid', placeItems: 'center' }}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <AdminImageLightbox
        open={Boolean(preview)}
        title={preview?.title ?? ''}
        subtitle={preview?.subtitle}
        images={preview?.images ?? []}
        onClose={() => setPreview(null)}
      />
    </>
  );
}
