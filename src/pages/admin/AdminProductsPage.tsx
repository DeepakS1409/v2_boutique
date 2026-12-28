import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ChevronDown, Eye, Pencil, Plus, RefreshCw, Search, Trash2, Upload, X } from 'lucide-react';
import { AdminImageLightbox, type LightboxImageItem } from '@/components/admin/AdminImageLightbox';
import { Badge, Button, Input, OrderItemThumb } from '@/components/ui';
import { useAdmin } from '@/context/AdminContext';
import type { AdminProductRecord, AdminSizeStockEntry } from '@/data/adminSampleData';

const PREDEFINED_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', 'Free Size'];

const PREDEFINED_COLOURS: Array<{ name: string; hex: string }> = [
  { name: 'Sand', hex: '#D8CBB8' },
  { name: 'Ivory', hex: '#F4EFE6' },
  { name: 'Espresso', hex: '#2B2420' },
  { name: 'Warm Taupe', hex: '#A59586' },
  { name: 'Stone', hex: '#C6BFB5' },
  { name: 'Obsidian', hex: '#181615' },
  { name: 'Champagne', hex: '#D6B88D' },
  { name: 'Midnight Navy', hex: '#1E2A3A' },
];

interface ProductFormState {
  name: string;
  category: string;
  description: string;
  sellingPrice: string;
  originalPrice: string;
  stock: string;
  primaryColour: string;
  primaryColourHex: string;
  sizeStocks: AdminSizeStockEntry[];
  status: 'active' | 'draft';
  photo1: string;
  photo2: string;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  category: 'Outerwear',
  description: '',
  sellingPrice: '',
  originalPrice: '',
  stock: '0',
  primaryColour: 'Sand',
  primaryColourHex: '#D8CBB8',
  sizeStocks: [],
  status: 'active',
  photo1: '',
  photo2: '',
};

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

