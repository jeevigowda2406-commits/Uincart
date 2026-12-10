import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Ban, CheckCircle2 } from 'lucide-react';
import { Badge, Button, Card, ConfirmDialog, EmptyState, Skeleton, Stepper } from '../../components/ui';
import { orderService } from '../../services/orderService';

const ORDER_STEPS = [
  { label: 'Placed', description: 'Order received' },
  { label: 'Accepted', description: 'Warehouse confirmed' },
  { label: 'Packing', description: 'Items being packed' },
  { label: 'Ready', description: 'Collect at campus counter' },
  { label: 'Collected', description: 'Handed over in person' },
];

const STEP_INDEX = {
  Placed: 0,
  Accepted: 1,
  Packing: 2,
  Ready: 3,
  Collected: 4,
};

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
  return error.response?.data?.message || 'Unable to load this order. Please try again.';
}

export function OrderTrackingPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    orderService
      .getMyOrder(id)
      .then((result) => {
        if (active) setOrder(result);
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
  }, [id]);

  async function cancelOrder() {
    setCancelling(true);
    setError('');
    try {
      setOrder(await orderService.cancelMyOrder(id));
      setConfirmCancel(false);
    } catch (cancelError) {
      setError(getErrorMessage(cancelError));
    } finally {
      setCancelling(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-40" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="space-y-4">
        {error && <p role="alert" className="rounded-xl bg-status-red-bg p-4 text-sm text-status-red">{error}</p>}
        <EmptyState
          title="Order not found"
          description="This order may not belong to your account."
          action={
            <Button as={Link} to="/student/orders" variant="secondary">Back to My Orders</Button>
          }
        />
      </div>
    );
  }

  const isTerminal = ['Cancelled', 'Rejected'].includes(order.orderStatus);
  const canCancel = ['Placed', 'Accepted'].includes(order.orderStatus);

  return (
    <div className="space-y-6">
      <Link
        to="/student/orders"
        className="inline-flex items-center gap-2 text-sm font-semibold text-ink-muted hover:text-brand-navy"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to My Orders
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-brand-navy">Order Tracking</h1>
          <p className="mt-1 font-mono text-xs text-ink-muted">Order #{order._id}</p>
        </div>
        <Badge tone={STATUS_TONE[order.orderStatus] || 'neutral'} dot>
          {order.orderStatus}
        </Badge>
      </div>

      {error && <p role="alert" className="rounded-xl bg-status-red-bg p-3 text-sm text-status-red">{error}</p>}

      {isTerminal ? (
        <Card className="flex items-start gap-3 border-status-red/20 bg-status-red-bg/40">
          <Ban className="mt-0.5 h-5 w-5 shrink-0 text-status-red" aria-hidden="true" />
          <div>
            <h2 className="font-semibold text-status-red">
              Order {order.orderStatus.toLowerCase()}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {order.orderStatus === 'Cancelled'
                ? 'This order was cancelled and its reserved stock has been released.'
                : 'The warehouse rejected this order and its reserved stock has been released.'}
            </p>
          </div>
        </Card>
      ) : (
        <Card className="space-y-4">
          <h2 className="font-display text-lg font-bold text-brand-navy">Warehouse Progress</h2>
          <Stepper steps={ORDER_STEPS} currentStep={STEP_INDEX[order.orderStatus] ?? 0} />
          <p className="text-sm text-ink-muted">
            Pick up in person at the college store. Payment is due at the counter; home delivery and
            online payment are not available.
          </p>
        </Card>
      )}

      {order.pickupCode && !isTerminal && (
        <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Pickup Code</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tracking-widest text-brand-accent">
              {order.pickupCode}
            </p>
          </div>
          <p className="max-w-sm text-sm text-ink-muted">
            Keep this code for collection at the college store counter. Pay when you pick up.
          </p>
        </Card>
      )}

      <Card className="space-y-4">
        <h2 className="font-display text-lg font-bold text-brand-navy">Items in this Order</h2>
        {order.items.map((item, index) => (
          <div
            key={`${item.product}-${index}`}
            className="flex items-center justify-between gap-4 border-b border-surface-border pb-3 last:border-0 last:pb-0"
          >
            <div>
              <p className="text-sm font-semibold text-brand-navy">{item.name}</p>
              <p className="text-xs text-ink-muted">
                {item.quantity} × ₹{Number(item.priceAtOrder).toLocaleString('en-IN')}
              </p>
            </div>
            <p className="shrink-0 text-sm font-semibold text-brand-navy">
              ₹{(item.quantity * item.priceAtOrder).toLocaleString('en-IN')}
            </p>
          </div>
        ))}
        <div className="flex justify-between border-t border-surface-border pt-3 font-bold text-brand-navy">
          <span>Total · Pay at Counter</span>
          <span>₹{Number(order.totalAmount).toLocaleString('en-IN')}</span>
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-display text-lg font-bold text-brand-navy">Status History</h2>
        {order.statusHistory.map((entry, index) => (
          <div key={`${entry.status}-${entry.at}-${index}`} className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent" aria-hidden="true" />
            <div className="flex flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold text-brand-navy">
                {entry.status}
                {entry.by?.name ? ` · ${entry.by.name}` : ''}
              </p>
              <p className="text-xs text-ink-muted">{formatDate(entry.at)}</p>
            </div>
          </div>
        ))}
      </Card>

      {canCancel && (
        <div className="flex justify-end">
          <Button variant="danger" onClick={() => setConfirmCancel(true)}>
            Cancel Order
          </Button>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmCancel}
        onClose={() => !cancelling && setConfirmCancel(false)}
        onConfirm={cancelOrder}
        loading={cancelling}
        title="Cancel this order?"
        description="The order will stop processing and its reserved stock will be released."
        confirmLabel="Cancel Order"
      />
    </div>
  );
}
