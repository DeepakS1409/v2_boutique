import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Input } from '@/components/ui';
import { useAdmin } from '@/context/AdminContext';
import type { AdminCategoryRecord } from '@/data/adminSampleData';

export function AdminCategoriesPage() {
  const { products, categories, addCategory, updateCategory, deleteCategory } = useAdmin();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'active' | 'archived'>('active');
  const [error, setError] = useState('');

  const startAdd = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setStatus('active');
    setError('');
    setShowForm(true);
  };

  const startEdit = (cat: AdminCategoryRecord) => {
    setEditingId(cat.id);
    setName(cat.name);
    setDescription(cat.description);
    setStatus(cat.status);
    setError('');
    setShowForm(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a category name.');
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim() || 'Curated collection',
      status,
    };

    if (editingId) {
      updateCategory(editingId, payload);
    } else {
      addCategory(payload);
    }

    setShowForm(false);
    setEditingId(null);
  };

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-3)' }}>
        <p className="type-body-sm text-secondary">
          Manage storefront categories (local sample state).
        </p>
        <Button variant="primary" size="md" leftIcon={<Plus size={15} />} onClick={startAdd}>
          Add Category
        </Button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="v2-admin-card" noValidate>
          <h2 className="type-h3">{editingId ? 'Edit Category' : 'New Category'}</h2>
          {error && (
            <div className="v2-admin-alert v2-admin-alert--error" role="alert">
              {error}
            </div>
          )}
          <div className="v2-admin-form-grid">
            <Input
              label="Category Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Knitwear"
            />
            <div className="v2-field">
              <label htmlFor="cat-status" className="v2-field__label">
                Status
              </label>
              <select
                id="cat-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'active' | 'archived')}
                className="v2-field__input"
              >
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
          <Input
            label="Short Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief category description"
          />
          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <Button type="submit" variant="primary" size="md">
              Save Category
            </Button>
            <Button type="button" variant="outline" size="md" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <div className="v2-admin-table-wrap">
        <table className="v2-admin-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Products</th>
              <th>Description</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((cat) => {
              const count = products.filter((p) => p.category === cat.name).length;
              return (
                <tr key={cat.id}>
                  <td>
                    <strong>{cat.name}</strong>
                  </td>
                  <td>{count}</td>
                  <td className="text-secondary">{cat.description}</td>
                <td>
                  <Badge variant={cat.status === 'active' ? 'accent' : 'outline'}>
                    {cat.status}
                  </Badge>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                    <button
                      type="button"
                      aria-label={`Edit ${cat.name}`}
                      onClick={() => startEdit(cat)}
                      style={{ padding: '6px', color: 'var(--color-primary)' }}
                    >
                      <Pencil size={16} />
                    </button>
                    {confirmDeleteId === cat.id ? (
                      <span style={{ display: 'inline-flex', gap: '6px' }}>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            deleteCategory(cat.id);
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
                        aria-label={`Delete ${cat.name}`}
                        onClick={() => setConfirmDeleteId(cat.id)}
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
    </>
  );
}
