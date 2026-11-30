import { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { todoService } from '../services/todoService';
import { categoryService } from '../services/categoryService';
import { processImageFile } from '../utils/imageUtils';
import {
  Plus,
  Search,
  CheckCircle2,
  Circle,
  Clock,
  Calendar,
  Trash2,
  Edit3,
  X,
  Printer,
  Code,
  ArrowUpDown,
  ListTodo,
  Check,
  FileText,
  Image as ImageIcon,
  Upload,
  Maximize2,
  FolderPlus,
  CheckSquare,
  Star,
  Download,
  Copy,
} from 'lucide-react';

const PRIORITIES = [
  { value: 'urgent', label: 'Urgent', color: 'text-rose-700' },
  { value: 'high', label: 'High', color: 'text-amber-700' },
  { value: 'medium', label: 'Medium', color: 'text-indigo-700' },
  { value: 'low', label: 'Low', color: 'text-slate-600' },
];

function formatDateOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function formatRelativeTime(isoDate) {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString();
}

const PRIORITY_HEX = {
  urgent: '#e11d48',
  high: '#d97706',
  medium: '#4f46e5',
  low: '#64748b',
};

function wrapCanvasLines(ctx, text, maxWidth, maxLines) {
  const words = String(text || '').split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  if (maxLines && lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines);
    let last = trimmed[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) {
      last = last.slice(0, -1);
    }
    trimmed[maxLines - 1] = `${last}…`;
    return trimmed;
  }
  return lines;
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Renders the given tasks into a clean PNG (no code emitted) and returns its data URL.
function renderTasksToImage(tasks, metaLine) {
  const scale = 2;
  const width = 760;
  const padX = 32;
  const contentW = width - padX * 2;
  const cardGap = 12;
  const titleFont = '600 17px Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
  const metaFont = '500 12.5px Inter, system-ui, -apple-system, "Segoe UI", sans-serif';

  const measurer = document.createElement('canvas').getContext('2d');
  measurer.font = titleFont;

  const cards = tasks.map((t) => {
    const titleLines = wrapCanvasLines(measurer, t.title, contentW - 30, 2);
    const metaParts = [
      PRIORITIES.find((p) => p.value === t.priority)?.label || 'Medium',
      t.category || 'General',
      t.dueDate ? `Due ${t.dueDate}` : '',
      t.completed ? 'Completed' : 'Active',
    ].filter(Boolean);
    if (t.subtasks?.length) {
      metaParts.push(
        `Checklist ${t.subtasks.filter((s) => s.completed).length}/${t.subtasks.length}`
      );
    }
    return {
      titleLines,
      metaLine: metaParts.join('   ·   '),
      accent: PRIORITY_HEX[t.priority] || PRIORITY_HEX.medium,
      height: 48 + titleLines.length * 24,
    };
  });

  const contentTop = 118;
  let cursor = contentTop;
  const tops = cards.map((c) => {
    const top = cursor;
    cursor += c.height + cardGap;
    return top;
  });
  const totalHeight = cursor + 44;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = totalHeight * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, width, totalHeight);

  // Brand badge with a check mark
  ctx.fillStyle = '#4f46e5';
  roundedRect(ctx, padX, 34, 34, 34, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(padX + 9, 52);
  ctx.lineTo(padX + 15, 58);
  ctx.lineTo(padX + 25, 45);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 24px Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText('TaskFlow', padX + 48, 60);
  ctx.fillStyle = '#64748b';
  ctx.font = '500 13px Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(metaLine, padX + 48, 80);

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, 104);
  ctx.lineTo(width - padX, 104);
  ctx.stroke();

  cards.forEach((card, i) => {
    const top = tops[i];
    ctx.fillStyle = '#ffffff';
    roundedRect(ctx, padX, top, contentW, card.height, 12);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = card.accent;
    roundedRect(ctx, padX, top, 5, card.height, 2.5);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = titleFont;
    card.titleLines.forEach((line, li) => {
      ctx.fillText(line, padX + 20, top + 32 + li * 24);
    });

    ctx.fillStyle = '#64748b';
    ctx.font = metaFont;
    ctx.fillText(card.metaLine, padX + 20, top + 32 + card.titleLines.length * 24 + 4);
  });

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 12px Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(
    `Generated by TaskFlow · ${new Date().toLocaleString()}`,
    padX,
    totalHeight - 20
  );

  return canvas.toDataURL('image/png');
}

