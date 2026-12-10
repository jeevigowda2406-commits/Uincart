import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { SafeImage } from '../../components/shared/SafeImage';
import { Badge, Button, Card, EmptyState, Skeleton } from '../../components/ui';
import { cartService } from '../../services/cartService';

function getErrorMessage(error) {
  return error.response?.data?.message || 'Unable to update your cart. Please try again.';
}

function getAvailable(product) {
  return product?.availableQuantity ??
    Math.max(0, (product?.stockQuantity ?? 0) - (product?.reservedQuantity ?? 0));
}

export function CartPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState({ items: [] });
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');
  const [error, setError] = useState('');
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

  const items = cart.items || [];
  const subtotal = useMemo(
    () =>
      items.reduce(
        (total, item) => total + (item.product ? item.product.price * item.quantity : 0),
        0
      ),
    [items]
  );
  const hasUnavailableItems = items.some(
    (item) => !item.product || item.quantity > getAvailable(item.product)
  );

  async function updateQuantity(item, quantity) {
    setUpdatingId(item.product?._id || item._id);
    setError('');
    try {
      setCart(await cartService.updateItem(item.product._id, quantity));
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    } finally {
      setUpdatingId('');
    }
  }

  async function removeItem(item) {
    const productId = item.product?._id || item.product;
    setUpdatingId(productId || item.productId || item._id);
    setError('');
    try {
      setCart(await cartService.removeItem(productId || item.productId));
    } catch (removeError) {
      setError(getErrorMessage(removeError));
    } finally {
      setUpdatingId('');
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-36" />
        <Skeleton className="h-36" />
      </div>
    );
  }

  if (items.length === 0) {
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
          icon={ShoppingBag}
          title={error ? 'Unable to load your cart' : 'Your cart is empty'}
          description={
            error
              ? 'Check your connection and retry, or browse the campus store.'
              : 'Browse the campus store and add items for counter pickup.'
          }
          action={
            <Button as={Link} to="/student/products">Browse Products</Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-brand-navy">Your Cart</h1>
        <p className="text-sm text-ink-muted">
          Items are reserved only after you place your order. Collect and pay at the college counter.
        </p>
      </div>

      {error && <p role="alert" className="text-sm font-medium text-status-red">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {items.map((item) => {
            const product = item.product;
            const available = getAvailable(product);
            const key = product?._id || item.productId || item._id;
            const isUpdating = updatingId === key;
            return (
              <Card key={key} padding="sm" className="flex flex-col gap-4 sm:flex-row sm:items-center">
                {product ? (
                  <SafeImage
                    src={product.image}
                    alt={`${product.name} product image`}
                    width={80}
                    height={80}
                    className="h-20 w-20 shrink-0 rounded-xl bg-surface-muted object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-xs text-ink-muted">
                    Unavailable
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-semibold text-brand-navy">
                    {product?.name || 'Unavailable product'}
                  </h2>
                  {product ? (
                    <>
                      <p className="mt-1 text-sm font-semibold text-ink-body">
                        ₹{Number(product.price).toLocaleString('en-IN')} each
                      </p>
                      <div className="mt-2">
                        {available === 0 ? (
                          <Badge tone="red">Out of stock</Badge>
                        ) : item.quantity > available ? (
                          <Badge tone="amber">{available} currently available</Badge>
                        ) : (
                          <Badge tone="green">{available} available</Badge>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="mt-1 text-sm text-status-red">
                      This product is no longer available. Remove it to continue.
                    </p>
                  )}
                </div>

                {product && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Decrease ${product.name} quantity`}
                      disabled={isUpdating || item.quantity <= 1}
                      onClick={() => updateQuantity(item, item.quantity - 1)}
                      className="flex h-11 w-11 items-center justify-center rounded-lg border border-surface-border text-brand-navy hover:bg-brand-lavender disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="w-7 text-center font-mono text-sm font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Increase ${product.name} quantity`}
                      disabled={isUpdating || item.quantity >= available}
                      onClick={() => updateQuantity(item, item.quantity + 1)}
                      className="flex h-11 w-11 items-center justify-center rounded-lg border border-surface-border text-brand-navy hover:bg-brand-lavender disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  {product && (
                    <span className="min-w-20 text-right font-semibold text-brand-navy">
                      ₹{(product.price * item.quantity).toLocaleString('en-IN')}
                    </span>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="min-h-11"
                    aria-label={`Remove ${product?.name || 'unavailable product'}`}
                    loading={isUpdating}
                    onClick={() => removeItem(item)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span className="sm:hidden">Remove</span>
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>

        <Card className="h-fit space-y-4">
          <h2 className="font-display text-lg font-bold text-brand-navy">Order Summary</h2>
          <div className="flex justify-between text-sm text-ink-muted">
            <span>Subtotal</span>
            <span className="font-semibold text-ink-body">₹{subtotal.toLocaleString('en-IN')}</span>
          </div>
          <div className="border-t border-surface-border pt-4">
            <p className="text-xs leading-relaxed text-ink-muted">
              Pay at the college store counter when collecting your order. Home delivery and online
              payment are not available.
            </p>
          </div>
          <Button
            className="min-h-11 w-full"
            disabled={hasUnavailableItems || Boolean(updatingId)}
            onClick={() => navigate('/student/checkout')}
          >
            Proceed to Checkout
          </Button>
          {hasUnavailableItems && (
            <p className="text-xs text-status-red">
              Adjust quantities to available stock or remove unavailable items before checkout.
            </p>
          )}
          <Link
            to="/student/products"
            className="block text-center text-sm font-semibold text-brand-accent hover:text-brand-navy"
          >
            Continue shopping
          </Link>
        </Card>
      </div>
    </div>
  );
}
