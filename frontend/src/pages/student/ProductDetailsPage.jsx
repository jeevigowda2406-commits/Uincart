import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Info, Minus, Plus, ShoppingCart } from 'lucide-react';
import { ProductCard } from '../../components/shared/ProductCard';
import { SafeImage } from '../../components/shared/SafeImage';
import { Badge, Button, Card, EmptyState, Skeleton, Toast } from '../../components/ui';
import { catalogService } from '../../services/catalogService';
import { cartService } from '../../services/cartService';
import { useAuth } from '../../hooks/useAuth';

const STATUS_TONE = {
  'In Stock': 'green',
  'Low Stock': 'amber',
  'Out of Stock': 'red',
};

export function ProductDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState('');
  const [addingToCart, setAddingToCart] = useState(false);

  async function handleAddToCart() {
    setAddingToCart(true);
    setToastMsg('');
    try {
      await cartService.addItem(product._id, qty);
      setToastMsg(`Added ${qty} × ${product.name} to your cart.`);
    } catch (error) {
      setToastMsg(error.response?.data?.message || 'Unable to add this item to your cart.');
    } finally {
      setAddingToCart(false);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setQty(1);
    catalogService
      .getProductById(id)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setRelated(res.relatedProducts || []);
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-40" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <EmptyState
        title="Product not found"
        description="This item may have been deactivated or removed from the campus warehouse."
        action={
          <Link to="/student/products">
            <Button variant="secondary">Back to Catalog</Button>
          </Link>
        }
      />
    );
  }

  const available =
    product.availableQuantity ??
    Math.max(0, (product.stockQuantity ?? 0) - (product.reservedQuantity ?? 0));
  const status =
    product.stockStatus ||
    (available <= 0 ? 'Out of Stock' : available <= 10 ? 'Low Stock' : 'In Stock');

  return (
    <div className="space-y-10">
      <Link
        to="/student/products"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-brand-navy"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Catalog
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <Card padding="sm" className="overflow-hidden">
          <SafeImage
            src={product.image}
            alt={`${product.name} product image`}
            width={800}
            height={600}
            className="w-full aspect-[4/3] rounded-xl object-cover bg-surface-muted"
          />
        </Card>

        <Card padding="lg" className="space-y-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <Badge tone="lavender">{product.category?.name || 'Campus Store'}</Badge>
            <Badge tone={STATUS_TONE[status] || 'neutral'} dot>
              {status} ({available} available)
            </Badge>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold text-brand-navy">
            {product.name}
          </h1>

          <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
            {product.description || 'Stocked directly inside your college warehouse.'}
          </p>

          <div className="border-y border-surface-border py-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-ink-muted block">Counter Price</span>
              <span className="font-display text-3xl font-extrabold text-brand-navy tabular-nums">
                ₹{Number(product.price).toLocaleString('en-IN')}
              </span>
            </div>

            {available > 0 && (
              <div className="flex items-center gap-2 rounded-xl border border-surface-border bg-surface-muted p-1">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-brand-navy hover:bg-brand-lavender"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="w-8 text-center font-mono text-sm font-bold text-brand-navy tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  disabled={qty >= available}
                  onClick={() => setQty((q) => Math.min(available, q + 1))}
                  aria-label="Increase quantity"
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-brand-navy hover:bg-brand-lavender disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <Button
            size="lg"
            className="w-full"
            disabled={available <= 0 || user?.role !== 'student'}
            loading={addingToCart}
            onClick={handleAddToCart}
          >
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            {available <= 0
              ? 'Out of Stock'
              : user?.role === 'student'
                ? 'Add to Cart for Counter Pickup'
                : 'Student account required'}
          </Button>

          <div className="flex items-start gap-2 rounded-xl bg-brand-lavender p-3.5 text-xs text-brand-navy">
            <Info className="h-4 w-4 shrink-0 text-brand-accent mt-0.5" aria-hidden="true" />
            <span>
              Pay at the College Store Collection Counter (Cash or UPI) when picking up with your
              unique pickup code. No home delivery.
            </span>
          </div>
        </Card>
      </div>

      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-brand-navy">Related Campus Items</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}

      <Toast
        message={toastMsg}
        type={toastMsg.startsWith('Added ') ? 'success' : 'error'}
        onClose={() => setToastMsg('')}
      />
    </div>
  );
}
