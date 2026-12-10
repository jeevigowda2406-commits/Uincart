import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { SafeImage } from '../../components/shared/SafeImage';
import { Badge, Button, ConfirmDialog, Input, Modal, Table } from '../../components/ui';
import { adminService } from '../../services/adminService';

const EMPTY_FORM = { name: '', description: '' };

function getErrorMessage(error) {
  return error.response?.data?.message || 'Unable to complete the request. Please try again.';
}

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [image, setImage] = useState(null);
  const [error, setError] = useState('');

  async function loadCategories() {
    setLoading(true);
    setError('');
    try {
      setCategories(await adminService.getCategories());
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  function openForm(category = null) {
    setEditingCategory(category);
    setForm(category ? { name: category.name, description: category.description || '' } : EMPTY_FORM);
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
      if (editingCategory) {
        await adminService.updateCategory(editingCategory._id, values);
      } else {
        await adminService.createCategory(values);
      }
      setIsOpen(false);
      await loadCategories();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    setError('');
    try {
      await adminService.deleteCategory(deleteTarget._id);
      setDeleteTarget(null);
      await loadCategories();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Category',
      render: (category) => (
        <div className="flex items-center gap-3">
          <SafeImage
            src={category.image}
            alt={`${category.name} category image`}
            width={40}
            height={40}
            className="h-10 w-10 rounded-lg object-cover"
          />
          <div>
            <p className="font-semibold text-brand-navy">{category.name}</p>
            <p className="max-w-md truncate text-xs text-ink-muted">{category.description || 'No description'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'productCount',
      header: 'Products',
      render: (category) => <Badge tone="lavender">{category.productCount} linked</Badge>,
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      cellClassName: 'text-right',
      render: (category) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="secondary" onClick={() => openForm(category)}>
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
          <Button
            size="sm"
            variant="danger"
            disabled={category.productCount > 0}
            title={category.productCount > 0 ? 'Reassign linked products to another category first.' : undefined}
            onClick={() => setDeleteTarget(category)}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-brand-navy">Category Management</h1>
          <p className="text-sm text-ink-muted">Organize products into searchable campus-store categories.</p>
        </div>
        <Button onClick={() => openForm()}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Category
        </Button>
      </div>

      {error && !isOpen && <p role="alert" className="text-sm font-medium text-status-red">{error}</p>}
      <Table
        columns={columns}
        data={loading ? [] : categories}
        emptyMessage={loading ? 'Loading categories...' : 'No categories have been created.'}
      />

      <Modal
        isOpen={isOpen}
        onClose={() => !saving && setIsOpen(false)}
        title={editingCategory ? 'Edit Category' : 'Add Category'}
        subtitle="Product organization"
      >
        <form className="space-y-4" onSubmit={handleSubmit}>
          {error && <p role="alert" className="text-sm font-medium text-status-red">{error}</p>}
          <Input
            id="category-name"
            label="Category name"
            required
            maxLength={60}
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="category-description" className="text-xs font-semibold text-brand-navy">
              Description
            </label>
            <textarea
              id="category-description"
              maxLength={240}
              rows={3}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              className="w-full rounded-xl border border-surface-border-strong bg-white px-3.5 py-2.5 text-sm text-ink-body focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20"
            />
          </div>
          <Input
            id="category-image"
            label="Category image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => setImage(event.target.files?.[0] || null)}
            helperText={image?.name || (editingCategory ? 'Choose a new image to replace the current one.' : 'Optional; JPEG, PNG, or WebP up to 5 MB.')}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setIsOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingCategory ? 'Save Changes' : 'Create Category'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => !saving && setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={saving}
        title="Delete category?"
        description={`Delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete Category"
      />
    </div>
  );
}
