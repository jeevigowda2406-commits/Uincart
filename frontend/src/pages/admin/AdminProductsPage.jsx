import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import { SafeImage } from '../../components/shared/SafeImage';
import { Badge, Button, Card, ConfirmDialog, Input, Modal, Select, Table } from '../../components/ui';
import { adminService } from '../../services/adminService';

const EMPTY_FORM = {
  name: '',
  description: '',
  category: '',
  price: '',
  isFeatured: false,
};

function getErrorMessage(error) {
  return error.response?.data?.message || 'Unable to complete the request. Please try again.';
}

function getStockTone(product) {
  if ((product.availableQuantity ?? 0) <= 0) return 'red';
  return product.stockStatus === 'Low Stock' ? 'amber' : 'green';
}

export function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isOpen, setIsOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [image, setImage] = useState(null);
  const [error, setError] = useState('');

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const [nextProducts, nextCategories] = await Promise.all([
        adminService.getProducts(),
        adminService.getCategories(),
      ]);
      setProducts(nextProducts);
      setCategories(nextCategories);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const visibleProducts = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesSearch =
        !normalized ||
        `${product.name} ${product.category?.name || ''}`.toLowerCase().includes(normalized);
      const matchesCategory =
        categoryFilter === 'all' || product.category?._id === categoryFilter;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && product.isActive) ||
        (statusFilter === 'archived' && !product.isActive);
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, search, categoryFilter, statusFilter]);

  function openCreateForm() {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setImage(null);
    setError('');
    setIsOpen(true);
  }

  function openEditForm(product) {
    setEditingProduct(product);
    setForm({
      name: product.name,
      description: product.description || '',
      category: product.category?._id || '',
      price: String(product.price),
      isFeatured: Boolean(product.isFeatured),
    });
    setImage(null);
    setError('');
    setIsOpen(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const values = { ...form, image };
      if (editingProduct) {
        await adminService.updateProduct(editingProduct._id, values);
      } else {
        await adminService.createProduct(values);
      }
      setIsOpen(false);
      await loadData();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive() {
    if (!statusTarget) return;
    setSaving(true);
    setError('');
    try {
      await adminService.setProductActive(statusTarget._id, !statusTarget.isActive);
      setStatusTarget(null);
      await loadData();
    } catch (statusError) {
      setError(getErrorMessage(statusError));
      setStatusTarget(null);
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Product',
      render: (product) => (
        <div className="flex items-center gap-3 min-w-48">
          <SafeImage
            src={product.image}
            alt={`${product.name} product image`}
            width={44}
            height={44}
            className="h-11 w-11 rounded-lg object-cover bg-surface-muted"
          />
          <div>
            <p className="font-semibold text-brand-navy">{product.name}</p>
            <p className="text-xs text-ink-muted">{product.category?.name || 'Uncategorized'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      render: (product) => `₹${Number(product.price).toLocaleString('en-IN')}`,
    },
    {
      key: 'stock',
      header: 'Available',
      render: (product) => (
        <div className="space-y-1">
          <span className="font-semibold">{product.availableQuantity ?? 0}</span>
          <Badge tone={getStockTone(product)}>{product.stockStatus || 'Unknown'}</Badge>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (product) => (
        <div className="flex flex-wrap gap-1.5">
          <Badge tone={product.isActive ? 'green' : 'neutral'}>
            {product.isActive ? 'Active' : 'Archived'}
          </Badge>
          {product.isFeatured && <Badge tone="purple">Featured</Badge>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (product) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="secondary" onClick={() => openEditForm(product)}>
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
          <Button
            size="sm"
            variant={product.isActive ? 'danger' : 'secondary'}
            onClick={() => setStatusTarget(product)}
          >
            {product.isActive ? 'Archive' : 'Restore'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-brand-navy">Product Management</h1>
          <p className="text-sm text-ink-muted">Create, update, and archive campus products.</p>
        </div>
        <Button onClick={openCreateForm}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Product
        </Button>
      </div>

      <Card padding="sm">
        <div className="grid gap-3 md:grid-cols-3">
          <Input
            id="admin-product-search"
            leftIcon={Search}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products or categories..."
          />
          <Select
            id="admin-product-category-filter"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            options={[
              { value: 'all', label: 'All categories' },
              ...categories.map((category) => ({
                value: category._id,
                label: category.name,
              })),
            ]}
          />
          <Select
            id="admin-product-status-filter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            options={[
              { value: 'all', label: 'All product statuses' },
              { value: 'active', label: 'Active' },
              { value: 'archived', label: 'Archived' },
            ]}
          />
        </div>
      </Card>

      {error && !isOpen && <p role="alert" className="text-sm font-medium text-status-red">{error}</p>}
      <Table
        columns={columns}
        data={loading ? [] : visibleProducts}
        emptyMessage={loading ? 'Loading products...' : 'No products match your search.'}
      />

      <Modal
        isOpen={isOpen}
        onClose={() => !saving && setIsOpen(false)}
        title={editingProduct ? 'Edit Product' : 'Add Product'}
        subtitle="Product catalog"
      >
        <form className="space-y-4" onSubmit={handleSubmit}>
          {error && <p role="alert" className="text-sm font-medium text-status-red">{error}</p>}
          <Input
            id="product-name"
            label="Product name"
            required
            maxLength={120}
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
          <Select
            id="product-category"
            label="Category"
            required
            value={form.category}
            onChange={(event) => setForm({ ...form, category: event.target.value })}
          >
            <option value="">Select a category</option>
            {categories.map((category) => (
              <option key={category._id} value={category._id}>{category.name}</option>
            ))}
          </Select>
          <Input
            id="product-price"
            label="Price (₹)"
            type="number"
            min="0"
            step="0.01"
            required
            value={form.price}
            onChange={(event) => setForm({ ...form, price: event.target.value })}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="product-description" className="text-xs font-semibold text-brand-navy">
              Description
            </label>
            <textarea
              id="product-description"
              maxLength={1000}
              rows={3}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              className="w-full rounded-xl border border-surface-border-strong bg-white px-3.5 py-2.5 text-sm text-ink-body focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20"
            />
          </div>
          <Input
            id="product-image"
            label="Product image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => setImage(event.target.files?.[0] || null)}
            helperText={image?.name || (editingProduct ? 'Choose a new image to replace the current one.' : 'JPEG, PNG, or WebP; up to 5 MB.')}
          />
          <label className="flex items-center gap-2 text-sm text-ink-body">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(event) => setForm({ ...form, isFeatured: event.target.checked })}
              className="rounded border-surface-border-strong text-brand-accent focus:ring-brand-accent"
            />
            Show as a featured product
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setIsOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(statusTarget)}
        onClose={() => !saving && setStatusTarget(null)}
        onConfirm={toggleActive}
        loading={saving}
        title={statusTarget?.isActive ? 'Archive product?' : 'Restore product?'}
        description={
          statusTarget?.isActive
            ? 'The product will be hidden from the student catalog. Existing orders remain unchanged.'
            : 'The product will become visible in the student catalog again.'
        }
        confirmLabel={statusTarget?.isActive ? 'Archive' : 'Restore'}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
      />
    </div>
  );
}
