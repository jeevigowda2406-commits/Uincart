import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Badge, Card } from '../ui';
import { SafeImage } from './SafeImage';

const STATUS_TONE = {
  'In Stock': 'green',
  'Low Stock': 'amber',
  'Out of Stock': 'red',
};

export function ProductCard({ product }) {
  const available =
    product.availableQuantity ??
    Math.max(0, (product.stockQuantity ?? 0) - (product.reservedQuantity ?? 0));
  const status =
    product.stockStatus ||
    (available <= 0 ? 'Out of Stock' : available <= 10 ? 'Low Stock' : 'In Stock');

  return (
    <Card hover padding="sm" className="flex flex-col justify-between gap-3 h-full">
      <Link to={`/student/products/${product._id}`} className="group flex flex-col gap-2.5">
        <div className="overflow-hidden rounded-xl bg-surface-muted aspect-[4/3]">
          <SafeImage
            src={product.image}
            alt={product.name}
            width={400}
            height={300}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-semibold text-brand-accent truncate">
            {product.category?.name || 'Campus Store'}
          </span>
          <Badge tone={STATUS_TONE[status] || 'neutral'}>{status}</Badge>
        </div>

        <h3 className="font-display text-sm sm:text-base font-bold text-brand-navy line-clamp-2 group-hover:text-brand-accent transition-colors">
          {product.name}
        </h3>

        <p className="text-xs text-ink-muted line-clamp-1">
          {available > 0 ? `${available} available for counter pickup` : 'Currently out of stock'}
        </p>
      </Link>

      <div className="flex items-center justify-between border-t border-surface-border pt-3">
        <span className="font-display text-base sm:text-lg font-bold text-brand-navy tabular-nums">
          ₹{Number(product.price).toLocaleString('en-IN')}
        </span>
        <Link
          to={`/student/products/${product._id}`}
          className="inline-flex items-center gap-1 rounded-lg bg-brand-lavender px-3 py-1.5 text-xs font-semibold text-brand-navy hover:bg-brand-accent hover:text-white transition-colors"
        >
          View
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}
