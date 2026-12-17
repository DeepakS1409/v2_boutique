import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, MapPin, Package, User } from 'lucide-react';
import { Button, Container, Input, Section } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import {
  fetchCustomerProfile,
  saveCustomerProfile,
} from '@/services/accountService';
import { AddressSection } from './AddressSection';
import { OrdersSection } from './OrdersSection';
import './AccountPage.css';
import '../auth/AuthPage.css';

type AccountTab = 'profile' | 'addresses' | 'orders';

export function AccountPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AccountTab>('profile');
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [profileLoading, setProfileLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!user) return;
    let active = true;
    setProfileLoading(true);
    fetchCustomerProfile(user.id)
      .then((profile) => {
        if (!active) return;
        setFullName(
          profile.fullName || (user.user_metadata?.full_name as string | undefined) || ''
        );
        setMobileNumber(
          profile.mobileNumber ||
            (user.user_metadata?.mobile_number as string | undefined) ||
            ''
        );
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Could not load profile.');
        }
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return null;

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    setSaving(true);
    try {
      await saveCustomerProfile(user.id, { fullName, mobileNumber });
      setSuccess('Your profile has been saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  return (
    <Section surface="primary" spacing="md">
      <Container>
        <div style={{ marginBottom: 'var(--space-8)' }}>
          <span className="type-overline text-accent">My Account</span>
          <h1 className="type-display-xl" style={{ marginTop: 'var(--space-2)' }}>
            Welcome{fullName ? `, ${fullName}` : ''}
          </h1>
        </div>

        <div className="v2-account-layout">
          <nav className="v2-account-nav" aria-label="Account sections">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`v2-account-nav__btn ${activeTab === 'profile' ? 'v2-account-nav__btn--active' : ''}`.trim()}
            >
              <User size={16} />
              <span>My Profile</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('addresses')}
              className={`v2-account-nav__btn ${activeTab === 'addresses' ? 'v2-account-nav__btn--active' : ''}`.trim()}
            >
              <MapPin size={16} />
              <span>My Addresses</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`v2-account-nav__btn ${activeTab === 'orders' ? 'v2-account-nav__btn--active' : ''}`.trim()}
            >
              <Package size={16} />
              <span>My Orders</span>
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="v2-account-nav__btn"
              style={{ color: 'var(--color-error)' }}
            >
              <LogOut size={16} />
              <span>Log Out</span>
            </button>
          </nav>

          <div className="v2-account-panel">
            {activeTab === 'profile' && (
              <>
                <div>
                  <h2 className="type-h2">My Profile</h2>
                  <p className="type-body-sm text-secondary">
                    Update your name and mobile number.
                  </p>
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

                {profileLoading ? (
                  <p className="type-body-sm text-secondary">Loading profile...</p>
                ) : (
                  <form onSubmit={handleProfileSave} className="v2-auth-form" noValidate>
                    <div className="v2-account-form-grid">
                      <Input
                        label="Full Name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                      />
                      {user.email && !user.email.endsWith('@mobile.v2boutique.local') && (
                        <Input
                          label="Email Address"
                          value={user.email}
                          disabled
                          hint="Managed by your account login."
                        />
                      )}
                      <Input
                        label="Mobile Number"
                        type="tel"
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value)}
                        placeholder="Your mobile number"
                      />
                    </div>

                    <div>
                      <Button type="submit" variant="primary" size="md" disabled={saving}>
                        {saving ? 'Saving...' : 'Save Changes'}
                      </Button>
                    </div>
                  </form>
                )}
              </>
            )}

            {activeTab === 'addresses' && <AddressSection userId={user.id} />}

            {activeTab === 'orders' && <OrdersSection />}
          </div>
        </div>
      </Container>
    </Section>
  );
}
