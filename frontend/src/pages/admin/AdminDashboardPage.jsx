import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Boxes,
  ClipboardList,
  PackageCheck,
  Package,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState, Skeleton } from '../../components/ui';
import { adminService } from '../../services/adminService';

const STATUS_COLORS = {
  Placed: '#1D4ED8',
  Accepted: '#4D41DF',
  Packing: '#B45309',
  Ready: '#6D28D9',
  Collected: '#15803D',
  Cancelled: '#BA1A1A',
  Rejected: '#7F1D1D',
};

const SUMMARY_CARDS = [
  { key: 'totalOrders', label: 'Total Orders', icon: ClipboardList, tone: 'bg-brand-lavender text-brand-accent' },
  { key: 'pendingOrders', label: 'Pending Orders', icon: AlertTriangle, tone: 'bg-status-amber-bg text-status-amber' },
  { key: 'packingOrders', label: 'Packing', icon: PackageCheck, tone: 'bg-status-blue-bg text-status-blue' },
  { key: 'readyForPickup', label: 'Ready for Pickup', icon: PackageCheck, tone: 'bg-status-purple-bg text-status-purple' },
  { key: 'collectedOrders', label: 'Collected Orders', icon: ShoppingBag, tone: 'bg-status-green-bg text-status-green' },
  { key: 'totalStudents', label: 'Students', icon: Users, tone: 'bg-status-blue-bg text-status-blue' },
  { key: 'totalProducts', label: 'Products', icon: Package, tone: 'bg-brand-lavender text-brand-accent' },
  { key: 'lowStockItems', label: 'Low Stock Items', icon: Boxes, tone: 'bg-status-red-bg text-status-red' },
];

const STATUS_TONES = {
  Placed: 'blue',
  Accepted: 'blue',
  Packing: 'amber',
  Ready: 'purple',
  Collected: 'green',
  Cancelled: 'red',
  Rejected: 'red',
};

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN')}`;
}

