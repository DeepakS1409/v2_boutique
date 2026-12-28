import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Camera, ImagePlus, Search, Sparkles, X } from 'lucide-react';
import { AdminImageLightbox, type LightboxImageItem } from '@/components/admin/AdminImageLightbox';
import { Badge, Button, OrderItemThumb } from '@/components/ui';
import { useAdmin } from '@/context/AdminContext';
import type { AdminProductRecord } from '@/data/adminSampleData';
import {
  visualSearchInventory,
  type AdminVisualSearchMatch,
} from '@/services/adminProductService';

export function AdminInventoryPage() {
  const { products, settings, updateStock } = useAdmin();
  const [savingId, setSavingId] = useState<string | null>(null);
  const [draftStocks, setDraftStocks] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [textQuery, setTextQuery] = useState('');
  const [focusedProductId, setFocusedProductId] = useState<string | null>(null);
  const [queryFile, setQueryFile] = useState<File | null>(null);
  const [queryPreviewUrl, setQueryPreviewUrl] = useState<string | null>(null);
  const [visualSearching, setVisualSearching] = useState(false);
  const [visualResults, setVisualResults] = useState<AdminVisualSearchMatch[] | null>(null);
  const [comparedCount, setComparedCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState<{
    title: string;
    subtitle: string;
    images: LightboxImageItem[];
  } | null>(null);

  useEffect(() => {
    return () => {
      if (queryPreviewUrl) {
        URL.revokeObjectURL(queryPreviewUrl);
      }
    };
  }, [queryPreviewUrl]);

  const filteredProducts = useMemo(() => {
    const q = textQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (focusedProductId && p.id === focusedProductId) return true;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
      );
    });
  }, [products, textQuery, focusedProductId]);

  const handleSelectQueryFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const lowerName = file.name.toLowerCase();
    const hasAllowedExt =
      lowerName.endsWith('.jpg') ||
      lowerName.endsWith('.jpeg') ||
      lowerName.endsWith('.png') ||
      lowerName.endsWith('.webp');
    if (!allowedTypes.includes(file.type.toLowerCase()) && !hasAllowedExt) {
      setError('Unsupported image format. Please choose a JPG, JPEG, PNG, or WEBP image.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Image is too large (max 15 MB). Please choose a smaller image.');
      return;
    }
    if (queryPreviewUrl) {
      URL.revokeObjectURL(queryPreviewUrl);
    }
    setQueryFile(file);
    setQueryPreviewUrl(URL.createObjectURL(file));
    setVisualResults(null);
    setError('');
  };

  const handleClearVisualSearch = () => {
    if (queryPreviewUrl) {
      URL.revokeObjectURL(queryPreviewUrl);
    }
    setQueryFile(null);
    setQueryPreviewUrl(null);
    setVisualResults(null);
    setFocusedProductId(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleRunVisualSearch = async () => {
    if (!queryFile || visualSearching) return;
    setVisualSearching(true);
    setError('');
    try {
      const res = await visualSearchInventory(queryFile);
      setVisualResults(res.matches);
      setComparedCount(res.comparedCount);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to perform visual product search.'
      );
    } finally {
      setVisualSearching(false);
    }
  };

  const getDraftKey = (productId: string, sizeLabel?: string) =>
    sizeLabel ? `${productId}::${sizeLabel}` : `${productId}::__single`;

  const handleDraftChange = (key: string, value: string) => {
    const cleaned = value.replace(/[^\d]/g, '');
    setDraftStocks((prev) => ({ ...prev, [key]: cleaned }));
  };

  const handleSaveSizeStock = async (
    product: AdminProductRecord,
    sizeLabel: string
  ) => {
    const key = getDraftKey(product.id, sizeLabel);
    const raw = draftStocks[key];
    const parsed = raw !== undefined && raw !== '' ? Math.max(0, Math.floor(Number(raw))) : null;
    if (parsed === null || Number.isNaN(parsed)) return;

    setError('');
    setSavingId(product.id);
    try {
      const nextSizeStocks = product.sizeStocks.map((entry) =>
        entry.size === sizeLabel
          ? {
              ...entry,
              stock: parsed,
              available: parsed > 0,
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

  const handleSaveSingleStock = async (product: AdminProductRecord) => {
    const key = getDraftKey(product.id);
    const raw = draftStocks[key];
    const parsed = raw !== undefined && raw !== '' ? Math.max(0, Math.floor(Number(raw))) : null;
    if (parsed === null || Number.isNaN(parsed)) return;

    setError('');
    setSavingId(product.id);
    try {
      await updateStock(product.id, parsed);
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

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 'var(--space-4)',
          backgroundColor: 'var(--color-bg-secondary)',
          border: '1px solid var(--color-border-subtle)',
          borderRadius: 'var(--radius-sm, 6px)',
          marginBottom: 'var(--space-4)',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 16rem', maxWidth: '22rem' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--color-text-muted)',
            }}
          />
          <input
            type="search"
            value={textQuery}
            onChange={(e) => {
              setTextQuery(e.target.value);
              setFocusedProductId(null);
            }}
            placeholder="Search inventory by name, category or ID..."
            aria-label="Search inventory"
            className="v2-field__input"
            style={{ paddingLeft: '2.25rem' }}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleSelectQueryFile}
            style={{ display: 'none' }}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleSelectQueryFile}
            style={{ display: 'none' }}
          />

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlus size={14} />
            <span>{queryFile ? 'Replace Photo' : 'Search by Image'}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => cameraInputRef.current?.click()}
          >
            <Camera size={14} />
            <span>Camera</span>
          </Button>

          {queryPreviewUrl ? (
            <>
              <img
                src={queryPreviewUrl}
                alt="Query preview"
                style={{
                  width: '2.5rem',
                  height: '2.5rem',
                  objectFit: 'cover',
                  borderRadius: '4px',
                  border: '1px solid var(--color-border-subtle)',
                }}
              />
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={visualSearching}
                onClick={() => void handleRunVisualSearch()}
              >
                <Sparkles size={14} />
                <span>{visualSearching ? 'Matching...' : 'Find Matches'}</span>
              </Button>
              <button
                type="button"
                onClick={handleClearVisualSearch}
                aria-label="Remove search image"
                className="v2-pdp-option-btn"
                style={{ minWidth: '2rem', minHeight: '2rem', display: 'grid', placeItems: 'center' }}
              >
                <X size={14} />
              </button>
            </>
          ) : null}
        </div>
      </div>

      {visualResults !== null ? (
        <div
          style={{
            padding: 'var(--space-4)',
            backgroundColor: 'var(--color-bg-secondary)',
            border: '1px solid var(--color-border-subtle)',
            borderRadius: 'var(--radius-sm, 6px)',
            marginBottom: 'var(--space-4)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
            <strong>
              Visual Search Results ({visualResults.length} match{visualResults.length === 1 ? '' : 'es'} across {comparedCount} second product images)
            </strong>
            <button
              type="button"
              onClick={() => setVisualResults(null)}
              className="type-caption text-secondary"
              style={{ background: 'none', border: 'none', cursor: 'pointer' }}
            >
              Close Results
            </button>
          </div>

          {visualResults.length === 0 ? (
            <p className="type-body-sm text-secondary">
              No visually similar products found. Try a clearer photo of the garment.
            </p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 'var(--space-3)' }}>
              {visualResults.map((match) => (
                <div
                  key={match.id}
                  onClick={() => setFocusedProductId(match.id)}
                  style={{
                    display: 'flex',
                    gap: 'var(--space-3)',
                    padding: 'var(--space-3)',
                    backgroundColor: 'var(--color-bg-primary)',
                    border: '1px solid var(--color-border-subtle)',
                    borderRadius: '6px',
                    cursor: 'pointer',
                  }}
                >
                  <OrderItemThumb src={match.secondImage} alt={match.name} size="md" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px', alignItems: 'center' }}>
                      <strong style={{ fontSize: '13px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {match.name}
                      </strong>
                      <Badge variant="accent">~{match.similarityPercent}%</Badge>
                    </div>
                    <div className="type-caption text-muted">
                      ID: {match.id} · {match.category} · ${match.sellingPrice}
                    </div>
                    <div className="type-caption" style={{ marginTop: '4px' }}>
                      {match.availabilityStatus} ({match.stock} total)
                    </div>
                    {match.sizeStocks.length > 0 ? (
                      <div className="type-caption text-secondary" style={{ marginTop: '2px' }}>
                        {match.sizeStocks.map((s) => `${s.size}:${s.stock}`).join(' · ')}
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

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
            {filteredProducts.map((product) => {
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
                        {product.sizeStocks.map((entry) => {
                          const key = getDraftKey(product.id, entry.size);
                          const inputVal =
                            draftStocks[key] !== undefined
                              ? draftStocks[key]
                              : String(entry.stock);
                          return (
                            <div
                              key={entry.size}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '8px',
                                justifyContent: 'space-between',
                                maxWidth: '17rem',
                              }}
                            >
                              <span
                                className="type-body-sm"
                                style={{
                                  minWidth: '4rem',
                                  color: entry.stock === 0 ? 'var(--color-error)' : undefined,
                                  fontWeight: 600,
                                }}
                              >
                                {entry.size}: {entry.stock}
                              </span>
                              <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                                <input
                                  type="number"
                                  min={0}
                                  value={inputVal}
                                  onChange={(e) => handleDraftChange(key, e.target.value)}
                                  aria-label={`New stock for ${product.name} size ${entry.size}`}
                                  className="v2-field__input"
                                  style={{ width: '4.5rem', height: '2rem', padding: '0 8px', textAlign: 'center' }}
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={savingId === product.id}
                                  onClick={() => void handleSaveSizeStock(product, entry.size)}
                                >
                                  Save
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      (() => {
                        const key = getDraftKey(product.id);
                        const inputVal =
                          draftStocks[key] !== undefined
                            ? draftStocks[key]
                            : String(product.stock);
                        return (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                            <input
                              type="number"
                              min={0}
                              value={inputVal}
                              onChange={(e) => handleDraftChange(key, e.target.value)}
                              aria-label={`New stock for ${product.name}`}
                              className="v2-field__input"
                              style={{ width: '5rem', height: '2rem', padding: '0 8px', textAlign: 'center' }}
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={savingId === product.id}
                              onClick={() => void handleSaveSingleStock(product)}
                            >
                              Save
                            </Button>
                          </div>
                        );
                      })()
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
