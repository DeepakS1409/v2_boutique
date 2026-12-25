import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Eye, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import { AdminImageLightbox, type LightboxImageItem } from '@/components/admin/AdminImageLightbox';
import { Badge, Button, Input, OrderItemThumb } from '@/components/ui';
import { useAdmin } from '@/context/AdminContext';
import type { AdminProductRecord } from '@/data/adminSampleData';

const ALL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'One Size'];
const ALL_COLOURS = ['Sand', 'Ivory', 'Espresso', 'Warm Taupe', 'Stone'];

interface ProductFormState {
  name: string;
  category: string;
  description: string;
  sellingPrice: string;
  originalPrice: string;
  stock: string;
  sizes: string[];
  colours: string[];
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
  stock: '10',
  sizes: ['S', 'M', 'L'],
  colours: ['Sand'],
  status: 'active',
  photo1: '',
  photo2: '',
};

export function AdminProductsPage() {
  const { products, categories, addProduct, updateProduct, deleteProduct } = useAdmin();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'draft'>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingProduct, setViewingProduct] = useState<AdminProductRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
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
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      category: categories[0]?.name ?? 'Outerwear',
    });
    setError('');
    setSuccess('');
    setShowForm(true);
  };

  const openEdit = (p: AdminProductRecord) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      category: p.category,
      description: p.description,
      sellingPrice: String(p.sellingPrice),
      originalPrice: p.originalPrice ? String(p.originalPrice) : '',
      stock: String(p.stock),
      sizes: p.sizes,
      colours: p.colours,
      status: p.status,
      photo1: p.images[0],
      photo2: p.images[1],
    });
    setError('');
    setSuccess('');
    setShowForm(true);
  };

  const handleFileChange = (slot: 'photo1' | 'photo2', e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    setForm((prev) => ({ ...prev, [slot]: previewUrl }));
  };

  const toggleItem = (field: 'sizes' | 'colours', value: string) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists
          ? prev[field].filter((v) => v !== value)
          : [...prev[field], value],
      };
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.name.trim()) return setError('Please enter a product name.');
    const sellingPrice = Number(form.sellingPrice);
    if (!sellingPrice || sellingPrice <= 0) return setError('Please enter a valid selling price.');
    const originalPrice = form.originalPrice ? Number(form.originalPrice) : undefined;
    const stock = Number(form.stock);
    if (Number.isNaN(stock) || stock < 0) return setError('Please enter a valid stock quantity.');
    if (!form.photo1 || !form.photo2) {
      return setError('Each product must have exactly two photos (Photo 1 and Photo 2).');
    }

    const payload = {
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim() || 'Luxury handcrafted garment.',
      sellingPrice,
      originalPrice,
      stock,
      sizes: form.sizes.length > 0 ? form.sizes : ['One Size'],
      colours: form.colours.length > 0 ? form.colours : ['Sand'],
      status: form.status,
      images: [form.photo1, form.photo2] as [string, string],
    };

    if (editingId) {
      updateProduct(editingId, payload);
      setSuccess('Product updated (local preview).');
    } else {
      addProduct(payload);
      setSuccess('New product added (local preview).');
    }

    setShowForm(false);
    setEditingId(null);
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

        <Button variant="primary" size="md" leftIcon={<Plus size={15} />} onClick={openAdd}>
          Add Product
        </Button>
      </div>

      {success && (
        <div className="v2-admin-alert v2-admin-alert--success" role="status">
          {success}
        </div>
      )}

      {/* Product Add/Edit Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="v2-admin-card" noValidate>
          <h2 className="type-h3">{editingId ? 'Edit Product' : 'Add New Product'}</h2>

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

            <Input
              label="Stock Quantity"
              type="number"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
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

          <div className="v2-admin-form-grid">
            <div>
              <span className="v2-field__label" style={{ display: 'block', marginBottom: 'var(--space-2)' }}>
                Available Sizes
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                {ALL_SIZES.map((s) => {
                  const active = form.sizes.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleItem('sizes', s)}
                      className={`v2-admin-pill ${active ? 'v2-admin-pill--active' : ''}`.trim()}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="v2-field__label" style={{ display: 'block', marginBottom: 'var(--space-2)' }}>
                Available Colours
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                {ALL_COLOURS.map((c) => {
                  const active = form.colours.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleItem('colours', c)}
                      className={`v2-admin-pill ${active ? 'v2-admin-pill--active' : ''}`.trim()}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Two Image Upload Areas (Local Preview Only) */}
          <div>
            <span className="v2-field__label" style={{ display: 'block', marginBottom: 'var(--space-2)' }}>
              Product Photos (Exactly 2 photos required for one product)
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
                  <div style={{ flex: 1 }}>
                    <div className="type-body-sm">Photo {idx + 1} ({idx === 0 ? 'Front' : 'Detail'})</div>
                    <p className="type-caption text-muted">Local preview only (no server upload)</p>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileChange(slot, e)}
                      style={{ marginTop: 'var(--space-2)', fontSize: 'var(--text-caption)' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <Button type="submit" variant="primary" size="md">
              {editingId ? 'Save Changes' : 'Save Product'}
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', maxWidth: '28rem' }}>
              <Badge variant="accent">{viewingProduct.category}</Badge>
              <p className="type-body-sm text-secondary">{viewingProduct.description}</p>
              <p className="type-body-sm">
                Price: <strong>{formatMoney(viewingProduct.sellingPrice)}</strong> · Stock:{' '}
                <strong>{viewingProduct.stock}</strong>
              </p>
              <p className="type-caption text-muted">
                Sizes: {viewingProduct.sizes.join(', ')} | Colours: {viewingProduct.colours.join(', ')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Products Table */}
      <div className="v2-admin-table-wrap">
        <table className="v2-admin-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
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
                <td>{formatMoney(p.sellingPrice)}</td>
                <td>{p.stock}</td>
                <td>
                  <Badge variant={p.status === 'active' ? 'accent' : 'outline'}>
                    {p.status}
                  </Badge>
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
                            deleteProduct(p.id);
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
            ))}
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