function formatDate(value) {
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function ChartTooltip({ active, payload, label, currency = false }) {
  if (!active || !payload?.length) return null;
  const value = payload[0].value;
  return (
    <div className="rounded-xl border border-surface-border bg-white px-3 py-2 text-xs shadow-lift">
      <p className="font-semibold text-brand-navy">{label}</p>
      <p className="mt-1 text-ink-muted">{currency ? formatCurrency(value) : value}</p>
    </div>
  );
}

export function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    adminService
      .getStats()
      .then((result) => {
        if (active) setStats(result);
      })
      .catch((loadError) => {
        if (active) {
          setError(
            loadError.response?.data?.message ||
              'Unable to load warehouse analytics. Please retry.'
          );
        }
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
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {SUMMARY_CARDS.map((card) => <Skeleton key={card.key} className="h-28" />)}
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="space-y-4">
        {error && <p role="alert" className="rounded-xl bg-status-red-bg p-4 text-sm text-status-red">{error}</p>}
        <EmptyState
          title="Dashboard unavailable"
          description="The warehouse summary could not be loaded."
          action={<Button onClick={() => setReloadKey((key) => key + 1)}>Retry</Button>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-brand-navy">Warehouse Dashboard</h1>
          <p className="text-sm text-ink-muted">
            Order activity, collected sales, and inventory that needs attention.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setReloadKey((key) => key + 1)}
        >
          Refresh dashboard
        </Button>
      </div>

      {error && <p role="alert" className="rounded-xl bg-status-red-bg p-3 text-sm text-status-red">{error}</p>}

      <section aria-label="Warehouse summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {SUMMARY_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.key} padding="sm" className="flex items-center gap-4">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${card.tone}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-medium text-ink-muted">{card.label}</p>
                <p className="font-display text-2xl font-bold text-brand-navy">
                  {Number(stats.summary[card.key] || 0).toLocaleString('en-IN')}
                </p>
              </div>
            </Card>
          );
        })}
      </section>

      <section aria-label="Warehouse analytics" className="grid gap-4 xl:grid-cols-2">
        <Card className="min-w-0">
          <h2 className="font-display text-base font-bold text-brand-navy">Orders by Status</h2>
          <p className="mb-4 text-xs text-ink-muted">Current order counts by fulfillment state.</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.ordersByStatus.filter((entry) => entry.count > 0)}
                  dataKey="count"
                  nameKey="status"
                  innerRadius={58}
                  outerRadius={100}
                  paddingAngle={2}
                >
                  {stats.ordersByStatus.filter((entry) => entry.count > 0).map((entry) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {stats.ordersByStatus.map((entry) => (
              <span key={entry.status} className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[entry.status] }} />
                {entry.status} <span className="font-semibold text-brand-navy">{entry.count}</span>
              </span>
            ))}
          </div>
        </Card>

        <Card className="min-w-0">
          <h2 className="font-display text-base font-bold text-brand-navy">Most Ordered Products</h2>
          <p className="mb-4 text-xs text-ink-muted">Units ordered, excluding cancelled and rejected orders.</p>
          {stats.mostOrderedProducts.length ? (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.mostOrderedProducts} layout="vertical" margin={{ left: 12, right: 12 }}>
                  <CartesianGrid stroke="#E2E1ED" strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#45464F' }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={125}
                    tick={{ fontSize: 11, fill: '#45464F' }}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="quantity" name="Units ordered" fill="#6C63FF" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No product orders yet" description="Ordered products will appear here." />
          )}
        </Card>

        <Card className="min-w-0 xl:col-span-2">
          <h2 className="font-display text-base font-bold text-brand-navy">Sales Summary</h2>
          <p className="mb-4 text-xs text-ink-muted">Collected orders only · last 7 days · INR.</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.salesSummary} margin={{ left: 8, right: 16, top: 8 }}>
                <CartesianGrid stroke="#E2E1ED" strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(value) => value.slice(5)}
                  tick={{ fontSize: 11, fill: '#45464F' }}
                />
                <YAxis
                  tickFormatter={(value) => `₹${value}`}
                  tick={{ fontSize: 11, fill: '#45464F' }}
                  width={72}
                />
                <Tooltip content={<ChartTooltip currency />} />
                <Line
                  type="monotone"
                  dataKey="amount"
                  name="Collected sales"
                  stroke="#15803D"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#15803D' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <Card className="min-w-0">
          <h2 className="font-display text-base font-bold text-brand-navy">Recent Orders</h2>
          <div className="mt-4 divide-y divide-surface-border">
            {stats.recentOrders.length ? stats.recentOrders.map((order) => (
              <div key={order._id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-brand-navy">
                    #{String(order._id).slice(-8).toUpperCase()}
                  </p>
                  <p className="mt-1 truncate text-sm font-medium text-brand-navy">
                    {order.userId?.name || 'Student account'} · {order.userId?.usn || '—'}
                  </p>
                  <p className="text-xs text-ink-muted">{formatDate(order.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={STATUS_TONES[order.orderStatus] || 'neutral'}>{order.orderStatus}</Badge>
                  <span className="text-sm font-semibold text-brand-navy">
                    {formatCurrency(order.totalAmount)}
                  </span>
                </div>
              </div>
            )) : <p className="py-6 text-sm text-ink-muted">No orders have been placed yet.</p>}
          </div>
        </Card>

        <Card className="min-w-0">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-brand-navy">Low-Stock Inventory</h2>
              <p className="text-xs text-ink-muted">
                Active products with {stats.lowStockThreshold} or fewer available units.
              </p>
            </div>
            <AlertTriangle className="h-5 w-5 text-status-amber" aria-hidden="true" />
          </div>
          <div className="mt-4 divide-y divide-surface-border">
            {stats.lowStockProducts.length ? stats.lowStockProducts.map((product) => (
              <div key={product._id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-brand-navy">{product.name}</p>
                  <p className="text-xs text-ink-muted">{product.reservedQuantity} reserved</p>
                </div>
                <Badge tone={product.availableQuantity === 0 ? 'red' : 'amber'}>
                  {product.availableQuantity} available
                </Badge>
              </div>
            )) : <p className="py-6 text-sm text-ink-muted">No active products are low on stock.</p>}
          </div>
        </Card>
      </section>
    </div>
  );
}
