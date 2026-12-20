import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { adminApi, categoryApi } from '../../services/api';
import { showToast } from '../../store/uiSlice';

function slugify(val) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function extractErr(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  const msg = err?.response?.data?.message;
  if (typeof msg === 'string' && msg.trim()) return msg;
  return fallback;
}

export default function AdminCategoriesPage() {
  const dispatch = useDispatch();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [adding, setAdding] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await categoryApi.list();
      setCategories(Array.isArray(data) ? data : []);
    } catch {
      setError('Could not load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    const name = newName.trim();
    const slug = (newSlug.trim() || slugify(name)).toLowerCase();
    if (name.length < 2 || slug.length < 2) {
      setError('Category name and slug must be at least 2 characters.');
      return;
    }

    setAdding(true);
    try {
      await adminApi.createCategory({ name, slug });
      setNewName('');
      setNewSlug('');
      dispatch(showToast({ message: `Category "${name}" created` }));
      await loadCategories();
    } catch (err) {
      setError(extractErr(err, 'Could not create category.'));
    } finally {
      setAdding(false);
    }
  };

  const handleSaveEdit = async (catId) => {
    setError('');
    setBusyId(catId);
    try {
      await adminApi.updateCategory(catId, {
        name: editName.trim(),
        slug: editSlug.trim().toLowerCase(),
      });
      setEditingId(null);
      dispatch(showToast({ message: 'Category updated' }));
      await loadCategories();
    } catch (err) {
      setError(extractErr(err, 'Could not update category.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (catId) => {
    setError('');
    setBusyId(catId);
    try {
      await adminApi.deleteCategory(catId);
      setConfirmDeleteId(null);
      dispatch(showToast({ message: 'Category deleted' }));
      await loadCategories();
    } catch (err) {
      setError(extractErr(err, 'Could not delete category.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-7">
      <div className="border-b border-[#E5E5E5] pb-6">
        <p className="label-eyebrow">Taxonomy</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">
          Categories ({categories.length})
        </h1>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Add Category */}
      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 gap-3 rounded-[20px] border border-[#E5E5E5] bg-white p-5 sm:grid-cols-3 sm:items-end"
      >
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
            Category Name
          </label>
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value);
              if (!newSlug) setNewSlug(slugify(e.target.value));
            }}
            placeholder="Heavyweight Crewnecks"
            className="input-editorial py-2.5 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
            Slug
          </label>
          <input
            type="text"
            required
            value={newSlug}
            onChange={(e) => setNewSlug(e.target.value.toLowerCase())}
            placeholder="heavyweight-crewnecks"
            className="input-editorial py-2.5 text-xs"
          />
        </div>
        <button
          type="submit"
          disabled={adding}
          className="btn-primary py-2.5 text-[11px]"
        >
          <Plus size={14} />
          {adding ? 'Adding...' : 'Add Category'}
        </button>
      </form>

      {loading ? (
        <div className="space-y-3">
          <div className="h-16 animate-pulse rounded-[18px] bg-white" />
          <div className="h-16 animate-pulse rounded-[18px] bg-white" />
        </div>
      ) : (
        <div className="divide-y divide-[#E5E5E5] overflow-hidden rounded-[20px] border border-[#E5E5E5] bg-white">
          {categories.map((cat) => {
            const isEditing = editingId === cat.id;
            const isConfirmingDel = confirmDeleteId === cat.id;
            const isBusy = busyId === cat.id;

            return (
              <div
                key={cat.id}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
              >
                {isEditing ? (
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="input-editorial max-w-xs py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={editSlug}
                      onChange={(e) => setEditSlug(e.target.value.toLowerCase())}
                      className="input-editorial max-w-xs py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSaveEdit(cat.id)}
                      className="btn-primary px-4 py-2 text-[11px]"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="btn-secondary px-4 py-2 text-[11px]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <div>
                      <p className="text-sm font-bold text-[#111111]">
                        {cat.name}
                      </p>
                      <p className="text-xs text-[#777777]">
                        Slug: {cat.slug} · ID: {cat.id}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {!isConfirmingDel ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(cat.id);
                              setEditName(cat.name);
                              setEditSlug(cat.slug);
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E5E5E5] px-3.5 py-1.5 text-[11px] font-semibold hover:border-[#111111]"
                          >
                            <Edit3 size={12} />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(cat.id)}
                            aria-label={`Delete ${cat.name}`}
                            className="rounded-full p-2 text-[#777777] hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 size={14} />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(cat.id)}
                            className="rounded-full bg-red-600 px-3.5 py-1.5 text-[11px] font-bold text-white"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-full border border-[#E5E5E5] px-3 py-1.5 text-[11px] font-semibold"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
