import { useEffect, useMemo, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Drawer,
  EmptyState,
  Input,
  Select,
  Skeleton,
  Table,
} from '../../components/ui';
import { orderService } from '../../services/orderService';

const ORDER_STATUSES = [
  'Placed',
  'Accepted',
  'Packing',
  'Ready',
  'Collected',
  'Cancelled',
  'Rejected',
];

const STATUS_TONE = {
  Placed: 'blue',
  Accepted: 'blue',
  Packing: 'amber',
  Ready: 'purple',
  Collected: 'green',
  Cancelled: 'red',
  Rejected: 'red',
};

function formatDate(value) {
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function getErrorMessage(error) {
  return error.response?.data?.message || 'Unable to complete the order action. Please retry.';
}

function checklistKey(item, index) {
  return `${item.product || item.name}-${index}`;
}

export function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [drawerError, setDrawerError] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);
  const [packingChecklist, setPackingChecklist] = useState({});
  const [confirmReject, setConfirmReject] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    orderService
      .getAdminOrders(statusFilter)
      .then((result) => {
        if (active) setOrders(result);
      })
      .catch((loadError) => {
        if (active) setError(getErrorMessage(loadError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, reloadKey]);

  const visibleOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return orders;
    return orders.filter((order) => {
      const student = order.userId || {};
      return [
        order._id,
        student.name,
        student.usn,
        ...order.items.map((item) => item.name),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [orders, search]);

  async function openOrder(orderId) {
    setSelectedOrder(null);
    setLoadingDetails(true);
    setDrawerError('');
    setPackingChecklist({});
    try {
      setSelectedOrder(await orderService.getAdminOrder(orderId));
    } catch (loadError) {
      setDrawerError(getErrorMessage(loadError));
    } finally {
      setLoadingDetails(false);
    }
  }

  async function updateStatus(status) {
    if (!selectedOrder) return;
    setSavingStatus(true);
    setDrawerError('');
    try {
      const updated = await orderService.updateAdminStatus(selectedOrder._id, status);
      setSelectedOrder(updated);
      setOrders((current) => {
        const orderExists = current.some((order) => order._id === updated._id);
        if (!orderExists) return current;
        if (statusFilter !== 'all' && updated.orderStatus !== statusFilter) {
          return current.filter((order) => order._id !== updated._id);
        }
        return current.map((order) => (order._id === updated._id ? updated : order));
      });
      setPackingChecklist({});
      setConfirmReject(false);
    } catch (updateError) {
      setDrawerError(getErrorMessage(updateError));
    } finally {
      setSavingStatus(false);
    }
  }

  const columns = [
    {
      key: 'id',
      header: 'Order',
      render: (order) => (
        <div>
          <p className="font-mono text-xs font-semibold text-brand-navy">
            #{String(order._id).slice(-8).toUpperCase()}
          </p>
          <p className="mt-1 text-xs text-ink-muted">{formatDate(order.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'student',
      header: 'Student',
      render: (order) => (
        <div>
          <p className="font-semibold text-brand-navy">{order.userId?.name || 'Student account'}</p>
          <p className="font-mono text-xs text-ink-muted">{order.userId?.usn || '—'}</p>
        </div>
      ),
    },
    {
      key: 'items',
      header: 'Items',
      render: (order) => `${order.items.length} ${order.items.length === 1 ? 'item' : 'items'}`,
    },
    {
      key: 'total',
      header: 'Total',
      render: (order) => `₹${Number(order.totalAmount).toLocaleString('en-IN')}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (order) => (
        <Badge tone={STATUS_TONE[order.orderStatus] || 'neutral'} dot>
          {order.orderStatus}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Details',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (order) => (
        <Button size="sm" variant="secondary" onClick={() => openOrder(order._id)}>
          <Eye className="h-4 w-4" aria-hidden="true" />
          View
        </Button>
      ),
    },
  ];

  const allItemsPacked = Boolean(
    selectedOrder?.items.length &&
      selectedOrder.items.every((item, index) => packingChecklist[checklistKey(item, index)])
  );

  function renderDrawerActions() {
    if (!selectedOrder) return null;
    if (selectedOrder.orderStatus === 'Placed') {
      return (
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="danger" disabled={savingStatus} onClick={() => setConfirmReject(true)}>
            Reject
          </Button>
          <Button loading={savingStatus} onClick={() => updateStatus('Accepted')}>
            Accept Order
          </Button>
        </div>
      );
    }
    if (selectedOrder.orderStatus === 'Accepted') {
      return (
        <div className="flex justify-end">
          <Button loading={savingStatus} onClick={() => updateStatus('Packing')}>
            Start Packing
          </Button>
        </div>
      );
    }
    if (selectedOrder.orderStatus === 'Packing') {
      return (
        <div className="space-y-2">
          <p className="text-right text-xs text-ink-muted">
            Check each item after packing to enable Ready for Pickup.
          </p>
          <div className="flex justify-end">
            <Button
              loading={savingStatus}
              disabled={!allItemsPacked}
              onClick={() => updateStatus('Ready')}
            >
              Mark Ready
            </Button>
          </div>
        </div>
      );
    }
    if (selectedOrder.orderStatus === 'Ready') {
      return (
        <p className="text-right text-sm text-ink-muted">
          Awaiting collection-counter verification.
        </p>
      );
    }
    return null;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-brand-navy">Order Management</h1>
        <p className="text-sm text-ink-muted">
          Review new orders and move accepted orders through packing to ready for pickup.
        </p>
      </div>

      <Card padding="sm">
        <div className="grid gap-3 md:grid-cols-2">
          <Input
            id="admin-order-search"
            leftIcon={Search}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search order ID, student, USN, or item..."
          />
          <Select
            id="admin-order-status-filter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            options={[
              { value: 'all', label: 'All order statuses' },
              ...ORDER_STATUSES.map((status) => ({ value: status, label: status })),
            ]}
          />
        </div>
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
          data={visibleOrders}
          emptyMessage="No orders match this status or search."
        />
      )}

      <Drawer
        isOpen={Boolean(selectedOrder) || loadingDetails || Boolean(drawerError)}
        onClose={() => {
          if (!savingStatus && !loadingDetails) {
            setSelectedOrder(null);
            setDrawerError('');
          }
        }}
        title={
          selectedOrder
            ? `Order #${String(selectedOrder._id).slice(-8).toUpperCase()}`
            : 'Order Details'
        }
        widthClass="max-w-xl"
        footer={renderDrawerActions()}
      >
        {loadingDetails ? (
          <div className="space-y-3">
            <Skeleton className="h-16" />
            <Skeleton className="h-40" />
          </div>
        ) : (
          <div className="space-y-6">
            {drawerError && (
              <p role="alert" className="rounded-xl bg-status-red-bg p-3 text-sm text-status-red">
                {drawerError}
              </p>
            )}
            {selectedOrder ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-brand-navy">
                      {selectedOrder.userId?.name || 'Student'}
                    </p>
                    <p className="font-mono text-xs text-ink-muted">
                      {selectedOrder.userId?.usn || ''}
                    </p>
                  </div>
                  <Badge tone={STATUS_TONE[selectedOrder.orderStatus] || 'neutral'} dot>
                    {selectedOrder.orderStatus}
                  </Badge>
                </div>

                <div>
                  <h3 className="mb-3 text-sm font-bold text-brand-navy">
                    Order Items & Packing Checklist
                  </h3>
                  <div className="space-y-2">
                    {selectedOrder.items.map((item, index) => {
                      const key = checklistKey(item, index);
                      return (
                        <label
                          key={key}
                          className="flex items-start gap-3 rounded-xl border border-surface-border p-3"
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(packingChecklist[key])}
                            disabled={selectedOrder.orderStatus !== 'Packing'}
                            onChange={(event) =>
                              setPackingChecklist((current) => ({
                                ...current,
                                [key]: event.target.checked,
                              }))
                            }
                            className="mt-0.5 rounded border-surface-border-strong text-brand-accent focus:ring-brand-accent"
                          />
                          <span className="flex-1 text-sm font-medium text-brand-navy">
                            {item.name}
                            <span className="ml-2 text-xs text-ink-muted">× {item.quantity}</span>
                          </span>
                          <span className="text-sm font-semibold text-brand-navy">
                            ₹{(item.priceAtOrder * item.quantity).toLocaleString('en-IN')}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-between border-t border-surface-border pt-4 text-sm font-bold text-brand-navy">
                  <span>Total · Pay at Counter</span>
                  <span>₹{Number(selectedOrder.totalAmount).toLocaleString('en-IN')}</span>
                </div>

                <div>
                  <h3 className="mb-3 text-sm font-bold text-brand-navy">Status History</h3>
                  <div className="space-y-3">
                    {selectedOrder.statusHistory.map((entry, index) => (
                      <div
                        key={`${entry.status}-${entry.at}-${index}`}
                        className="flex justify-between gap-3 text-xs"
                      >
                        <span className="font-semibold text-brand-navy">
                          {entry.status}
                          {entry.by?.name ? ` · ${entry.by.name}` : ''}
                        </span>
                        <time className="text-right text-ink-muted">{formatDate(entry.at)}</time>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-brand-lavender p-3 text-xs text-brand-navy">
                  Collection and pickup-code verification are completed at the college counter.
                </div>
              </div>
            ) : (
              <EmptyState title="Order details unavailable" description="Close and retry from the order list." />
            )}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        isOpen={confirmReject}
        onClose={() => !savingStatus && setConfirmReject(false)}
        onConfirm={() => updateStatus('Rejected')}
        loading={savingStatus}
        title="Reject this order?"
        description="The student will be notified in a later phase, and reserved inventory will be released now."
        confirmLabel="Reject Order"
      />
    </div>
  );
}