export function AdminProductsPage() {
  const { products, productsLoading, categories, refreshProducts, addProduct, updateProduct, deleteProduct } = useAdmin();

  useEffect(() => {
    void refreshProducts();
  }, [refreshProducts]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'draft'>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingProduct, setViewingProduct] = useState<AdminProductRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [sizeDropdownOpen, setSizeDropdownOpen] = useState(false);
  const [customSizeInput, setCustomSizeInput] = useState('');
  const [removedSizeNotice, setRemovedSizeNotice] = useState<AdminSizeStockEntry | null>(null);
  const [preservedSizeMap, setPreservedSizeMap] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [lightbox, setLightbox] = useState<{
    title: string;
    subtitle?: string;
    images: LightboxImageItem[];
  } | null>(null);

  const filtered = products.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (q && !p.name.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);

  const hasSizes = form.sizeStocks.length > 0;
  const computedTotalStock = hasSizes
    ? form.sizeStocks.reduce((sum, entry) => sum + Math.max(0, entry.stock), 0)
    : Math.max(0, Number(form.stock) || 0);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      category: categories[0]?.name ?? 'Outerwear',
    });
    setSizeDropdownOpen(false);
    setCustomSizeInput('');
    setRemovedSizeNotice(null);
    setPreservedSizeMap({});
    setError('');
    setSuccess('');
    setShowForm(true);
  };

  const openEdit = (p: AdminProductRecord) => {
    setEditingId(p.id);
    const initialSizeStocks: AdminSizeStockEntry[] =
      p.sizeStocks && p.sizeStocks.length > 0
        ? p.sizeStocks.map((s) => ({
            size: s.size,
            stock: Math.max(0, Number(s.stock) || 0),
            available: Number(s.stock) > 0,
          }))
        : p.sizes.map((s) => ({
            size: s,
            stock: 0,
            available: false,
          }));

    const nextPreserved: Record<string, number> = {};
    for (const entry of initialSizeStocks) {
      if (entry.stock > 0) {
        nextPreserved[entry.size.toLowerCase()] = entry.stock;
      }
    }
    if (Array.isArray(p.preservedSizes)) {
      for (const entry of p.preservedSizes) {
        if (entry && entry.size && entry.stock > 0) {
          nextPreserved[entry.size.toLowerCase()] = entry.stock;
        }
      }
    }

    setForm({
      name: p.name,
      category: p.category,
      description: p.description,
      sellingPrice: String(p.sellingPrice),
      originalPrice: p.originalPrice ? String(p.originalPrice) : '',
      stock: String(p.stock),
      primaryColour: p.primaryColour || p.colours[0] || 'Sand',
      primaryColourHex: p.primaryColourHex || '#D8CBB8',
      sizeStocks: initialSizeStocks,
      status: p.status,
      photo1: p.images[0],
      photo2: p.images[1],
    });
    setSizeDropdownOpen(false);
    setCustomSizeInput('');
    setRemovedSizeNotice(null);
    setPreservedSizeMap(nextPreserved);
    setError('');
    setSuccess('');
    setShowForm(true);
  };

  const handleFileChange = async (slot: 'photo1' | 'photo2', e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageAsDataUrl(file);
      setForm((prev) => ({ ...prev, [slot]: dataUrl }));
    } catch {
      setError('Unable to read the selected image file.');
    }
  };

  const toggleSize = (sizeLabel: string) => {
    const trimmed = sizeLabel.trim();
    if (!trimmed) return;

    const existing = form.sizeStocks.find(
      (s) => s.size.toLowerCase() === trimmed.toLowerCase()
    );

    if (existing) {
      if (existing.stock > 0) {
        setRemovedSizeNotice(existing);
        setPreservedSizeMap((prev) => ({
          ...prev,
          [trimmed.toLowerCase()]: existing.stock,
        }));
      }
      setForm((prev) => ({
        ...prev,
        sizeStocks: prev.sizeStocks.filter(
          (s) => s.size.toLowerCase() !== trimmed.toLowerCase()
        ),
      }));
    } else {
      const restoredStock = preservedSizeMap[trimmed.toLowerCase()];
      const nextStock = restoredStock !== undefined ? restoredStock : 1;
      setRemovedSizeNotice((prev) =>
        prev && prev.size.toLowerCase() === trimmed.toLowerCase() ? null : prev
      );
      setForm((prev) => ({
        ...prev,
        sizeStocks: [
          ...prev.sizeStocks,
          { size: trimmed, stock: nextStock, available: nextStock > 0 },
        ],
      }));
    }
  };

  const handleAddCustomSize = () => {
    const trimmed = customSizeInput.trim();
    if (!trimmed) return;
    const duplicate = form.sizeStocks.some(
      (s) => s.size.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setError(`Size "${trimmed}" is already selected.`);
      return;
    }
    const restoredStock = preservedSizeMap[trimmed.toLowerCase()];
    const nextStock = restoredStock !== undefined ? restoredStock : 1;
    setError('');
    setForm((prev) => ({
      ...prev,
      sizeStocks: [
        ...prev.sizeStocks,
        { size: trimmed, stock: nextStock, available: nextStock > 0 },
      ],
    }));
    setCustomSizeInput('');
  };

  const handleSizeStockChange = (sizeLabel: string, rawValue: string) => {
    const parsed = rawValue === '' ? 0 : Math.max(0, Math.floor(Number(rawValue) || 0));
    setForm((prev) => ({
      ...prev,
      sizeStocks: prev.sizeStocks.map((entry) =>
        entry.size === sizeLabel
          ? { ...entry, stock: parsed, available: parsed > 0 }
          : entry
      ),
    }));
  };

  const handleRestoreRemovedSize = () => {
    if (!removedSizeNotice) return;
    setForm((prev) => {
      const exists = prev.sizeStocks.some(
        (s) => s.size.toLowerCase() === removedSizeNotice.size.toLowerCase()
      );
      if (exists) return prev;
      return {
        ...prev,
        sizeStocks: [...prev.sizeStocks, removedSizeNotice],
      };
    });
    setRemovedSizeNotice(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.name.trim()) return setError('Please enter a product name.');
    const sellingPrice = Number(form.sellingPrice);
    if (!sellingPrice || sellingPrice <= 0) return setError('Please enter a valid selling price.');
    const originalPrice = form.originalPrice ? Number(form.originalPrice) : null;
    if (!form.primaryColour.trim()) return setError('Please enter or select a primary colour.');

    if (!hasSizes) {
      const singleStock = Number(form.stock);
      if (Number.isNaN(singleStock) || singleStock < 0) {
        return setError('Stock quantity cannot be negative.');
      }
    } else if (form.sizeStocks.some((s) => s.stock < 0 || Number.isNaN(s.stock))) {
      return setError('Size stock quantities cannot be negative.');
    }

    if (!form.photo1 || !form.photo2) {
      return setError('Each product must have exactly two photos (Photo 1 and Photo 2).');
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category,
        description: form.description.trim() || 'Luxury handcrafted garment.',
        sellingPrice,
        originalPrice,
        primaryColour: form.primaryColour.trim(),
        primaryColourHex: form.primaryColourHex || '#D8CBB8',
        stock: computedTotalStock,
        sizeStocks: form.sizeStocks.map((s) => ({
          size: s.size,
          stock: Math.max(0, s.stock),
          available: s.stock > 0,
        })),
        status: form.status,
        images: [form.photo1, form.photo2] as [string, string],
      };

      if (editingId) {
        await updateProduct(editingId, payload);
        setSuccess('Product and size-wise inventory updated successfully.');
      } else {
        await addProduct(payload);
        setSuccess('New product and size-wise inventory saved.');
      }

      setShowForm(false);
      setEditingId(null);
      setRemovedSizeNotice(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}
            />
            <input
              type="search"
              placeholder="Search products..."
              aria-label="Search products"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="v2-field__input"
              style={{ paddingLeft: '2.25rem', width: '16rem' }}
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'draft')}
            className="v2-field__input"
            style={{ width: 'auto' }}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
          <Button
            variant="outline"
            size="md"
            leftIcon={<RefreshCw size={14} />}
            disabled={productsLoading}
            onClick={() => void refreshProducts()}
          >
            {productsLoading ? 'Syncing...' : 'Refresh'}
          </Button>
          <Button variant="primary" size="md" leftIcon={<Plus size={15} />} onClick={openAdd}>
            Add Product
          </Button>
        </div>
      </div>

      {success && (
        <div className="v2-admin-alert v2-admin-alert--success" role="status">
          {success}
        </div>
      )}

      {/* Product Add/Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="v2-admin-card" noValidate>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="type-h3">{editingId ? 'Edit Product' : 'Add New Product'}</h2>
            <Button type="button" variant="ghost" size="sm" onClick={() => setShowForm(false)}>
              Close
            </Button>
          </div>

          {error && (
            <div className="v2-admin-alert v2-admin-alert--error" role="alert">
              {error}
            </div>
          )}

          <div className="v2-admin-form-grid">
            <Input
              label="Product Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Solstice Cashmere Coat"
            />

            <div className="v2-field">
              <label htmlFor="prod-cat" className="v2-field__label">
                Category
              </label>
              <select
                id="prod-cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="v2-field__input"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Selling Price ($)"
              type="number"
              value={form.sellingPrice}
              onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
              placeholder="1450"
            />

            <Input
              label="Original Price ($) — Optional"
              type="number"
              value={form.originalPrice}
              onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
              placeholder="1680"
            />

            <div className="v2-field">
              <label htmlFor="prod-status" className="v2-field__label">
                Product Status
              </label>
              <select
                id="prod-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as 'active' | 'draft' })}
                className="v2-field__input"
              >
                <option value="active">Active (Visible in store)</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>

            {/* Total Stock Summary / Single Stock Input */}
            {hasSizes ? (
              <div className="v2-field">
                <span className="v2-field__label">Total Stock (Auto-calculated)</span>
                <div
                  className="v2-field__input"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: 'var(--color-bg-secondary)',
                  }}
                >
                  <strong>{computedTotalStock} units</strong>
                  <span className="type-caption text-muted">
                    Sum of {form.sizeStocks.length} size{form.sizeStocks.length > 1 ? 's' : ''}
                  </span>
                </div>
              </div>
            ) : (
              <Input
                label="Stock Quantity (No size variants)"
                type="number"
                min={0}
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: String(Math.max(0, Number(e.target.value) || 0)) })}
              />
            )}
          </div>

          <div className="v2-field">
            <label htmlFor="prod-desc" className="v2-field__label">
              Description
            </label>
            <textarea
              id="prod-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short, clear description of fabric and fit"
              className="v2-field__input"
              style={{ height: 'auto', paddingBlock: 'var(--space-3)' }}
            />
          </div>

          {/* Single Primary Colour Section */}
          <div className="v2-admin-form-grid">
            <div className="v2-field">
              <label htmlFor="prod-colour" className="v2-field__label">
                Primary Colour (Single Colour)
              </label>
              <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                <input
                  type="color"
                  aria-label="Primary colour swatch"
                  value={form.primaryColourHex}
                  onChange={(e) => setForm({ ...form, primaryColourHex: e.target.value })}
                  style={{
                    width: '2.5rem',
                    height: '2.5rem',
                    padding: '2px',
                    border: '1px solid var(--color-border-default)',
                    background: 'transparent',
                    cursor: 'pointer',
                  }}
                />
                <input
                  id="prod-colour"
                  type="text"
                  value={form.primaryColour}
                  onChange={(e) => setForm({ ...form, primaryColour: e.target.value })}
                  placeholder="Enter colour name (e.g. Sand, Emerald)"
                  className="v2-field__input"
                />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: 'var(--space-2)' }}>
                {PREDEFINED_COLOURS.map((c) => {
                  const active = form.primaryColour.toLowerCase() === c.name.toLowerCase();
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          primaryColour: c.name,
                          primaryColourHex: c.hex,
                        }))
                      }
                      className={`v2-admin-pill ${active ? 'v2-admin-pill--active' : ''}`.trim()}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '50%',
                          backgroundColor: c.hex,
                          border: '1px solid rgba(0,0,0,0.2)',
                        }}
                      />
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Multi-Select Size Dropdown */}
            <div className="v2-field" style={{ position: 'relative' }}>
              <span className="v2-field__label">Available Sizes (Optional Multi-Select)</span>
              <button
                type="button"
                aria-expanded={sizeDropdownOpen}
                onClick={() => setSizeDropdownOpen((open) => !open)}
                className="v2-field__input"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <span>
                  {form.sizeStocks.length > 0
                    ? `${form.sizeStocks.length} size${form.sizeStocks.length > 1 ? 's' : ''} selected (${form.sizeStocks.map((s) => s.size).join(', ')})`
                    : 'No sizes selected (single-stock product)'}
                </span>
                <ChevronDown size={16} />
              </button>

              {sizeDropdownOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    zIndex: 30,
                    marginTop: '4px',
                    padding: 'var(--space-3)',
                    backgroundColor: 'var(--color-bg-elevated, #ffffff)',
                    border: '1px solid var(--color-border-default)',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--space-3)',
                  }}
                >
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' }}>
                    {PREDEFINED_SIZES.map((sizeLabel) => {
                      const checked = form.sizeStocks.some(
                        (s) => s.size.toLowerCase() === sizeLabel.toLowerCase()
                      );
                      return (
                        <label
                          key={sizeLabel}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 8px',
                            border: '1px solid var(--color-border-default)',
                            cursor: 'pointer',
                            fontSize: '0.875rem',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSize(sizeLabel)}
                          />
                          <span>{sizeLabel}</span>
                        </label>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <input
                      type="text"
                      value={customSizeInput}
                      onChange={(e) => setCustomSizeInput(e.target.value)}
                      placeholder="Custom size (e.g. 5XL, 32)"
                      className="v2-field__input"
                      style={{ flex: 1 }}
                    />
                    <Button type="button" variant="outline" size="sm" onClick={handleAddCustomSize}>
                      Add
                    </Button>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Button type="button" variant="primary" size="sm" onClick={() => setSizeDropdownOpen(false)}>
                      Done
                    </Button>
                  </div>
                </div>
              )}

              {/* Selected Size Chips */}
              {form.sizeStocks.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: 'var(--space-2)' }}>
                  {form.sizeStocks.map((entry) => (
                    <span
                      key={entry.size}
                      className="v2-admin-pill v2-admin-pill--active"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      <span>{entry.size}</span>
                      <button
                        type="button"
                        aria-label={`Remove size ${entry.size}`}
                        onClick={() => toggleSize(entry.size)}
                        style={{ display: 'inline-flex', alignItems: 'center' }}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {removedSizeNotice && (
            <div
              className="v2-admin-alert"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 'var(--space-3)',
                border: '1px solid var(--color-warning, #b45309)',
                padding: 'var(--space-3)',
              }}
            >
              <span className="type-body-sm">
                Size <strong>{removedSizeNotice.size}</strong> had{' '}
                <strong>{removedSizeNotice.stock}</strong> units in stock. Its inventory record will be
                preserved safely in MongoDB if you save, or you can restore it now.
              </span>
              <Button type="button" variant="outline" size="sm" onClick={handleRestoreRemovedSize}>
                Undo Remove
              </Button>
            </div>
          )}

          {/* Dynamic Size-Wise Stock Table */}
          {hasSizes && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="v2-field__label">Size-Wise Inventory</span>
                <span className="type-caption text-muted">
                  Total Stock: <strong>{computedTotalStock}</strong>
                </span>
              </div>
              <div className="v2-admin-table-wrap">
                <table className="v2-admin-table">
                  <thead>
                    <tr>
                      <th>Size</th>
                      <th>Available Stock</th>
                      <th>Availability</th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.sizeStocks.map((entry) => (
                      <tr key={entry.size}>
                        <td>
                          <strong>{entry.size}</strong>
                        </td>
                        <td style={{ maxWidth: '10rem' }}>
                          <input
                            type="number"
                            min={0}
                            aria-label={`Stock for size ${entry.size}`}
                            value={entry.stock}
                            onChange={(e) => handleSizeStockChange(entry.size, e.target.value)}
                            className="v2-field__input"
                          />
                        </td>
                        <td>
                          <Badge variant={entry.stock > 0 ? 'accent' : 'dark'}>
                            {entry.stock > 0 ? 'In Stock' : 'Out of Stock'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Two Image Upload Areas */}
          <div>
            <span className="v2-field__label" style={{ display: 'block', marginBottom: 'var(--space-2)' }}>
              Product Photos (Exactly 2 photos required)
            </span>
            <div className="v2-admin-form-grid">
              {(['photo1', 'photo2'] as const).map((slot, idx) => (
                <div
                  key={slot}
                  style={{
                    border: '1px dashed var(--color-border-default)',
                    padding: 'var(--space-4)',
                    backgroundColor: 'var(--color-bg-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-4)',
                  }}
                >
                  {form[slot] ? (
                    <img
                      src={form[slot]}
                      alt={`Preview ${idx + 1}`}
                      style={{ width: '4.5rem', height: '6rem', objectFit: 'cover' }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '4.5rem',
                        height: '6rem',
                        backgroundColor: 'var(--color-bg-tertiary)',
                        display: 'grid',
                        placeItems: 'center',
                        color: 'var(--color-text-muted)',
                      }}
                    >
                      <Upload size={18} />
                    </div>
                  )}
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                    <div className="type-body-sm">Photo {idx + 1} ({idx === 0 ? 'Front' : 'Detail'})</div>
                    <input
                      type="url"
                      placeholder="Paste image URL or upload below"
                      value={form[slot].startsWith('data:') ? '' : form[slot]}
                      onChange={(e) => setForm((prev) => ({ ...prev, [slot]: e.target.value }))}
                      className="v2-field__input"
                    />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleFileChange(slot, e)}
                      style={{ fontSize: 'var(--text-caption)' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <Button type="submit" variant="primary" size="md" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save Product'}
            </Button>
            <Button type="button" variant="outline" size="md" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {/* View Product Quick Preview */}
      {viewingProduct && (
        <div className="v2-admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="type-h3">{viewingProduct.name}</h2>
            <Button variant="ghost" size="sm" onClick={() => setViewingProduct(null)}>
              Close
            </Button>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
            {viewingProduct.images.map((src, idx) => (
              <img
                key={idx}
                src={src}
                alt={`${viewingProduct.name} ${idx + 1}`}
                style={{ width: '9rem', height: '12rem', objectFit: 'cover' }}
              />
            ))}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', maxWidth: '30rem' }}>
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                <Badge variant="accent">{viewingProduct.category}</Badge>
                <Badge variant={viewingProduct.stock === 0 ? 'dark' : 'outline'}>
                  {viewingProduct.stock === 0 ? 'Out of Stock' : `${viewingProduct.stock} Total In Stock`}
                </Badge>
              </div>
              <p className="type-body-sm text-secondary">{viewingProduct.description}</p>
              <p className="type-body-sm">
                Price: <strong>{formatMoney(viewingProduct.sellingPrice)}</strong> · Colour:{' '}
                <strong>{viewingProduct.primaryColour || viewingProduct.colours[0]}</strong>
              </p>
              {viewingProduct.sizeStocks && viewingProduct.sizeStocks.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {viewingProduct.sizeStocks.map((s) => (
                    <Badge key={s.size} variant={s.stock > 0 ? 'outline' : 'dark'}>
                      <span style={{ color: s.stock === 0 ? 'var(--color-error)' : undefined }}>
                        {s.size}: {s.stock}
                      </span>
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="type-caption text-muted">Single-stock product (no size variants)</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Products Table — Always shows ALL products including Out of Stock */}
      <div className="v2-admin-table-wrap">
        <table className="v2-admin-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Colour</th>
              <th>Price</th>
              <th>Stock & Sizes</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const isOut = p.stock === 0;
              return (
                <tr key={p.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                      <OrderItemThumb
                        src={p.images[0]}
                        alt={p.name}
                        size="sm"
                        onClick={() =>
                          setLightbox({
                            title: p.name,
                            subtitle: `${p.category} · ${formatMoney(p.sellingPrice)}`,
                            images: p.images.map((url, idx) => ({
                              url,
                              label: `${p.name} — Photo ${idx + 1}`,
                            })),
                          })
                        }
                      />
                      <div>
                        <strong>{p.name}</strong>
                        <div className="type-caption text-muted">2 photos attached</div>
                      </div>
                    </div>
                  </td>
                  <td>{p.category}</td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <span
                        aria-hidden="true"
                        style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '50%',
                          backgroundColor: p.primaryColourHex || '#D8CBB8',
                          border: '1px solid rgba(0,0,0,0.2)',
                        }}
                      />
                      <span>{p.primaryColour || p.colours[0] || '—'}</span>
                    </span>
                  </td>
                  <td>{formatMoney(p.sellingPrice)}</td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <strong style={{ color: isOut ? 'var(--color-error)' : undefined }}>
                        {isOut ? 'Out of Stock (0)' : `${p.stock} total`}
                      </strong>
                      {p.sizeStocks && p.sizeStocks.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                          {p.sizeStocks.map((s) => (
                            <span
                              key={s.size}
                              className="type-caption"
                              style={{
                                padding: '1px 6px',
                                border: '1px solid var(--color-border-default)',
                                color: s.stock === 0 ? 'var(--color-error)' : 'var(--color-text-secondary)',
                              }}
                            >
                              {s.size}: {s.stock}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      <Badge variant={p.status === 'active' ? 'accent' : 'outline'}>
                        {p.status}
                      </Badge>
                      {isOut && (
                        <Badge variant="dark">
                          <span style={{ color: 'var(--color-error)' }}>Out of Stock</span>
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                      <button
                        type="button"
                        aria-label={`View ${p.name}`}
                        onClick={() => setViewingProduct(p)}
                        style={{ padding: '6px', color: 'var(--color-text-secondary)' }}
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${p.name}`}
                        onClick={() => openEdit(p)}
                        style={{ padding: '6px', color: 'var(--color-primary)' }}
                      >
                        <Pencil size={16} />
                      </button>
                      {confirmDeleteId === p.id ? (
                        <span style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => {
                              void deleteProduct(p.id);
                              setConfirmDeleteId(null);
                            }}
                          >
                            Confirm
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Delete ${p.name}`}
                          onClick={() => setConfirmDeleteId(p.id)}
                          style={{ padding: '6px', color: 'var(--color-error)' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <AdminImageLightbox
        open={Boolean(lightbox)}
        title={lightbox?.title ?? ''}
        subtitle={lightbox?.subtitle}
        images={lightbox?.images ?? []}
        onClose={() => setLightbox(null)}
      />
    </>
  );
}
