import { useEffect, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { Badge, Button, Input } from '@/components/ui';
import {
  createCustomerAddress,
  deleteCustomerAddress,
  fetchCustomerAddresses,
  setDefaultCustomerAddress,
  updateCustomerAddress,
  type CustomerAddress,
  type CustomerAddressInput,
} from '@/services/accountService';

const EMPTY_ADDRESS: CustomerAddressInput = {
  fullName: '',
  mobileNumber: '',
  houseFlat: '',
  street: '',
  area: '',
  city: '',
  state: '',
  pinCode: '',
  landmark: '',
  isDefault: false,
};

export function AddressSection({ userId }: { userId: string }) {
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CustomerAddressInput>(EMPTY_ADDRESS);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAddresses = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchCustomerAddresses();
      setAddresses(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load addresses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAddresses();
  }, [userId]);

  const startAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_ADDRESS, isDefault: addresses.length === 0 });
    setShowForm(true);
    setError('');
    setSuccess('');
  };

  const startEdit = (addr: CustomerAddress) => {
    setEditingId(addr.id);
    setForm({
      fullName: addr.fullName,
      mobileNumber: addr.mobileNumber,
      houseFlat: addr.houseFlat,
      street: addr.street,
      area: addr.area,
      city: addr.city,
      state: addr.state,
      pinCode: addr.pinCode,
      landmark: addr.landmark,
      isDefault: addr.isDefault,
    });
    setShowForm(true);
    setError('');
    setSuccess('');
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.fullName.trim()) return setError('Please enter the recipient full name.');
    if (!form.mobileNumber.trim()) return setError('Please enter your mobile number.');
    if (!form.houseFlat.trim()) return setError('Please enter your house or flat number.');
    if (!form.street.trim()) return setError('Please enter your street.');
    if (!form.area.trim()) return setError('Please enter your area.');
    if (!form.city.trim()) return setError('Please enter your city.');
    if (!form.state.trim()) return setError('Please enter your state.');
    if (!form.pinCode.trim()) return setError('Please enter your PIN code.');

    setSaving(true);
    try {
      if (editingId) {
        await updateCustomerAddress(editingId, form);
        setSuccess('Address updated.');
      } else {
        await createCustomerAddress(userId, form);
        setSuccess('New address saved.');
      }
      setShowForm(false);
      setEditingId(null);
      await loadAddresses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save address.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    setSuccess('');
    try {
      await deleteCustomerAddress(id);
      setSuccess('Address removed.');
      await loadAddresses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove address.');
    }
  };

  const handleSetDefault = async (id: string) => {
    setError('');
    setSuccess('');
    try {
      await setDefaultCustomerAddress(id);
      setSuccess('Default address updated.');
      await loadAddresses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update default address.');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
        <div>
          <h2 className="type-h2">My Addresses</h2>
          <p className="type-body-sm text-secondary">
            Save your home or work delivery addresses.
          </p>
        </div>
        {!showForm && (
          <Button variant="primary" size="md" leftIcon={<Plus size={15} />} onClick={startAdd}>
            Add New Address
          </Button>
        )}
      </div>

      {error && (
        <div className="v2-auth-alert v2-auth-alert--error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="v2-auth-alert v2-auth-alert--success" role="status">
          {success}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleSave}
          style={{
            backgroundColor: 'var(--color-bg-secondary)',
            border: '1px solid var(--color-border-default)',
            padding: 'var(--space-6)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-5)',
          }}
          noValidate
        >
          <h3 className="type-h3">{editingId ? 'Edit Address' : 'Add New Address'}</h3>

          <div className="v2-account-form-grid">
            <Input
              label="Full Name"
              placeholder="Recipient full name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
            <Input
              label="Mobile Number"
              type="tel"
              placeholder="10-digit mobile number"
              value={form.mobileNumber}
              onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
            />
            <Input
              label="House / Flat Number"
              placeholder="Flat 4B, Building Name"
              value={form.houseFlat}
              onChange={(e) => setForm({ ...form, houseFlat: e.target.value })}
            />
            <Input
              label="Street"
              placeholder="Street or Road name"
              value={form.street}
              onChange={(e) => setForm({ ...form, street: e.target.value })}
            />
            <Input
              label="Area"
              placeholder="Colony or Locality"
              value={form.area}
              onChange={(e) => setForm({ ...form, area: e.target.value })}
            />
            <Input
              label="City"
              placeholder="City"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
            <Input
              label="State"
              placeholder="State"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
            />
            <Input
              label="PIN Code"
              placeholder="Postal / PIN code"
              value={form.pinCode}
              onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
            />
            <Input
              label="Landmark (Optional)"
              placeholder="Near park, school, etc."
              value={form.landmark}
              onChange={(e) => setForm({ ...form, landmark: e.target.value })}
            />
          </div>

          <label className="v2-filter-toggle">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
            />
            <span>Make this my default delivery address</span>
          </label>

          <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
            <Button type="submit" variant="primary" size="md" disabled={saving}>
              {saving ? 'Saving...' : 'Save Address'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="type-body-sm text-secondary">Loading your addresses...</p>
      ) : addresses.length === 0 ? (
        <p className="type-body-sm text-secondary">
          You have no saved addresses yet. Tap &ldquo;Add New Address&rdquo; above to add one.
        </p>
      ) : (
        <div className="v2-address-grid">
          {addresses.map((addr) => (
            <article
              key={addr.id}
              className={`v2-address-card ${addr.isDefault ? 'v2-address-card--default' : ''}`.trim()}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <strong className="type-h4">{addr.fullName}</strong>
                  {addr.isDefault && <Badge variant="accent">Default</Badge>}
                </div>
                <p className="type-body-sm text-secondary">
                  {addr.houseFlat}, {addr.street}
                </p>
                <p className="type-body-sm text-secondary">
                  {addr.area}, {addr.city}, {addr.state} — {addr.pinCode}
                </p>
                {addr.landmark && (
                  <p className="type-caption text-muted">Landmark: {addr.landmark}</p>
                )}
                <p className="type-caption text-secondary" style={{ marginTop: 'var(--space-1)' }}>
                  Mobile: {addr.mobileNumber}
                </p>
              </div>

              <div className="v2-address-actions">
                <button
                  type="button"
                  onClick={() => startEdit(addr)}
                  className="type-caption v2-auth-link"
                >
                  Edit
                </button>
                {!addr.isDefault && (
                  <button
                    type="button"
                    onClick={() => void handleSetDefault(addr.id)}
                    className="type-caption v2-auth-link"
                  >
                    Set as Default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleDelete(addr.id)}
                  className="type-caption"
                  style={{ color: 'var(--color-error)', textDecoration: 'underline' }}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
