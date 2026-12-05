import { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { SCHEMA_LIMITS, type Category, type Product } from '../../types';
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from '../../lib/catalogService';

interface CategoryManagerProps {
  adminUid: string;
  categories: Category[];
  products: Product[];
  onNotify: (message: string) => void;
}

export function CategoryManager({
  adminUid,
  categories,
  products,
  onNotify,
}: CategoryManagerProps) {
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getProductCount = (categoryId: string) =>
    products.filter((p) => p.categoryId === categoryId).length;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!newName.trim()) {
      setError('Please enter a category name.');
      return;
    }

    setCreating(true);
    try {
      await createCategory(
        { name: newName.trim(), description: newDescription.trim() },
        adminUid
      );
      onNotify(`Category "${newName.trim()}" created.`);
      setNewName('');
      setNewDescription('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create category.');
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (cat: Category) => {
    setError(null);
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditDescription(cat.description ?? '');
  };

  const handleSaveEdit = async (categoryId: string) => {
    setError(null);
    if (!editName.trim()) {
      setError('Category name cannot be empty.');
      return;
    }
    setSavingEdit(true);
    try {
      await updateCategory(
        categoryId,
        { name: editName.trim(), description: editDescription.trim() },
        products
      );
      onNotify(`Category updated to "${editName.trim()}".`);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update category.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async (cat: Category) => {
    setError(null);
    setDeleting(true);
    try {
      await deleteCategory(cat.id);
      onNotify(`Deleted category "${cat.name}".`);
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete category.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">Manage Categories</h2>
        <p className="text-sm text-slate-500 mt-1">
          Organize your products into clear collections. Changes sync immediately to the customer storefront.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Add Category Form */}
      <form
        onSubmit={handleCreate}
        className="p-6 rounded-xl bg-white border border-slate-200 space-y-4"
      >
        <h3 className="text-sm font-semibold text-slate-900">Add New Category</h3>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-5">
            <label htmlFor="cat-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              Category Name <span className="text-red-600">*</span>
            </label>
            <input
              id="cat-name"
              type="text"
              required
              maxLength={SCHEMA_LIMITS.categoryNameMax}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Lounge Chairs"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
            />
          </div>

          <div className="sm:col-span-5">
            <label htmlFor="cat-desc" className="block text-xs font-medium text-slate-700 mb-1.5">
              Short Description (Optional)
            </label>
            <input
              id="cat-desc"
              type="text"
              maxLength={SCHEMA_LIMITS.categoryDescriptionMax}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Brief note about this collection"
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
            />
          </div>

          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={creating}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {creating ? 'Adding...' : 'Add'}
            </button>
          </div>
        </div>
      </form>

      {/* Categories Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            Existing Categories
          </h3>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {categories.length} total
          </span>
        </div>

        {categories.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No categories yet. Add your first category above to begin organizing products.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-6">Category Name</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Products</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {categories.map((cat) => {
                  const isEditing = editingId === cat.id;
                  const isConfirmingDelete = confirmDeleteId === cat.id;
                  const count = getProductCount(cat.id);

                  return (
                    <tr key={cat.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-6 align-middle">
                        {isEditing ? (
                          <input
                            type="text"
                            maxLength={SCHEMA_LIMITS.categoryNameMax}
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                          />
                        ) : (
                          <div>
                            <p className="font-medium text-slate-900">{cat.name}</p>
                            <p className="text-xs font-mono text-slate-400">/{cat.slug}</p>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 align-middle text-slate-600">
                        {isEditing ? (
                          <input
                            type="text"
                            maxLength={SCHEMA_LIMITS.categoryDescriptionMax}
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                          />
                        ) : (
                          <span className="text-xs text-slate-500 line-clamp-1">
                            {cat.description || '—'}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 align-middle text-right font-mono text-xs text-slate-700 tabular-nums">
                        {count}
                      </td>

                      <td className="py-3.5 px-6 align-middle text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={() => void handleSaveEdit(cat.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                              Cancel
                            </button>
                          </div>
                        ) : isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-2">
                            <span className="text-xs text-red-700">
                              {count > 0 ? `${count} linked!` : 'Confirm?'}
                            </span>
                            <button
                              type="button"
                              disabled={deleting}
                              onClick={() => void handleConfirmDelete(cat)}
                              className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 text-xs font-medium text-slate-600 border border-slate-200 rounded-md cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEdit(cat)}
                              aria-label={`Edit ${cat.name}`}
                              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(cat.id)}
                              aria-label={`Delete ${cat.name}`}
                              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
