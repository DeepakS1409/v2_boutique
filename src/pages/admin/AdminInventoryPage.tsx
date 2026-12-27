import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { AdminImageLightbox, type LightboxImageItem } from '@/components/admin/AdminImageLightbox';
import { Badge, OrderItemThumb } from '@/components/ui';
import { useAdmin } from '@/context/AdminContext';
import type { AdminProductRecord } from '@/data/adminSampleData';

export function AdminInventoryPage() {
  const { products, settings, updateStock } = useAdmin();
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<{
    title: string;
    subtitle: string;
    images: LightboxImageItem[];
  } | null>(null);

  const handleAdjustSizeStock = async (
    product: AdminProductRecord,
    sizeLabel: string,
    delta: number
  ) => {
    setError('');
    setSavingId(product.id);
    try {
      const nextSizeStocks = product.sizeStocks.map((entry) =>
        entry.size === sizeLabel
          ? {
              ...entry,
              stock: Math.max(0, entry.stock + delta),
              available: Math.max(0, entry.stock + delta) > 0,
            }
          : entry
      );
      await updateStock(product.id, nextSizeStocks);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update size stock.');
    } finally {
      setSavingId(null);
    }
  };

  const handleAdjustSingleStock = async (product: AdminProductRecord, delta: number) => {
    setError('');
    setSavingId(product.id);
    try {
      await updateStock(product.id, Math.max(0, product.stock + delta));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update stock.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <>
      <p className="type-body-sm text-secondary">
        Manage total and size-wise stock across all products (including out-of-stock items). Low-stock alert
        threshold is currently <strong>{settings.lowStockThreshold}</strong> units.
      </p>

      {error && (
        <div className="v2-admin-alert v2-admin-alert--error" role="alert">
          {error}
        </div>
      )}

      <div className="v2-admin-table-wrap">
        <table className="v2-admin-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Colour</th>
              <th>Total Stock</th>
              <th>Size-Wise Stock</th>
              <th>Stock Status</th>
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
                  <td>{product.primaryColour || product.colours[0] || '—'}</td>
                  <td>
                    <strong>{product.stock}</strong>
                  </td>
                  <td>
                    {product.sizeStocks && product.sizeStocks.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {product.sizeStocks.map((entry) => (
                          <div
                            key={entry.size}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '8px',
                              justifyContent: 'space-between',
                              maxWidth: '14rem',
                            }}
                          >
                            <span
                              className="type-body-sm"
                              style={{
                                minWidth: '3.5rem',
                                color: entry.stock === 0 ? 'var(--color-error)' : undefined,
                                fontWeight: 600,
                              }}
                            >
                              {entry.size}: {entry.stock}
                            </span>
                            <div style={{ display: 'inline-flex', gap: '4px' }}>
                              <button
                                type="button"
                                disabled={savingId === product.id || entry.stock <= 0}
                                aria-label={`Decrease ${product.name} size ${entry.size} stock`}
                                onClick={() => void handleAdjustSizeStock(product, entry.size, -1)}
                                className="v2-pdp-option-btn"
                                style={{ minWidth: '2rem', minHeight: '2rem', display: 'grid', placeItems: 'center' }}
                              >
                                <Minus size={12} />
                              </button>
                              <button
                                type="button"
                                disabled={savingId === product.id}
                                aria-label={`Increase ${product.name} size ${entry.size} stock`}
                                onClick={() => void handleAdjustSizeStock(product, entry.size, 1)}
                                className="v2-pdp-option-btn"
                                style={{ minWidth: '2rem', minHeight: '2rem', display: 'grid', placeItems: 'center' }}
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                        <button
                          type="button"
                          disabled={savingId === product.id || product.stock <= 0}
                          aria-label={`Decrease stock for ${product.name}`}
                          onClick={() => void handleAdjustSingleStock(product, -1)}
                          className="v2-pdp-option-btn"
                          style={{ minWidth: '2.25rem', minHeight: '2.25rem', display: 'grid', placeItems: 'center' }}
                        >
                          <Minus size={14} />
                        </button>
                        <button
                          type="button"
                          disabled={savingId === product.id}
                          aria-label={`Increase stock for ${product.name}`}
                          onClick={() => void handleAdjustSingleStock(product, 1)}
                          className="v2-pdp-option-btn"
                          style={{ minWidth: '2.25rem', minHeight: '2.25rem', display: 'grid', placeItems: 'center' }}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    )}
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