export const TodoView = ({ currentUser }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategoryParam = searchParams.get('category') || 'all';

  const [todos, setTodos] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add Task Form State
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState('medium');
  const [quickCategory, setQuickCategory] = useState('Work');
  const [quickDueDate, setQuickDueDate] = useState('');
  const [isAddingDetails, setIsAddingDetails] = useState(false);
  const [quickDescription, setQuickDescription] = useState('');
  const [quickImageUrl, setQuickImageUrl] = useState(undefined);
  const [quickImageName, setQuickImageName] = useState(undefined);
  const [quickSubtasks, setQuickSubtasks] = useState([]);
  const [newSubtaskText, setNewSubtaskText] = useState('');
  const addImageInputRef = useRef(null);
  const searchInputRef = useRef(null);

  // Search, Filter & Sort State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState(initialCategoryParam);
  const [sortField, setSortField] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Edit Modal State
  const [editingTodo, setEditingTodo] = useState(null);
  const [editSubtaskText, setEditSubtaskText] = useState('');
  const editImageInputRef = useRef(null);

  // Image Lightbox State
  const [previewImage, setPreviewImage] = useState(null);

  // Backend Guide & Notifications (with Undo support)
  const [showBackendGuide, setShowBackendGuide] = useState(false);
  const [toast, setToast] = useState(null);
  const [errorBanner, setErrorBanner] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat) {
      setCategoryFilter(paramCat);
    }
  }, [searchParams]);

  // Press '/' anywhere outside inputs to focus search
  useEffect(() => {
    const handleKeyDown = (e) => {
      const target = e.target;
      const isInput =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT';
      if (e.key === '/' && !isInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [todoList, catList] = await Promise.all([
        todoService.getTodos(),
        categoryService.getCategories(),
      ]);
      setTodos(todoList);
      setCategories(catList);
      if (catList.length > 0 && !catList.some((c) => c.name === quickCategory)) {
        setQuickCategory(catList[0].name);
      }
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, undoTodo) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, undoTodo });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, undoTodo ? 5000 : 3000);
  };

  const getCategoryColor = (catName) => {
    const found = categories.find((c) => c.name === catName);
    return found?.color || '#64748B';
  };

  // Handle Add Image Upload
  const handleAddImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setErrorBanner(null);
      const { dataUrl, name } = await processImageFile(file);
      setQuickImageUrl(dataUrl);
      setQuickImageName(name);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to process image.';
      setErrorBanner(msg);
    } finally {
      e.target.value = '';
    }
  };

  // Handle Edit Modal Image Upload (Replace Picture)
  const handleEditImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !editingTodo) return;
    try {
      setErrorBanner(null);
      const { dataUrl, name } = await processImageFile(file);
      setEditingTodo({
        ...editingTodo,
        imageUrl: dataUrl,
        imageName: name,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to process image.';
      setErrorBanner(msg);
    } finally {
      e.target.value = '';
    }
  };

  // Quick subtask add
  const handleAddQuickSubtask = () => {
    if (!newSubtaskText.trim()) return;
    setQuickSubtasks((prev) => [
      ...prev,
      { id: 'st_' + Date.now(), title: newSubtaskText.trim(), completed: false },
    ]);
    setNewSubtaskText('');
  };

  // Add Task Submit — Always ensures newly added task appears FIRST at the top
  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;

    try {
      const newTodo = await todoService.addTodo({
        title: quickTitle.trim(),
        description: quickDescription.trim() || undefined,
        priority: quickPriority,
        category: quickCategory,
        dueDate: quickDueDate || undefined,
        imageUrl: quickImageUrl,
        imageName: quickImageName,
        subtasks: quickSubtasks.length > 0 ? quickSubtasks : undefined,
        completed: false,
      });

      setTodos((prev) => [newTodo, ...prev]);

      // Guarantee the newly created task is always visible: clear any active
      // filters or search that could otherwise hide it from the list.
      setStatusFilter('all');
      setPriorityFilter('all');
      setSearchQuery('');
      if (categoryFilter !== 'all' && categoryFilter !== newTodo.category) {
        handleCategoryFilterChange('all');
      }
      setSortField('createdAt');
      setSortOrder('desc');

      setQuickTitle('');
      setQuickDescription('');
      setQuickDueDate('');
      setQuickImageUrl(undefined);
      setQuickImageName(undefined);
      setQuickSubtasks([]);
      setIsAddingDetails(false);
      showToast('Task added to top of list!');
    } catch {
      showToast('Failed to add task.');
    }
  };

  // Toggle task completion
  const handleToggle = async (id) => {
    try {
      const updated = await todoService.toggleComplete(id);
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch {
      showToast('Failed to update task.');
    }
  };

  // Toggle Star / Important
  const handleToggleStar = async (id) => {
    try {
      const updated = await todoService.toggleStar(id);
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch {
      showToast('Failed to update task.');
    }
  };

  // Duplicate task (adds copy right at the top)
  const handleDuplicateTask = async (todo) => {
    try {
      const duplicated = await todoService.addTodo({
        title: `${todo.title} (Copy)`,
        description: todo.description,
        priority: todo.priority,
        category: todo.category,
        dueDate: todo.dueDate,
        imageUrl: todo.imageUrl,
        imageName: todo.imageName,
        subtasks: todo.subtasks?.map((s) => ({
          ...s,
          id: 'st_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
        })),
        completed: false,
      });
      setTodos((prev) => [duplicated, ...prev]);
      setSortField('createdAt');
      setSortOrder('desc');
      showToast('Task duplicated at top!');
    } catch {
      showToast('Failed to duplicate task.');
    }
  };

  // Toggle individual subtask directly on card
  const handleToggleSubtask = async (todoId, subtaskId) => {
    const target = todos.find((t) => t.id === todoId);
    if (!target || !target.subtasks) return;
    const updatedSubtasks = target.subtasks.map((s) =>
      s.id === subtaskId ? { ...s, completed: !s.completed } : s
    );
    try {
      const updated = await todoService.updateTodo(todoId, { subtasks: updatedSubtasks });
      setTodos((prev) => prev.map((t) => (t.id === todoId ? updated : t)));
    } catch {
      showToast('Failed to update checklist item.');
    }
  };

  // Delete task with Undo support
  const handleDelete = async (id) => {
    const deletedTarget = todos.find((t) => t.id === id);
    try {
      await todoService.deleteTodo(id);
      setTodos((prev) => prev.filter((t) => t.id !== id));
      showToast('Task deleted.', deletedTarget);
    } catch {
      showToast('Failed to delete task.');
    }
  };

  const handleUndoDelete = async (todoToRestore) => {
    try {
      await todoService.restoreTodo(todoToRestore);
      setTodos((prev) => [todoToRestore, ...prev]);
      setToast(null);
      showToast('Task restored!');
    } catch {
      showToast('Could not restore task.');
    }
  };

  // Save Edit Modal
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingTodo) return;

    try {
      const updated = await todoService.updateTodo(editingTodo.id, {
        title: editingTodo.title,
        description: editingTodo.description,
        priority: editingTodo.priority,
        category: editingTodo.category,
        dueDate: editingTodo.dueDate,
        imageUrl: editingTodo.imageUrl,
        imageName: editingTodo.imageName,
        subtasks: editingTodo.subtasks,
        completed: editingTodo.completed,
      });

      setTodos((prev) => prev.map((t) => (t.id === editingTodo.id ? updated : t)));
      setEditingTodo(null);
      setEditSubtaskText('');
      showToast('Task updated!');
    } catch {
      showToast('Failed to save changes.');
    }
  };

  const handleAddEditSubtask = () => {
    if (!editingTodo || !editSubtaskText.trim()) return;
    const nextSubtasks = [
      ...(editingTodo.subtasks || []),
      { id: 'st_' + Date.now(), title: editSubtaskText.trim(), completed: false },
    ];
    setEditingTodo({ ...editingTodo, subtasks: nextSubtasks });
    setEditSubtaskText('');
  };

  const handleClearCompleted = async () => {
    await todoService.clearCompleted();
    setTodos((prev) => prev.filter((t) => !t.completed));
    showToast('Completed tasks cleared.');
  };

  const handleMarkAllComplete = async () => {
    const allDone = todos.every((t) => t.completed);
    await todoService.setAllCompleted(!allDone);
    setTodos((prev) => prev.map((t) => ({ ...t, completed: !allDone })));
    showToast(!allDone ? 'All marked completed!' : 'All marked active.');
  };

  const handleExportTasks = () => {
    const list = filteredTodos;
    if (list.length === 0) {
      showToast('No tasks to export.');
      return;
    }
    try {
      const dataUrl = renderTasksToImage(
        list,
        `Signed in as ${currentUser?.name || 'You'} · ${list.length} ${
          list.length === 1 ? 'task' : 'tasks'
        } · ${new Date().toLocaleDateString()}`
      );
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `taskflow-tasks-${new Date().toISOString().split('T')[0]}.png`;
      a.click();
      showToast('Tasks exported as an image.');
    } catch {
      showToast('Failed to export tasks.');
    }
  };

  const handlePrintTasks = () => {
    const list = filteredTodos;
    if (list.length === 0) {
      showToast('No tasks to print.');
      return;
    }

    const printWindow = window.open('', '_blank', 'width=820,height=900');
    if (!printWindow) {
      showToast('Please allow pop-ups to print.');
      return;
    }

    const rows = list
      .map((t) => {
        const meta = [
          PRIORITIES.find((p) => p.value === t.priority)?.label || 'Medium',
          t.category || 'General',
          t.dueDate ? `Due ${t.dueDate}` : '',
          t.subtasks?.length
            ? `Checklist ${t.subtasks.filter((s) => s.completed).length}/${t.subtasks.length}`
            : '',
        ]
          .filter(Boolean)
          .join(' · ');

        return `<div class="task">
          <span class="box${t.completed ? ' done' : ''}"></span>
          <div>
            <div class="title${t.completed ? ' done' : ''}">${escapeHtml(t.title)}</div>
            ${t.description ? `<div class="desc">${escapeHtml(t.description)}</div>` : ''}
            <div class="meta">${escapeHtml(meta)}</div>
          </div>
        </div>`;
      })
      .join('');

    printWindow.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>TaskFlow — My Tasks</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Inter, system-ui, -apple-system, "Segoe UI", sans-serif; color: #0f172a; margin: 0; padding: 32px; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .sub { color: #64748b; font-size: 12px; margin-bottom: 20px; }
  .task { display: flex; gap: 10px; padding: 10px 0; border-bottom: 1px solid #e2e8f0; }
  .box { width: 15px; height: 15px; border: 1.5px solid #94a3b8; border-radius: 4px; margin-top: 2px; flex: none; }
  .box.done { background: #059669; border-color: #059669; }
  .title { font-size: 14px; font-weight: 600; }
  .title.done { text-decoration: line-through; color: #64748b; }
  .desc { font-size: 12px; color: #475569; margin-top: 2px; }
  .meta { font-size: 11.5px; color: #64748b; margin-top: 3px; }
  @page { margin: 12mm; }
</style>
</head>
<body>
  <h1>TaskFlow — My Tasks</h1>
  <div class="sub">Signed in as ${escapeHtml(currentUser?.name || 'You')} · ${list.length} ${
    list.length === 1 ? 'task' : 'tasks'
  } · ${new Date().toLocaleString()}</div>
  ${rows}
</body>
</html>`);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 250);
  };

  const handleCategoryFilterChange = (val) => {
    setCategoryFilter(val);
    if (val === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', val);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const isOverdue = (dateStr) => {
    if (!dateStr) return false;
    const today = new Date().toISOString().split('T')[0];
    return dateStr < today;
  };

  // Statistics
  const stats = useMemo(() => {
    const total = todos.length;
    const completed = todos.filter((t) => t.completed).length;
    const pending = total - completed;
    const overdue = todos.filter((t) => !t.completed && isOverdue(t.dueDate)).length;
    const starred = todos.filter((t) => t.isStarred).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, overdue, starred, percent };
  }, [todos]);

  // Filtered & Sorted list (Fixed ascending/descending comparator math)
  const filteredTodos = useMemo(() => {
    return todos
      .filter((item) => {
        if (statusFilter === 'active' && item.completed) return false;
        if (statusFilter === 'completed' && !item.completed) return false;
        if (statusFilter === 'starred' && !item.isStarred) return false;
        if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false;
        if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = item.title.toLowerCase().includes(q);
          const matchDesc = item.description?.toLowerCase().includes(q);
          const matchSub = item.subtasks?.some((s) => s.title.toLowerCase().includes(q));
          if (!matchTitle && !matchDesc && !matchSub) return false;
        }
        return true;
      })
      .sort((a, b) => {
        let comp = 0;
        if (sortField === 'title') {
          comp = a.title.localeCompare(b.title);
        } else if (sortField === 'dueDate') {
          const dateA = a.dueDate ? new Date(a.dueDate).getTime() : 9999999999999;
          const dateB = b.dueDate ? new Date(b.dueDate).getTime() : 9999999999999;
          comp = dateA - dateB;
        } else if (sortField === 'priority') {
          const weight = { urgent: 4, high: 3, medium: 2, low: 1 };
          comp = weight[a.priority] - weight[b.priority];
        } else {
          // Ascending timestamp difference -> desc puts NEWEST tasks FIRST at top
          comp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        return sortOrder === 'asc' ? comp : -comp;
      });
  }, [todos, statusFilter, priorityFilter, categoryFilter, searchQuery, sortField, sortOrder]);

  const sortOrderLabel = useMemo(() => {
    if (sortField === 'createdAt') return sortOrder === 'desc' ? 'Newest First' : 'Oldest First';
    if (sortField === 'priority') return sortOrder === 'desc' ? 'High → Low' : 'Low → High';
    if (sortField === 'dueDate') return sortOrder === 'asc' ? 'Earliest' : 'Latest';
    return sortOrder === 'asc' ? 'A → Z' : 'Z → A';
  }, [sortField, sortOrder]);

  return (
    <div className="space-y-6">
      {/* Toast Notification with Undo */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg border border-slate-800 flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toast.message}</span>
          </div>
          {toast.undoTodo && (
            <button
              type="button"
              onClick={() => handleUndoDelete(toast.undoTodo)}
              className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-xs font-semibold transition-colors"
            >
              Undo
            </button>
          )}
        </div>
      )}

      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Tasks
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Signed in as <span className="font-semibold text-slate-700">{currentUser.name}</span> · {currentUser.email}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            to="/categories"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/70 rounded-lg transition-colors whitespace-nowrap"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Manage Categories</span>
          </Link>
          <button
            type="button"
            onClick={handleExportTasks}
            disabled={filteredTodos.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-40 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
            title="Export tasks as an image"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button
            type="button"
            onClick={handlePrintTasks}
            disabled={filteredTodos.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-40 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
            title="Print tasks"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" />
            <span className="hidden sm:inline">Print</span>
          </button>
          <button
            type="button"
            onClick={() => setShowBackendGuide(!showBackendGuide)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            <Code className="w-3.5 h-3.5 text-indigo-600" />
            <span>{showBackendGuide ? 'Hide API Guide' : 'API Guide'}</span>
          </button>
        </div>
      </div>

      {errorBanner && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center justify-between">
          <span>{errorBanner}</span>
          <button onClick={() => setErrorBanner(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Backend API Guide */}
      {showBackendGuide && (
        <div className="bg-slate-900 text-slate-200 rounded-2xl p-5 border border-slate-800">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Code className="w-4 h-4 text-emerald-400" />
                Backend Integration Endpoints
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                Connect your Node.js / Express / SQL / MongoDB backend inside{' '}
                <code className="text-indigo-300">src/services/authService.js</code>,{' '}
                <code className="text-indigo-300">todoService.js</code>, and{' '}
                <code className="text-indigo-300">categoryService.js</code>.
              </p>
            </div>
            <button onClick={() => setShowBackendGuide(false)} className="text-slate-400 hover:text-white p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4 text-xs font-mono">
            <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800">
              <span className="text-indigo-400 font-bold block mb-1">Auth Routes:</span>
              <p>POST /api/auth/register</p>
              <p>POST /api/auth/login</p>
              <p>POST /api/auth/verify-email</p>
              <p>POST /api/auth/forgot-password</p>
              <p>POST /api/auth/reset-password</p>
            </div>
            <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800">
              <span className="text-emerald-400 font-bold block mb-1">Todo &amp; Upload Routes:</span>
              <p>GET /api/todos</p>
              <p>POST /api/todos (with image)</p>
              <p>PUT /api/todos/:id</p>
              <p>PATCH /api/todos/:id/toggle</p>
              <p>DELETE /api/todos/:id</p>
            </div>
            <div className="p-3 bg-slate-950/70 rounded-xl border border-slate-800">
              <span className="text-amber-400 font-bold block mb-1">Category Routes:</span>
              <p>GET /api/categories</p>
              <p>POST /api/categories</p>
              <p>PUT /api/categories/:id</p>
              <p>DELETE /api/categories/:id</p>
            </div>
          </div>
        </div>
      )}

      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs font-medium text-slate-500 block">Total Tasks</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{stats.total}</span>
            <ListTodo className="w-4 h-4 text-slate-400" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-xs font-medium text-slate-500 block">Completed</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold font-mono text-emerald-600 tabular-nums">{stats.completed}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Pending</span>
            {stats.overdue > 0 && (
              <span className="text-[11px] font-semibold text-rose-600 font-mono tabular-nums">
                {stats.overdue} overdue
              </span>
            )}
          </div>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-bold font-mono text-amber-600 tabular-nums">{stats.pending}</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Completion</span>
            <span className="text-xs font-mono font-bold text-indigo-600 tabular-nums">{stats.percent}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 mt-3 overflow-hidden">
            <div
              className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Add Task Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
        <form onSubmit={handleAddTask} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              required
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Add a new task (appears at top)..."
              className="flex-1 px-4 py-2.5 text-sm bg-slate-50 sm:bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 placeholder:text-slate-400"
            />

            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={addImageInputRef}
                type="file"
                accept="image/*"
                onChange={handleAddImageChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => addImageInputRef.current?.click()}
                className={`px-3 py-2.5 text-xs font-medium rounded-xl border transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  quickImageUrl
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700 font-semibold'
                    : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
                title="Attach a photo to this task"
              >
                <ImageIcon className="w-4 h-4" />
                <span>{quickImageUrl ? 'Photo Attached' : 'Add Photo'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsAddingDetails(!isAddingDetails)}
                className={`px-3 py-2.5 text-xs font-medium rounded-xl border transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  isAddingDetails
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold'
                    : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span className="hidden sm:inline">Details</span>
              </button>

              <button
                type="submit"
                disabled={!quickTitle.trim()}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add Task</span>
              </button>
            </div>
          </div>

          {/* Photo Preview when attached */}
          {quickImageUrl && (
            <div className="flex items-center gap-3 p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
              <img
                src={quickImageUrl}
                alt="Attachment preview"
                className="w-14 h-14 object-cover rounded-lg border border-slate-200 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-800 truncate">
                  {quickImageName || 'Attached Photo'}
                </p>
                <p className="text-[11px] text-slate-500">
                  Ready to save with task
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => addImageInputRef.current?.click()}
                  className="px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg"
                >
                  Change
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickImageUrl(undefined);
                    setQuickImageName(undefined);
                  }}
                  className="p-1 text-slate-400 hover:text-rose-600 rounded-lg"
                  title="Remove photo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Priority, Category, Due Date selectors + quick presets */}
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Priority:</span>
              <select
                value={quickPriority}
                onChange={(e) => setQuickPriority(e.target.value)}
                className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 text-xs font-medium focus:outline-hidden focus:border-indigo-600"
              >
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Category:</span>
              <select
                value={quickCategory}
                onChange={(e) => setQuickCategory(e.target.value)}
                className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 text-xs font-medium focus:outline-hidden focus:border-indigo-600"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <Link
                to="/categories"
                className="text-[11px] font-semibold text-indigo-600 hover:underline whitespace-nowrap"
              >
                + Edit
              </Link>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-slate-500 font-medium">Due:</span>
              <input
                type="date"
                value={quickDueDate}
                onChange={(e) => setQuickDueDate(e.target.value)}
                className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 text-xs focus:outline-hidden focus:border-indigo-600"
              />
              <button
                type="button"
                onClick={() => setQuickDueDate(formatDateOffset(0))}
                className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors ${
                  quickDueDate === formatDateOffset(0)
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setQuickDueDate(formatDateOffset(1))}
                className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors ${
                  quickDueDate === formatDateOffset(1)
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                Tomorrow
              </button>
            </div>
          </div>

          {/* Expandable Details: Notes & Subtasks */}
          {isAddingDetails && (
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <textarea
                value={quickDescription}
                onChange={(e) => setQuickDescription(e.target.value)}
                placeholder="Task description or notes..."
                rows={2}
                className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 placeholder:text-slate-400"
              />

              {/* Subtasks Builder */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-600">
                  Checklist / Subtasks (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSubtaskText}
                    onChange={(e) => setNewSubtaskText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddQuickSubtask();
                      }
                    }}
                    placeholder="Add checklist step..."
                    className="flex-1 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-600"
                  />
                  <button
                    type="button"
                    onClick={handleAddQuickSubtask}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    Add Step
                  </button>
                </div>

                {quickSubtasks.length > 0 && (
                  <ul className="space-y-1 pl-1">
                    {quickSubtasks.map((st) => (
                      <li key={st.id} className="flex items-center justify-between text-xs text-slate-700 bg-slate-50 px-2.5 py-1.5 rounded-lg">
                        <span>{st.title}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuickSubtasks((prev) => prev.filter((item) => item.id !== st.id))
                          }
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Filter, Search & Sort Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks, notes, or checklist items (press / )..."
              className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0 overflow-x-auto">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                statusFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({todos.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                statusFilter === 'active' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active ({stats.pending})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('completed')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                statusFilter === 'completed' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Done ({stats.completed})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('starred')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                statusFilter === 'starred' ? 'bg-white text-amber-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Starred ({stats.starred})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-hidden"
            >
              <option value="all">Priority: All</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => handleCategoryFilterChange(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-hidden"
            >
              <option value="all">Category: All</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1">
              <select
                value={sortField}
                onChange={(e) => {
                  const nextField = e.target.value;
                  setSortField(nextField);
                  // Pick most natural default direction per field
                  if (nextField === 'dueDate' || nextField === 'title') {
                    setSortOrder('asc');
                  } else {
                    setSortOrder('desc');
                  }
                }}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-hidden"
              >
                <option value="createdAt">Sort: Created Date</option>
                <option value="dueDate">Sort: Due Date</option>
                <option value="priority">Sort: Priority</option>
                <option value="title">Sort: Title</option>
              </select>

              <button
                type="button"
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700 font-medium transition-colors whitespace-nowrap"
                title="Toggle sort direction"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span>{sortOrderLabel}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleMarkAllComplete}
              disabled={todos.length === 0}
              className="text-slate-600 hover:text-indigo-600 disabled:opacity-40 text-xs font-medium px-2 py-1 hover:bg-slate-50 rounded transition-colors whitespace-nowrap"
            >
              Toggle All
            </button>
            <button
              type="button"
              onClick={handleClearCompleted}
              disabled={!todos.some((t) => t.completed)}
              className="text-slate-600 hover:text-rose-600 disabled:opacity-40 text-xs font-medium px-2 py-1 hover:bg-slate-50 rounded transition-colors whitespace-nowrap"
            >
              Clear Completed
            </button>
          </div>
        </div>
      </div>

      {/* Task List */}
      <div className="space-y-2.5">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
            Loading tasks...
          </div>
        ) : filteredTodos.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <CheckSquare className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800">No tasks found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {searchQuery || priorityFilter !== 'all' || categoryFilter !== 'all' || statusFilter !== 'all'
                ? 'No tasks match your current filters.'
                : 'Your task list is empty. Add your first task above.'}
            </p>
            {(searchQuery || priorityFilter !== 'all' || categoryFilter !== 'all' || statusFilter !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setPriorityFilter('all');
                  handleCategoryFilterChange('all');
                }}
                className="mt-3 text-xs font-semibold text-indigo-600 hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          filteredTodos.map((todo) => {
            const overdue = !todo.completed && isOverdue(todo.dueDate);
            const priorityObj = PRIORITIES.find((p) => p.value === todo.priority) || PRIORITIES[2];
            const catColor = getCategoryColor(todo.category);
            const completedSubtasks = todo.subtasks?.filter((s) => s.completed).length || 0;
            const totalSubtasks = todo.subtasks?.length || 0;

            return (
              <div
                key={todo.id}
                className={`group bg-white rounded-xl border transition-colors p-4 flex items-start gap-3.5 ${
                  todo.completed
                    ? 'border-slate-200 bg-slate-50/50 opacity-80'
                    : 'border-slate-200 hover:border-indigo-300'
                }`}
              >
                {/* Checkbox */}
                <button
                  type="button"
                  onClick={() => handleToggle(todo.id)}
                  className="mt-0.5 text-slate-400 hover:text-indigo-600 focus:outline-hidden transition-colors shrink-0"
                  title={todo.completed ? 'Mark incomplete' : 'Mark completed'}
                >
                  {todo.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-50" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>

                {/* Task Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-semibold break-words ${
                          todo.completed ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {todo.title}
                      </p>

                      {todo.description && (
                        <p
                          className={`text-xs mt-1 leading-relaxed ${
                            todo.completed ? 'line-through text-slate-400' : 'text-slate-600'
                          }`}
                        >
                          {todo.description}
                        </p>
                      )}
                    </div>

                    {/* Attached Image Thumbnail */}
                    {todo.imageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewImage({ url: todo.imageUrl, title: todo.title })
                        }
                        className="relative group/img w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-slate-100"
                        title="View attached photo"
                      >
                        <img
                          src={todo.imageUrl}
                          alt={todo.imageName || todo.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white">
                          <Maximize2 className="w-4 h-4" />
                        </div>
                      </button>
                    )}
                  </div>

                  {/* Interactive Subtasks Checklist */}
                  {todo.subtasks && todo.subtasks.length > 0 && (
                    <div className="mt-2.5 space-y-1">
                      {todo.subtasks.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => handleToggleSubtask(todo.id, sub.id)}
                          className="flex items-center gap-2 text-xs text-left w-full py-0.5 hover:text-indigo-700 transition-colors"
                        >
                          <span
                            className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                              sub.completed
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {sub.completed && <Check className="w-2.5 h-2.5" />}
                          </span>
                          <span className={sub.completed ? 'line-through text-slate-400' : 'text-slate-700'}>
                            {sub.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Clean Unboxed Metadata Strip */}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-2.5">
                    <span className={`font-semibold ${priorityObj.color}`}>
                      {priorityObj.label}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>

                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{ backgroundColor: catColor }}
                      />
                      <span>{todo.category}</span>
                    </span>

                    {todo.dueDate && (
                      <>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span
                          className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                            overdue ? 'text-rose-600 font-semibold' : 'text-slate-500'
                          }`}
                        >
                          <Calendar className="w-3 h-3" />
                          <span>{todo.dueDate}</span>
                          {overdue && <span className="text-[11px] font-semibold">Overdue</span>}
                        </span>
                      </>
                    )}

                    {totalSubtasks > 0 && (
                      <>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="font-mono tabular-nums">
                          {completedSubtasks}/{totalSubtasks} steps
                        </span>
                      </>
                    )}

                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      {formatRelativeTime(todo.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleStar(todo.id)}
                    className={`p-1.5 rounded-lg transition-colors ${
                      todo.isStarred
                        ? 'text-amber-500 bg-amber-50 hover:bg-amber-100'
                        : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50'
                    }`}
                    title={todo.isStarred ? 'Remove star' : 'Star as important'}
                  >
                    <Star className={`w-4 h-4 ${todo.isStarred ? 'fill-amber-500' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateTask(todo)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors hidden sm:inline-flex"
                    title="Duplicate task"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingTodo({ ...todo, subtasks: todo.subtasks ? [...todo.subtasks] : [] })}
                    className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                    title="Edit task & photo"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(todo.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Delete task"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Edit Task Modal */}
      {editingTodo && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-indigo-600" />
                <span>Edit Task</span>
              </h3>
              <button
                onClick={() => setEditingTodo(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Task Title
                </label>
                <input
                  type="text"
                  required
                  value={editingTodo.title}
                  onChange={(e) => setEditingTodo({ ...editingTodo, title: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description / Notes
                </label>
                <textarea
                  rows={2}
                  value={editingTodo.description || ''}
                  onChange={(e) => setEditingTodo({ ...editingTodo, description: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-600"
                />
              </div>

              {/* Task Photo Upload / Change / Remove */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Task Photo
                </label>
                <input
                  ref={editImageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleEditImageChange}
                  className="hidden"
                />
                {editingTodo.imageUrl ? (
                  <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <img
                      src={editingTodo.imageUrl}
                      alt="Task attachment"
                      className="w-16 h-16 object-cover rounded-lg border border-slate-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate">
                        {editingTodo.imageName || 'Attached photo'}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          type="button"
                          onClick={() => editImageInputRef.current?.click()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                        >
                          <Upload className="w-3 h-3" />
                          <span>Change Photo</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingTodo({ ...editingTodo, imageUrl: undefined, imageName: undefined })
                          }
                          className="px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => editImageInputRef.current?.click()}
                    className="w-full py-3 px-4 border border-dashed border-slate-300 hover:border-indigo-400 rounded-xl text-xs font-medium text-slate-600 hover:text-indigo-600 flex items-center justify-center gap-2 transition-colors"
                  >
                    <ImageIcon className="w-4 h-4" />
                    <span>Upload Photo to Task</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={editingTodo.priority}
                    onChange={(e) =>
                      setEditingTodo({ ...editingTodo, priority: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-600"
                  >
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={editingTodo.category}
                    onChange={(e) => setEditingTodo({ ...editingTodo, category: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-600"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={editingTodo.dueDate || ''}
                    onChange={(e) => setEditingTodo({ ...editingTodo, dueDate: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-indigo-600"
                  />
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingTodo.completed}
                      onChange={(e) =>
                        setEditingTodo({ ...editingTodo, completed: e.target.checked })
                      }
                      className="w-4 h-4 rounded text-indigo-600 border-slate-300"
                    />
                    <span className="text-xs font-semibold text-slate-700">Mark Completed</span>
                  </label>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Checklist Steps
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editSubtaskText}
                    onChange={(e) => setEditSubtaskText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddEditSubtask();
                      }
                    }}
                    placeholder="Add new checklist step..."
                    className="flex-1 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-600"
                  />
                  <button
                    type="button"
                    onClick={handleAddEditSubtask}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    Add
                  </button>
                </div>
                {editingTodo.subtasks && editingTodo.subtasks.length > 0 && (
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {editingTodo.subtasks.map((st) => (
                      <div key={st.id} className="flex items-center justify-between gap-2 text-xs bg-slate-50 px-2.5 py-1.5 rounded-lg">
                        <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                          <input
                            type="checkbox"
                            checked={st.completed}
                            onChange={() =>
                              setEditingTodo({
                                ...editingTodo,
                                subtasks: editingTodo.subtasks?.map((item) =>
                                  item.id === st.id ? { ...item, completed: !item.completed } : item
                                ),
                              })
                            }
                            className="w-3.5 h-3.5 rounded text-indigo-600"
                          />
                          <span className={`truncate ${st.completed ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                            {st.title}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingTodo({
                              ...editingTodo,
                              subtasks: editingTodo.subtasks?.filter((item) => item.id !== st.id),
                            })
                          }
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingTodo(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Lightbox Preview Modal with Download */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {previewImage.title}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewImage.url}
                  download={`${previewImage.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.jpg`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="bg-slate-950 flex items-center justify-center max-h-[75vh]">
              <img
                src={previewImage.url}
                alt={previewImage.title}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
