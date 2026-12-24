import { useState, type FormEvent } from 'react';
import { Button, Input } from '@/components/ui';
import { useAdmin } from '@/context/AdminContext';

export function AdminSettingsPage() {
  const { settings, updateSettings } = useAdmin();
  const [form, setForm] = useState(settings);
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateSettings(form);
    setSaved(true);
  };

  return (
    <form onSubmit={handleSubmit} className="v2-admin-card" style={{ maxWidth: '46rem' }} noValidate>
      <div>
        <h2 className="type-h3">Store Settings (Local Preview)</h2>
        <p className="type-body-sm text-secondary">
          Adjust boutique details and low-stock alert threshold.
        </p>
      </div>

      {saved && (
        <div className="v2-admin-alert v2-admin-alert--success" role="status">
          Settings saved for this preview session.
        </div>
      )}

      <div className="v2-admin-form-grid">
        <Input
          label="Boutique Name"
          value={form.boutiqueName}
          onChange={(e) => {
            setForm({ ...form, boutiqueName: e.target.value });
            setSaved(false);
          }}
        />
        <Input
          label="Contact Email"
          type="email"
          value={form.contactEmail}
          onChange={(e) => {
            setForm({ ...form, contactEmail: e.target.value });
            setSaved(false);
          }}
        />
        <Input
          label="Contact Phone"
          value={form.contactPhone}
          onChange={(e) => {
            setForm({ ...form, contactPhone: e.target.value });
            setSaved(false);
          }}
        />
        <Input
          label="Low-Stock Threshold (Units)"
          type="number"
          min={1}
          max={50}
          value={String(form.lowStockThreshold)}
          onChange={(e) => {
            setForm({
              ...form,
              lowStockThreshold: Math.max(1, Number(e.target.value) || 1),
            });
            setSaved(false);
          }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <label className="v2-filter-toggle">
          <input
            type="checkbox"
            checked={form.showFeaturedCollections}
            onChange={(e) => {
              setForm({ ...form, showFeaturedCollections: e.target.checked });
              setSaved(false);
            }}
          />
          <span>Show Featured Collections on Homepage</span>
        </label>

        <label className="v2-filter-toggle">
          <input
            type="checkbox"
            checked={form.showDiscounts}
            onChange={(e) => {
              setForm({ ...form, showDiscounts: e.target.checked });
              setSaved(false);
            }}
          />
          <span>Show Discount Badges on Products</span>
        </label>
      </div>

      <div>
        <Button type="submit" variant="primary" size="md">
          Save Settings
        </Button>
      </div>
    </form>
  );
}
