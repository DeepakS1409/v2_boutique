import { useEffect, useState, type FormEvent } from 'react';
import { Button, Input } from '@/components/ui';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { useAdmin } from '@/context/AdminContext';

export function AdminSettingsPage() {
  const { adminUser, updateAdminProfile } = useAdminAuth();
  const { settings, updateSettings } = useAdmin();

  const [profileForm, setProfileForm] = useState({
    name: adminUser?.name ?? '',
    email: adminUser?.email ?? '',
    mobileNumber: adminUser?.mobile_number ?? adminUser?.mobileNumber ?? '',
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const [form, setForm] = useState(settings);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!adminUser) return;
    setProfileForm({
      name: adminUser.name ?? '',
      email: adminUser.email ?? '',
      mobileNumber: adminUser.mobile_number ?? adminUser.mobileNumber ?? '',
    });
  }, [adminUser]);

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    const trimmedName = profileForm.name.trim();
    const trimmedEmail = profileForm.email.trim();
    const cleanedMobile = profileForm.mobileNumber.replace(/[\s\-()]/g, '').trim();

    if (trimmedName.length < 2) {
      setProfileError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setProfileError('Please enter a valid email address.');
      return;
    }

    if (!/^(?:\+?91|0)?[6-9]\d{9}$/.test(cleanedMobile)) {
      setProfileError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setProfileSaving(true);
    try {
      const updated = await updateAdminProfile({
        name: trimmedName,
        email: trimmedEmail,
        mobileNumber: cleanedMobile,
      });
      setProfileForm({
        name: updated.name ?? trimmedName,
        email: updated.email ?? trimmedEmail,
        mobileNumber: updated.mobile_number ?? updated.mobileNumber ?? cleanedMobile,
      });
      setProfileSuccess('Admin profile details updated and saved.');
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'Could not update admin profile.'
      );
    } finally {
      setProfileSaving(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateSettings(form);
    setSaved(true);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      {/* Super Admin Profile Details */}
      <form onSubmit={handleProfileSubmit} className="v2-admin-card" style={{ maxWidth: '46rem' }} noValidate>
        <div>
          <h2 className="type-h3">Admin Profile Details</h2>
          <p className="type-body-sm text-secondary">
            Update your Super Admin name, mobile number, and email address.
          </p>
        </div>

        {profileError && (
          <div className="v2-admin-alert v2-admin-alert--error" role="alert">
            {profileError}
          </div>
        )}

        {profileSuccess && (
          <div className="v2-admin-alert v2-admin-alert--success" role="status">
            {profileSuccess}
          </div>
        )}

        <div className="v2-admin-form-grid">
          <Input
            label="Full Name"
            value={profileForm.name}
            onChange={(e) => {
              setProfileForm({ ...profileForm, name: e.target.value });
              setProfileError('');
              setProfileSuccess('');
            }}
            placeholder="e.g. Boutique Owner"
          />

          <Input
            label="Mobile Number"
            type="tel"
            value={profileForm.mobileNumber}
            onChange={(e) => {
              setProfileForm({ ...profileForm, mobileNumber: e.target.value });
              setProfileError('');
              setProfileSuccess('');
            }}
            placeholder="e.g. +919876543210"
          />

          <Input
            label="Email Address"
            type="email"
            value={profileForm.email}
            onChange={(e) => {
              setProfileForm({ ...profileForm, email: e.target.value });
              setProfileError('');
              setProfileSuccess('');
            }}
            placeholder="admin@v2boutique.com"
          />
        </div>

        <div>
          <Button type="submit" variant="primary" size="md" disabled={profileSaving}>
            {profileSaving ? 'Saving Profile...' : 'Save Admin Profile'}
          </Button>
        </div>
      </form>

      {/* Store Settings */}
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
    </div>
  );
}
