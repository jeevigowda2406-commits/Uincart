import { useEffect, useRef, useState } from 'react';
import { Camera, LockKeyhole, Save, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Skeleton,
} from '../../components/ui';
import { authService } from '../../services/authService';
import { userService } from '../../services/userService';
import { SafeImage } from '../../components/shared/SafeImage';

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const STATUS_TONES = {
  Placed: 'blue',
  Accepted: 'blue',
  Packing: 'amber',
  Ready: 'purple',
  Collected: 'green',
  Cancelled: 'red',
  Rejected: 'red',
};

function getErrorMessage(error) {
  return error.response?.data?.message || 'Unable to save your profile. Please retry.';
}

function formatDate(value) {
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}

export function StudentProfilePage() {
  const avatarInput = useRef(null);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '' });
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [activeTab, setActiveTab] = useState('profile');
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [passwordError, setPasswordError] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    let active = true;
    userService
      .getProfile()
      .then((result) => {
        if (!active) return;
        setProfile(result);
        setForm({ name: result.name || '', phone: result.phone || '' });
      })
      .catch((error) => {
        if (active) setProfileError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (activeTab !== 'orders' || ordersLoaded) return undefined;
    let active = true;
    setOrdersLoading(true);
    setOrdersError('');
    userService
      .getOrderHistory()
      .then((result) => {
        if (active) {
          setOrders(result);
          setOrdersLoaded(true);
        }
      })
      .catch((error) => {
        if (active) setOrdersError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab, ordersLoaded]);

  async function saveProfile(event) {
    event.preventDefault();
    setSavingProfile(true);
    setProfileError('');
    setProfileMessage('');
    try {
      const updatedProfile = await userService.updateProfile(form);
      setProfile(updatedProfile);
      setForm({ name: updatedProfile.name || '', phone: updatedProfile.phone || '' });
      setProfileMessage('Profile details saved.');
    } catch (error) {
      setProfileError(getErrorMessage(error));
    } finally {
      setSavingProfile(false);
    }
  }

  async function uploadAvatar(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.has(file.type)) {
      setProfileError('Choose a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileError('Avatar images must be 5 MB or smaller.');
      return;
    }

    setUploadingAvatar(true);
    setProfileError('');
    setProfileMessage('');
    try {
      const updatedProfile = await userService.uploadAvatar(file);
      setProfile(updatedProfile);
      setProfileMessage('Profile photo updated.');
    } catch (error) {
      setProfileError(getErrorMessage(error));
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setChangingPassword(true);
    setPasswordError('');
    setPasswordMessage('');
    try {
      const result = await authService.changePassword(
        passwordForm.currentPassword,
        passwordForm.newPassword
      );
      setPasswordForm({ currentPassword: '', newPassword: '' });
      setPasswordMessage(result.message || 'Password updated successfully.');
    } catch (error) {
      setPasswordError(getErrorMessage(error));
    } finally {
      setChangingPassword(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40" />
        <Skeleton className="h-80" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        {profileError && (
          <p role="alert" className="rounded-xl bg-status-red-bg p-4 text-sm text-status-red">
            {profileError}
          </p>
        )}
        <EmptyState title="Profile unavailable" description="Your profile could not be loaded." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-brand-navy">My Profile</h1>
        <p className="text-sm text-ink-muted">Manage your student details and order history.</p>
      </div>

      {profileError && (
        <p role="alert" className="rounded-xl bg-status-red-bg p-3 text-sm text-status-red">
          {profileError}
        </p>
      )}
      {profileMessage && (
        <p role="status" className="rounded-xl bg-status-green-bg p-3 text-sm text-status-green">
          {profileMessage}
        </p>
      )}

      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative h-20 w-20 shrink-0">
          {profile.profileImage ? (
            <SafeImage
              src={profile.profileImage}
              alt={`${profile.name}'s profile`}
              width={80}
              height={80}
              purpose="profile"
              className="h-20 w-20 rounded-full border border-surface-border object-cover"
            />
          ) : (
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-lavender text-brand-accent">
              <UserRound className="h-9 w-9" aria-hidden="true" />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl font-bold text-brand-navy">{profile.name}</p>
          <p className="font-mono text-sm text-ink-muted">{profile.usn}</p>
          <p className="truncate text-sm text-ink-muted">{profile.email}</p>
          <div className="mt-2">
            <Badge tone="green">Student account</Badge>
          </div>
        </div>
        <input
          ref={avatarInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label="Choose profile photo"
          onChange={uploadAvatar}
        />
        <Button
          variant="secondary"
          loading={uploadingAvatar}
          onClick={() => avatarInput.current?.click()}
          className="self-start sm:self-center"
        >
          <Camera className="h-4 w-4" aria-hidden="true" />
          Update photo
        </Button>
      </Card>

      <div role="tablist" aria-label="Profile sections" className="flex gap-2 border-b border-surface-border">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'profile'}
          aria-controls="profile-panel"
          onClick={() => setActiveTab('profile')}
          className={`border-b-2 px-4 py-3 text-sm font-semibold ${
            activeTab === 'profile'
              ? 'border-brand-accent text-brand-accent'
              : 'border-transparent text-ink-muted hover:text-brand-navy'
          }`}
        >
          Profile &amp; Security
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'orders'}
          aria-controls="orders-panel"
          onClick={() => setActiveTab('orders')}
          className={`border-b-2 px-4 py-3 text-sm font-semibold ${
            activeTab === 'orders'
              ? 'border-brand-accent text-brand-accent'
              : 'border-transparent text-ink-muted hover:text-brand-navy'
          }`}
        >
          Order History
        </button>
      </div>

      {activeTab === 'profile' ? (
        <div id="profile-panel" role="tabpanel" className="grid gap-5 lg:grid-cols-2">
          <Card className="space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-brand-navy">Student Details</h2>
              <p className="text-sm text-ink-muted">Your USN and college email are read-only.</p>
            </div>
            <form onSubmit={saveProfile} className="space-y-4">
              <Input
                id="profile-name"
                label="Full name"
                required
                minLength={2}
                maxLength={80}
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              />
              <Input id="profile-usn" label="USN" value={profile.usn} disabled />
              <Input id="profile-email" label="College email" type="email" value={profile.email} disabled />
              <Input
                id="profile-phone"
                label="Phone"
                type="tel"
                maxLength={20}
                value={form.phone}
                onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
              />
              <div className="flex justify-end">
                <Button type="submit" loading={savingProfile}>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Save profile
                </Button>
              </div>
            </form>
          </Card>

          <Card className="space-y-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-navy">
                <LockKeyhole className="h-5 w-5 text-brand-accent" aria-hidden="true" />
                Change Password
              </h2>
              <p className="text-sm text-ink-muted">Confirm your current password before setting a new one.</p>
            </div>
            {passwordError && (
              <p role="alert" className="rounded-xl bg-status-red-bg p-3 text-sm text-status-red">
                {passwordError}
              </p>
            )}
            {passwordMessage && (
              <p role="status" className="rounded-xl bg-status-green-bg p-3 text-sm text-status-green">
                {passwordMessage}
              </p>
            )}
            <form onSubmit={changePassword} className="space-y-4">
              <Input
                id="current-password"
                label="Current password"
                type="password"
                autoComplete="current-password"
                required
                value={passwordForm.currentPassword}
                onChange={(event) =>
                  setPasswordForm((current) => ({ ...current, currentPassword: event.target.value }))
                }
              />
              <Input
                id="new-password"
                label="New password"
                type="password"
                autoComplete="new-password"
                minLength={6}
                maxLength={128}
                required
                value={passwordForm.newPassword}
                onChange={(event) =>
                  setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))
                }
                helperText="Use at least 6 characters."
              />
              <div className="flex justify-end">
                <Button type="submit" loading={changingPassword}>
                  Update password
                </Button>
              </div>
            </form>
          </Card>
        </div>
      ) : (
        <section id="orders-panel" role="tabpanel" aria-label="Order history" className="space-y-4">
          {ordersError && (
            <div role="alert" className="rounded-xl bg-status-red-bg p-3 text-sm text-status-red">
              {ordersError}
            </div>
          )}
          {ordersLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
            </div>
          ) : orders.length ? (
            <ul className="space-y-3">
              {orders.map((order) => (
                <li key={order._id}>
                  <Card padding="sm" className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs font-semibold text-brand-navy">
                          Order #{String(order._id).slice(-8).toUpperCase()}
                        </p>
                        <p className="text-xs text-ink-muted">{formatDate(order.createdAt)}</p>
                      </div>
                      <Badge tone={STATUS_TONES[order.orderStatus] || 'neutral'} dot>
                        {order.orderStatus}
                      </Badge>
                    </div>
                    <div className="flex flex-col gap-3 border-t border-surface-border pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm text-ink-muted">
                        {order.items.map((item) => `${item.name} × ${item.quantity}`).join(', ')}
                      </p>
                      <div className="flex shrink-0 items-center justify-between gap-3">
                        <span className="font-semibold text-brand-navy">{formatCurrency(order.totalAmount)}</span>
                        <Link
                          to={`/student/orders/${order._id}`}
                          className="inline-flex items-center justify-center rounded-lg border border-surface-border-strong bg-white px-3 py-1.5 text-xs font-semibold text-brand-navy transition-colors hover:bg-brand-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2"
                        >
                          Track
                        </Link>
                      </div>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No orders yet"
              description="Your campus store orders will appear here."
            />
          )}
        </section>
      )}
    </div>
  );
}
