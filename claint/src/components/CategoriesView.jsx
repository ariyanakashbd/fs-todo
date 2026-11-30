import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { categoryService, CATEGORY_COLORS } from '../services/categoryService';
import { todoService } from '../services/todoService';
import {
  Plus,
  Edit3,
  Trash2,
  ArrowRight,
  FolderOpen,
  X,
  Check,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';

export const CategoriesView = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create form state
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(CATEGORY_COLORS[0].value);
  const [newDesc, setNewDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Edit modal state
  const [editingCat, setEditingCat] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Feedback
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [catList, todoList] = await Promise.all([
        categoryService.getCategories(),
        todoService.getTodos(),
      ]);
      setCategories(catList);
      setTodos(todoList);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const statsByCategory = useMemo(() => {
    const map = {};
    for (const cat of categories) {
      map[cat.name] = { total: 0, active: 0, completed: 0 };
    }
    for (const t of todos) {
      if (!map[t.category]) {
        map[t.category] = { total: 0, active: 0, completed: 0 };
      }
      map[t.category].total += 1;
      if (t.completed) map[t.category].completed += 1;
      else map[t.category].active += 1;
    }
    return map;
  }, [categories, todos]);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    setError(null);
    if (!newName.trim()) {
      setError('Please enter a category name.');
      return;
    }

    try {
      setSubmitting(true);
      const created = await categoryService.addCategory({
        name: newName.trim(),
        color: newColor,
        description: newDesc.trim() || undefined,
      });
      setCategories((prev) => [...prev, created]);
      setNewName('');
      setNewDesc('');
      showToast(`Category "${created.name}" created.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create category.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingCat) return;
    setError(null);

    try {
      setSubmitting(true);
      const { updated, previousName } = await categoryService.updateCategory(editingCat.id, {
        name: editingCat.name,
        color: editingCat.color,
        description: editingCat.description,
      });

      if (previousName !== updated.name) {
        await todoService.renameCategoryInTodos(previousName, updated.name);
        setTodos((prev) =>
          prev.map((t) => (t.category === previousName ? { ...t, category: updated.name } : t))
        );
      }

      setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setEditingCat(null);
      showToast(`Category "${updated.name}" updated.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update category.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    setError(null);
    try {
      setSubmitting(true);
      await categoryService.deleteCategory(cat.id);
      const remaining = categories.filter((c) => c.id !== cat.id);
      const fallbackName = remaining[0]?.name || 'Work';
      await todoService.reassignDeletedCategory(cat.name, fallbackName);
      setCategories(remaining);
      setTodos((prev) =>
        prev.map((t) => (t.category === cat.name ? { ...t, category: fallbackName } : t))
      );
      setConfirmDeleteId(null);
      showToast(`Category "${cat.name}" deleted. Tasks moved to "${fallbackName}".`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Cannot delete category.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg border border-slate-800 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Categories
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Create, customize, and organize your task categories
          </p>
        </div>
        <Link
          to="/todos"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Tasks</span>
        </Link>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Create Category Form */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900 mb-1">
            New Category
          </h2>
          <p className="text-xs text-slate-500 mb-5">
            Add a custom category to group your tasks
          </p>

          <form onSubmit={handleAddCategory} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Category Name
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Client Projects"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 placeholder:text-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Accent Color
              </label>
              <div className="flex flex-wrap gap-2">
                {CATEGORY_COLORS.map((swatch) => (
                  <button
                    key={swatch.value}
                    type="button"
                    onClick={() => setNewColor(swatch.value)}
                    className={`w-7 h-7 rounded-lg transition-transform flex items-center justify-center ${
                      newColor === swatch.value
                        ? 'ring-2 ring-offset-2 ring-slate-900 scale-105'
                        : 'hover:scale-105 opacity-85 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: swatch.value }}
                    title={swatch.name}
                    aria-label={swatch.name}
                  >
                    {newColor === swatch.value && <Check className="w-3.5 h-3.5 text-white" />}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Description (Optional)
              </label>
              <textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Short note about what belongs here..."
                className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 placeholder:text-slate-400"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !newName.trim()}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Create Category</span>
            </button>
          </form>
        </div>

        {/* Right Column: Category List */}
        <div className="lg:col-span-8 space-y-3">
          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              Loading categories...
            </div>
          ) : categories.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <FolderOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-800">No categories yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Create your first category using the form on the left.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {categories.map((cat) => {
                const stat = statsByCategory[cat.name] || { total: 0, active: 0, completed: 0 };
                const isConfirming = confirmDeleteId === cat.id;

                return (
                  <div
                    key={cat.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-3.5 h-3.5 rounded-sm shrink-0"
                            style={{ backgroundColor: cat.color }}
                          />
                          <h3 className="text-base font-bold text-slate-900 truncate">
                            {cat.name}
                          </h3>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingCat({ ...cat })}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="Edit category"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteId(isConfirming ? null : cat.id)
                            }
                            disabled={categories.length <= 1}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 rounded-lg transition-colors"
                            title={
                              categories.length <= 1
                                ? 'At least one category must exist'
                                : 'Delete category'
                            }
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {cat.description && (
                        <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                          {cat.description}
                        </p>
                      )}
                    </div>

                    {isConfirming ? (
                      <div className="pt-3 border-t border-rose-100 bg-rose-50/60 -mx-5 -mb-5 px-5 py-3 rounded-b-2xl flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-rose-800">
                          Delete &quot;{cat.name}&quot;?
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            disabled={submitting}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          <span>{stat.active} active</span>
                          <span className="mx-1.5 text-slate-300">·</span>
                          <span>{stat.completed} done</span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/todos?category=${encodeURIComponent(cat.name)}`)
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline whitespace-nowrap"
                        >
                          <span>View Tasks</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Edit Category Modal */}
      {editingCat && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                Edit Category
              </h3>
              <button
                onClick={() => setEditingCat(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  value={editingCat.name}
                  onChange={(e) => setEditingCat({ ...editingCat, name: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Accent Color
                </label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_COLORS.map((swatch) => (
                    <button
                      key={swatch.value}
                      type="button"
                      onClick={() => setEditingCat({ ...editingCat, color: swatch.value })}
                      className={`w-7 h-7 rounded-lg transition-transform flex items-center justify-center ${
                        editingCat.color === swatch.value
                          ? 'ring-2 ring-offset-2 ring-slate-900 scale-105'
                          : 'hover:scale-105 opacity-85 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: swatch.value }}
                    >
                      {editingCat.color === swatch.value && (
                        <Check className="w-3.5 h-3.5 text-white" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editingCat.description || ''}
                  onChange={(e) =>
                    setEditingCat({ ...editingCat, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingCat(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
