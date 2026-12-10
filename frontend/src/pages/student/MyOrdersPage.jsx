import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, PackageCheck } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Skeleton } from '../../components/ui';
import { orderService } from '../../services/orderService';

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
  return error.response?.data?.message || 'Unable to load your orders. Please try again.';
}

export function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    orderService
      .getMyOrders()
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
  }, [reloadKey]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-36" />
        <Skeleton className="h-36" />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="space-y-4">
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
        <EmptyState
          icon={PackageCheck}
          title={error ? 'Unable to load orders' : 'No orders yet'}
          description={
            error
              ? 'Check your connection and retry.'
              : 'Your campus store orders and their pickup progress will appear here.'
          }
          action={
            error ? null : (
              <Link to="/student/products">
                <Button>Browse Products</Button>
              </Link>
            )
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-brand-navy">My Orders</h1>
        <p className="text-sm text-ink-muted">
          Track warehouse progress and collect each order at the college counter.
        </p>
      </div>
      {error && <p role="alert" className="text-sm font-medium text-status-red">{error}</p>}

      <div className="space-y-3">
        {orders.map((order) => (
          <Card key={order._id} padding="sm" className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="font-mono text-xs text-ink-muted">Order #{order._id}</p>
                <p className="mt-1 text-xs text-ink-muted">{formatDate(order.createdAt)}</p>
              </div>
              <Badge tone={STATUS_TONE[order.orderStatus] || 'neutral'} dot>
                {order.orderStatus}
              </Badge>
            </div>

            <div className="flex flex-col gap-3 border-y border-surface-border py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-brand-navy">
                  {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
                </p>
                <p className="mt-1 truncate text-xs text-ink-muted">
                  {order.items.map((item) => `${item.name} × ${item.quantity}`).join(', ')}
                </p>
              </div>
              <p className="shrink-0 font-display text-lg font-bold text-brand-navy">
                ₹{Number(order.totalAmount).toLocaleString('en-IN')}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-ink-muted">
                {order.orderStatus === 'Cancelled' || order.orderStatus === 'Rejected'
                  ? 'This order will not be packed.'
                  : 'Pay at the counter when you collect. No home delivery.'}
              </p>
              <Link to={`/student/orders/${order._id}`}>
                <Button size="sm" variant="secondary">
                  Track Order
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
