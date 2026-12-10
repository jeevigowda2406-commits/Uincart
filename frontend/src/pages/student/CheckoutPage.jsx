import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Store } from 'lucide-react';
import { Button, Card, EmptyState, Modal, Skeleton } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { cartService } from '../../services/cartService';

function getErrorMessage(error) {
  return error.response?.data?.message || 'Unable to place your order. Please try again.';
}

export function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [] });
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    cartService
      .getCart()
      .then((result) => {
        if (active) setCart(result);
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

  async function placeOrder() {
    setPlacingOrder(true);
    setError('');
    try {
      setOrder(await cartService.checkout());
      setCart({ items: [] });
    } catch (checkoutError) {
      setError(getErrorMessage(checkoutError));
    } finally {
      setPlacingOrder(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!order && cart.items.length === 0) {
    return (
      <div className="space-y-4">
        {error && (
          <div role="alert" className="flex flex-col gap-3 rounded-xl bg-status-red-bg p-4 text-sm text-status-red sm:flex-row sm:items-center sm:justify-between">
            <span>{error}</span>
            <Button size="sm" variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
              Retry
            </Button>
          </div>
        )}
        <EmptyState
          title={error ? 'Unable to load your cart' : 'Nothing to check out'}
          description={
            error
              ? 'Check your connection and retry, or return to your cart.'
              : 'Add available campus-store products to your cart first.'
          }
          action={
            <Button as={Link} to="/student/cart">Back to Cart</Button>
          }
        />
      </div>
    );
  }

  const hasUnavailableItems = cart.items.some(
    (item) =>
      !item.product ||
      item.quantity >
        (item.product.availableQuantity ??
          Math.max(0, item.product.stockQuantity - item.product.reservedQuantity))
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-brand-navy">Counter Pickup Checkout</h1>
        <p className="text-sm text-ink-muted">
          Review your items. Payment is made at the college store counter.
        </p>
      </div>

      {error && <p role="alert" className="rounded-xl bg-status-red-bg p-3 text-sm text-status-red">{error}</p>}

      <Card className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-lavender text-brand-accent">
            <Store className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-semibold text-brand-navy">College Store Collection Counter</h2>
            <p className="text-sm text-ink-muted">
              Collect your packed order in person using its pickup code. No home delivery.
            </p>
          </div>
        </div>
        <div className="grid gap-3 rounded-xl bg-surface-muted p-4 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Student</p>
            <p className="mt-1 text-sm font-semibold text-brand-navy">{user?.name || 'Student'}</p>
            <p className="font-mono text-xs text-ink-muted">{user?.usn || ''}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Payment</p>
            <p className="mt-1 text-sm font-semibold text-brand-navy">Pay at Counter</p>
            <p className="text-xs text-ink-muted">Cash or UPI at collection</p>
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-display text-lg font-bold text-brand-navy">Order Items</h2>
        {cart.items.map((item) => (
          <div
            key={item.product?._id || item.productId || item._id}
            className="flex items-center justify-between gap-4 border-b border-surface-border pb-3 last:border-0 last:pb-0"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-brand-navy">
                {item.product?.name || 'Unavailable product'}
              </p>
              <p className="text-xs text-ink-muted">Quantity: {item.quantity}</p>
            </div>
            <span className="shrink-0 text-sm font-semibold text-brand-navy">
              {item.product
                ? `₹${(item.product.price * item.quantity).toLocaleString('en-IN')}`
                : 'Unavailable'}
            </span>
          </div>
        ))}
        <div className="flex justify-between border-t border-surface-border pt-4 text-base font-bold text-brand-navy">
          <span>Total at counter</span>
          <span>
            ₹
            {cart.items
              .reduce(
                (total, item) => total + (item.product ? item.product.price * item.quantity : 0),
                0
              )
              .toLocaleString('en-IN')}
          </span>
        </div>
        {hasUnavailableItems && (
          <p role="alert" className="text-sm text-status-red">
            Some quantities exceed current stock or include unavailable products. Update your cart
            before placing this order.
          </p>
        )}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <Button variant="secondary" onClick={() => navigate('/student/cart')}>
            Back to Cart
          </Button>
          <Button
            loading={placingOrder}
            disabled={hasUnavailableItems || placingOrder}
            onClick={placeOrder}
          >
            Place Order
          </Button>
        </div>
      </Card>

      <Modal
        isOpen={Boolean(order)}
        onClose={() => navigate('/student/products')}
        title="Order placed"
        subtitle="Ready for warehouse processing"
      >
        <div className="space-y-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-status-green-bg text-status-green">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <p className="text-sm text-ink-muted">
            Your items are reserved. Keep this pickup code and collect your order at the college
            store counter. Pay when you collect.
          </p>
          <div className="rounded-xl bg-brand-lavender p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Order ID</p>
            <p className="mt-1 break-all font-mono text-sm font-bold text-brand-navy">{order?._id}</p>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Pickup Code
            </p>
            <p className="mt-1 font-mono text-2xl font-extrabold tracking-widest text-brand-accent">
              {order?.pickupCode}
            </p>
          </div>
          <p className="text-sm font-semibold text-brand-navy">
            Total due at counter: ₹{Number(order?.totalAmount || 0).toLocaleString('en-IN')}
          </p>
          <Button className="w-full" onClick={() => navigate('/student/products')}>
            Continue Shopping
          </Button>
        </div>
      </Modal>
    </div>
  );
}
