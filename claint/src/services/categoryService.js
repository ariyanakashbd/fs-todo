/**
 * Category Service (Backend-Ready)
 *
 * NOTE FOR BACKEND INTEGRATION:
 * Replace localStorage operations with REST API calls:
 * - GET    /api/categories
 * - POST   /api/categories
 * - PUT    /api/categories/:id
 * - DELETE /api/categories/:id
 */

const STORAGE_CATEGORIES_KEY = 'taskflow_categories_db';

export const CATEGORY_COLORS = [
  { name: 'Indigo', value: '#4F46E5' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Amber', value: '#D97706' },
  { name: 'Rose', value: '#E11D48' },
  { name: 'Sky', value: '#0284C7' },
  { name: 'Violet', value: '#7C3AED' },
  { name: 'Teal', value: '#0D9488' },
  { name: 'Slate', value: '#475569' },
];

const DEFAULT_CATEGORIES = [
  {
    id: 'cat_work',
    name: 'Work',
    color: '#4F46E5',
    description: 'Office projects, backend APIs, and meetings',
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: 'cat_personal',
    name: 'Personal',
    color: '#059669',
    description: 'Errands, daily routines, and personal goals',
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: 'cat_study',
    name: 'Study',
    color: '#0284C7',
    description: 'Courses, reading lists, and practice exercises',
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 'cat_finance',
    name: 'Finance',
    color: '#D97706',
    description: 'Bills, budgets, and monthly invoices',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'cat_health',
    name: 'Health',
    color: '#E11D48',
    description: 'Workouts, checkups, and wellness habits',
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
];

function getStoredCategories() {
  try {
    const raw = localStorage.getItem(STORAGE_CATEGORIES_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(DEFAULT_CATEGORIES));
      return DEFAULT_CATEGORIES;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CATEGORIES;
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

function saveStoredCategories(categories) {
  localStorage.setItem(STORAGE_CATEGORIES_KEY, JSON.stringify(categories));
}

export const categoryService = {
  async getCategories() {
    await new Promise((resolve) => setTimeout(resolve, 120));
    return getStoredCategories();
  },

  async addCategory(data) {
    await new Promise((resolve) => setTimeout(resolve, 150));
    const categories = getStoredCategories();
    const trimmedName = data.name.trim();

    if (!trimmedName) {
      throw new Error('Category name is required.');
    }

    if (categories.some((c) => c.name.toLowerCase() === trimmedName.toLowerCase())) {
      throw new Error(`Category "${trimmedName}" already exists.`);
    }

    const newCat = {
      id: 'cat_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5),
      name: trimmedName,
      color: data.color || '#4F46E5',
      description: data.description?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    const updated = [...categories, newCat];
    saveStoredCategories(updated);
    return newCat;
  },

  async updateCategory(id, updates) {
    await new Promise((resolve) => setTimeout(resolve, 150));
    const categories = getStoredCategories();
    const index = categories.findIndex((c) => c.id === id);

    if (index === -1) {
      throw new Error('Category not found.');
    }

    const trimmedName = updates.name.trim();
    if (!trimmedName) {
      throw new Error('Category name cannot be empty.');
    }

    const duplicate = categories.some(
      (c) => c.id !== id && c.name.toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      throw new Error(`Another category named "${trimmedName}" already exists.`);
    }

    const previousName = categories[index].name;
    const updatedItem = {
      ...categories[index],
      name: trimmedName,
      color: updates.color,
      description: updates.description?.trim() || undefined,
    };

    categories[index] = updatedItem;
    saveStoredCategories(categories);
    return { updated: updatedItem, previousName };
  },

  async deleteCategory(id) {
    await new Promise((resolve) => setTimeout(resolve, 150));
    const categories = getStoredCategories();
    if (categories.length <= 1) {
      throw new Error('You must keep at least one category.');
    }
    const target = categories.find((c) => c.id === id);
    if (!target) {
      throw new Error('Category not found.');
    }
    const filtered = categories.filter((c) => c.id !== id);
    saveStoredCategories(filtered);
    return target;
  },
};
