import { useEffect, useState } from 'react';
import { Eye, Search, UserRound } from 'lucide-react';
import { SafeImage } from '../../components/shared/SafeImage';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Drawer,
  EmptyState,
  Input,
  Skeleton,
  Table,
} from '../../components/ui';
import { adminService } from '../../services/adminService';

function getErrorMessage(error) {
  return error.response?.data?.message || 'Unable to complete the student action. Please retry.';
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

const STATUS_TONES = {
  Placed: 'blue',
  Accepted: 'blue',
  Packing: 'amber',
  Ready: 'purple',
  Collected: 'green',
  Cancelled: 'red',
  Rejected: 'red',
};

export function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [statusTarget, setStatusTarget] = useState(null);
  const [savingStatus, setSavingStatus] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userOrders, setUserOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [drawerError, setDrawerError] = useState('');

  useEffect(() => {
    let active = true;
    const timerId = window.setTimeout(() => {
      setLoading(true);
      setError('');
      adminService
        .getUsers(query.trim())
        .then((result) => {
          if (active) setUsers(result);
        })
        .catch((loadError) => {
          if (active) setError(getErrorMessage(loadError));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timerId);
    };
  }, [query, reloadKey]);

  async function changeStatus() {
    if (!statusTarget) return;
    setSavingStatus(true);
    setError('');
    try {
      const updatedUser = await adminService.setUserActive(
        statusTarget._id,
        !statusTarget.isActive
      );
      setUsers((current) =>
        current.map((user) => (user._id === updatedUser._id ? updatedUser : user))
      );
      setStatusTarget(null);
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    } finally {
      setSavingStatus(false);
    }
  }

  async function openUserHistory(user) {
    setSelectedUser(user);
    setUserOrders([]);
    setDrawerError('');
    setLoadingOrders(true);
    try {
      setUserOrders(await adminService.getUserOrders(user._id));
    } catch (loadError) {
      setDrawerError(getErrorMessage(loadError));
    } finally {
      setLoadingOrders(false);
    }
  }

  const columns = [
    {
      key: 'student',
      header: 'Student',
      render: (user) => (
        <div className="flex items-center gap-3">
          {user.profileImage ? (
            <SafeImage
              src={user.profileImage}
              alt={`${user.name} profile`}
              width={40}
              height={40}
              purpose="profile"
              className="h-10 w-10 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-lavender text-brand-accent">
              <UserRound className="h-5 w-5" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-semibold text-brand-navy">{user.name}</p>
            <p className="font-mono text-xs text-ink-muted">{user.usn}</p>
          </div>
        </div>
      ),
    },
    { key: 'email', header: 'Email' },
    {
      key: 'status',
      header: 'Status',
      render: (user) => (
        <Badge tone={user.isActive ? 'green' : 'red'} dot>
          {user.isActive ? 'Active' : 'Deactivated'}
        </Badge>
      ),
    },
    {
      key: 'history',
      header: 'Orders',
      render: (user) => (
        <Button size="sm" variant="secondary" onClick={() => openUserHistory(user)}>
          <Eye className="h-4 w-4" aria-hidden="true" />
          View history
        </Button>
      ),
    },
    {
      key: 'action',
      header: 'Account',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (user) => (
        <Button
          size="sm"
          variant={user.isActive ? 'danger' : 'secondary'}
          onClick={() => setStatusTarget(user)}
        >
          {user.isActive ? 'Deactivate' : 'Activate'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-brand-navy">User Management</h1>
        <p className="text-sm text-ink-muted">
          Search students by name or USN, review their order history, and manage account access.
        </p>
      </div>

      <Card padding="sm">
        <Input
          id="admin-user-search"
          leftIcon={Search}
          label="Find a student"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name or USN..."
        />
      </Card>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl bg-status-red-bg p-4 text-sm text-status-red sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <Button size="sm" variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <Skeleton className="h-72" />
      ) : (
        <Table
          columns={columns}
          data={users}
          emptyMessage={query ? 'No students match this name or USN.' : 'No students are registered yet.'}
        />
      )}

      <Drawer
        isOpen={Boolean(selectedUser)}
        onClose={() => {
          if (!loadingOrders) {
            setSelectedUser(null);
            setDrawerError('');
          }
        }}
        title={selectedUser ? `${selectedUser.name} · Order History` : 'Student Order History'}
        widthClass="max-w-2xl"
      >
        {selectedUser && (
          <div className="space-y-4">
            <div className="rounded-xl bg-brand-lavender p-4">
              <p className="font-semibold text-brand-navy">{selectedUser.name}</p>
              <p className="font-mono text-xs text-ink-muted">
                {selectedUser.usn} · {selectedUser.email}
              </p>
            </div>
            {drawerError && (
              <p role="alert" className="rounded-xl bg-status-red-bg p-3 text-sm text-status-red">
                {drawerError}
              </p>
            )}
            {loadingOrders ? (
              <div className="space-y-3">
                <Skeleton className="h-24" />
                <Skeleton className="h-24" />
              </div>
            ) : userOrders.length ? (
              <ul className="space-y-3">
                {userOrders.map((order) => (
                  <li key={order._id}>
                    <Card padding="sm" className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-mono text-xs font-semibold text-brand-navy">
                            #{String(order._id).slice(-8).toUpperCase()}
                          </p>
                          <p className="text-xs text-ink-muted">{formatDate(order.createdAt)}</p>
                        </div>
                        <Badge tone={STATUS_TONES[order.orderStatus] || 'neutral'}>
                          {order.orderStatus}
                        </Badge>
                      </div>
                      <p className="text-sm text-ink-muted">
                        {order.items.map((item) => `${item.name} × ${item.quantity}`).join(', ')}
                      </p>
                      <p className="text-right text-sm font-bold text-brand-navy">
                        {formatCurrency(order.totalAmount)}
                      </p>
                    </Card>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title="No orders yet"
                description="This student's orders will appear here."
              />
            )}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        isOpen={Boolean(statusTarget)}
        onClose={() => !savingStatus && setStatusTarget(null)}
        onConfirm={changeStatus}
        loading={savingStatus}
        title={statusTarget?.isActive ? 'Deactivate this student?' : 'Activate this student?'}
        description={
          statusTarget?.isActive
            ? 'The student will be signed out on their next API request and cannot sign in until reactivated.'
            : 'The student will be able to sign in and use their account again.'
        }
        confirmLabel={statusTarget?.isActive ? 'Deactivate Account' : 'Activate Account'}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
      />
    </div>
  );
}
