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
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsError, setSettingsError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSettingsError('');
    setSaved(false);

    if (form.boutiqueName.trim().length < 2) {
      setSettingsError('Please enter a Store Display Name (at least 2 characters).');
      return;
    }

    if (
      form.contactEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim())
    ) {
      setSettingsError('Please enter a valid Store Contact Email.');
      return;
    }

    setSettingsSaving(true);
    try {
      const updated = await updateSettings(form);
      setForm(updated);
      setSaved(true);
    } catch (err) {
      setSettingsError(
        err instanceof Error ? err.message : 'Could not save store settings.'
      );
    } finally {
      setSettingsSaving(false);
    }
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
          <h2 className="type-h3">Store Settings</h2>
          <p className="type-body-sm text-secondary">
            Manage the public storefront name, description, and footer contact details.
          </p>
        </div>

        {settingsError && (
          <div className="v2-admin-alert v2-admin-alert--error" role="alert">
            {settingsError}
          </div>
        )}

        {saved && (
          <div className="v2-admin-alert v2-admin-alert--success" role="status">
            Store settings saved to MongoDB and updated on the storefront.
          </div>
        )}

        <div className="v2-admin-form-grid">
          <Input
            label="Store Display Name"
            value={form.boutiqueName}
            onChange={(e) => {
              setForm({ ...form, boutiqueName: e.target.value });
              setSaved(false);
              setSettingsError('');
            }}
            placeholder="V2 BOUTIQUE"
          />
          <Input
            label="Store Contact Email"
            type="email"
            value={form.contactEmail}
            onChange={(e) => {
              setForm({ ...form, contactEmail: e.target.value });
              setSaved(false);
              setSettingsError('');
            }}
            placeholder="care@v2boutique.com"
          />
          <Input
            label="Store Contact Phone Number"
            type="tel"
            value={form.contactPhone}
            onChange={(e) => {
              setForm({ ...form, contactPhone: e.target.value });
              setSaved(false);
              setSettingsError('');
            }}
            placeholder="+91 98765 43210"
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

        <div className="v2-field">
          <label htmlFor="store-description" className="v2-field__label">
            Store Description
          </label>
          <textarea
            id="store-description"
            rows={3}
            value={form.storeDescription}
            onChange={(e) => {
              setForm({ ...form, storeDescription: e.target.value });
              setSaved(false);
              setSettingsError('');
            }}
            placeholder="Timeless luxury clothing made with soft natural fabrics and careful tailoring."
            className="v2-field__input"
            style={{ height: 'auto', paddingBlock: 'var(--space-3)' }}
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
          <Button type="submit" variant="primary" size="md" disabled={settingsSaving}>
            {settingsSaving ? 'Saving Settings...' : 'Save Store Settings'}
          </Button>
        </div>
      </form>
    </div>
  );
}
