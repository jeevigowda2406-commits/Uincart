import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Badge, Button, Card, Input, Select, Table } from '../../components/ui';
import { adminService } from '../../services/adminService';

function getErrorMessage(error) {
  return error.response?.data?.message || 'Unable to update stock. Please try again.';
}

function stockStatus(product) {
  const available = product.availableQuantity ?? 0;
  if (available <= 0) return { label: 'Out of Stock', tone: 'red' };
  if (product.stockStatus === 'Low Stock') return { label: 'Low Stock', tone: 'amber' };
  return { label: 'In Stock', tone: 'green' };
}

export function AdminInventoryPage() {
  const [products, setProducts] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [search, setSearch] = useState('');
  const [availability, setAvailability] = useState('all');
  const [savingId, setSavingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminService
      .getProducts()
      .then((result) => {
        if (active) setProducts(result);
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
  }, []);

  const visibleProducts = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return products.filter((product) => {
      if (!product.isActive) return false;
      const available = product.availableQuantity ?? 0;
      const matchesAvailability =
        availability === 'all' ||
        (availability === 'in-stock' && available > 0 && product.stockStatus !== 'Low Stock') ||
        (availability === 'low-stock' && product.stockStatus === 'Low Stock') ||
        (availability === 'out-of-stock' && available <= 0);
      const matchesSearch =
        !normalized ||
        `${product.name} ${product.category?.name || ''}`.toLowerCase().includes(normalized);
      return matchesAvailability && matchesSearch;
    });
  }, [products, search, availability]);

  async function saveStock(product) {
    const stockQuantity = Number(drafts[product._id] ?? product.stockQuantity);
    if (!Number.isInteger(stockQuantity) || stockQuantity < product.reservedQuantity) {
      setError(`Stock for ${product.name} must be a whole number at least equal to reserved quantity (${product.reservedQuantity}).`);
      return;
    }

    setSavingId(product._id);
    setError('');
    try {
      const updatedProduct = await adminService.setProductStock(product._id, stockQuantity);
      setProducts((current) =>
        current.map((item) => (item._id === updatedProduct._id ? updatedProduct : item))
      );
      setDrafts((current) => ({ ...current, [product._id]: updatedProduct.stockQuantity }));
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    } finally {
      setSavingId(null);
    }
  }

  const columns = [
    {
      key: 'product',
      header: 'Product',
      render: (product) => (
        <div>
          <p className="font-semibold text-brand-navy">{product.name}</p>
          <p className="text-xs text-ink-muted">{product.category?.name || 'Uncategorized'}</p>
        </div>
      ),
    },
    {
      key: 'stockQuantity',
      header: 'On Hand',
      render: (product) => (
        <input
          aria-label={`On-hand stock for ${product.name}`}
          type="number"
          min={product.reservedQuantity}
          step="1"
          value={drafts[product._id] ?? product.stockQuantity}
          onChange={(event) =>
            setDrafts((current) => ({ ...current, [product._id]: event.target.value }))
          }
          className="w-24 rounded-lg border border-surface-border-strong px-2.5 py-2 text-sm focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20"
        />
      ),
    },
    {
      key: 'reservedQuantity',
      header: 'Reserved',
      render: (product) => product.reservedQuantity,
    },
    {
      key: 'availableQuantity',
      header: 'Available',
      render: (product) => product.availableQuantity ?? 0,
    },
    {
      key: 'stockStatus',
      header: 'Status',
      render: (product) => {
        const status = stockStatus(product);
        return <Badge tone={status.tone}>{status.label}</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Update',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (product) => (
        <Button
          size="sm"
          variant="secondary"
          loading={savingId === product._id}
          disabled={Number(drafts[product._id] ?? product.stockQuantity) === product.stockQuantity}
          onClick={() => saveStock(product)}
        >
          Save Stock
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-brand-navy">Inventory Management</h1>
        <p className="text-sm text-ink-muted">Adjust on-hand quantities while protecting reserved stock.</p>
      </div>

      <Card padding="sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            id="inventory-search"
            leftIcon={Search}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products or categories..."
          />
          <Select
            id="inventory-availability"
            value={availability}
            onChange={(event) => setAvailability(event.target.value)}
            options={[
              { value: 'all', label: 'All stock statuses' },
              { value: 'in-stock', label: 'In stock' },
              { value: 'low-stock', label: 'Low stock' },
              { value: 'out-of-stock', label: 'Out of stock' },
            ]}
          />
        </div>
      </Card>

      {error && <p role="alert" className="text-sm font-medium text-status-red">{error}</p>}
      <Table
        columns={columns}
        data={loading ? [] : visibleProducts}
        emptyMessage={loading ? 'Loading inventory...' : 'No active products match these filters.'}
      />
    </div>
  );
}
