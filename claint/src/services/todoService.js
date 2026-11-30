/**
 * Todo Service (Backend-Ready)
 *
 * NOTE FOR BACKEND INTEGRATION:
 * Replace localStorage operations with REST API calls:
 * - GET    /api/todos
 * - POST   /api/todos (supports multipart/form-data for task images)
 * - PUT    /api/todos/:id
 * - PATCH  /api/todos/:id/toggle
 * - DELETE /api/todos/:id
 */

const STORAGE_TODOS_KEY_PREFIX = 'auth_app_todos_db';
const STORAGE_CURRENT_USER_KEY = 'auth_app_current_user';

/**
 * Todos are stored per signed-in user so each user only ever sees their own list.
 * A brand-new user starts with an empty list.
 */
function getStorageKey() {
  let suffix = 'guest';
  try {
    const raw = localStorage.getItem(STORAGE_CURRENT_USER_KEY);
    if (raw) {
      const user = JSON.parse(raw);
      if (user && user.id) {
        suffix = user.id;
      }
    }
  } catch {
    suffix = 'guest';
  }
  return `${STORAGE_TODOS_KEY_PREFIX}_${suffix}`;
}

function getStoredTodos() {
  try {
    const raw = localStorage.getItem(getStorageKey());
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveStoredTodos(todos) {
  localStorage.setItem(getStorageKey(), JSON.stringify(todos));
}

export const todoService = {
  async getTodos() {
    await new Promise((resolve) => setTimeout(resolve, 150));
    return getStoredTodos();
  },

  async addTodo(data) {
    await new Promise((resolve) => setTimeout(resolve, 150));
    const todos = getStoredTodos();
    const newTodo = {
      ...data,
      id: 'td_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      createdAt: new Date().toISOString(),
    };
    todos.unshift(newTodo);
    saveStoredTodos(todos);
    return newTodo;
  },

  async updateTodo(id, updates) {
    await new Promise((resolve) => setTimeout(resolve, 150));
    const todos = getStoredTodos();
    const index = todos.findIndex((t) => t.id === id);
    if (index === -1) {
      throw new Error('Todo item not found.');
    }
    const updated = {
      ...todos[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    todos[index] = updated;
    saveStoredTodos(todos);
    return updated;
  },

  async toggleComplete(id) {
    const todos = getStoredTodos();
    const index = todos.findIndex((t) => t.id === id);
    if (index === -1) {
      throw new Error('Todo item not found.');
    }
    todos[index].completed = !todos[index].completed;
    todos[index].updatedAt = new Date().toISOString();
    saveStoredTodos(todos);
    return todos[index];
  },

  async deleteTodo(id) {
    await new Promise((resolve) => setTimeout(resolve, 120));
    const todos = getStoredTodos();
    const filtered = todos.filter((t) => t.id !== id);
    saveStoredTodos(filtered);
    return true;
  },

  async restoreTodo(todo) {
    const todos = getStoredTodos();
    if (!todos.some((t) => t.id === todo.id)) {
      todos.unshift(todo);
      saveStoredTodos(todos);
    }
    return todo;
  },

  async toggleStar(id) {
    const todos = getStoredTodos();
    const index = todos.findIndex((t) => t.id === id);
    if (index === -1) {
      throw new Error('Todo item not found.');
    }
    todos[index].isStarred = !todos[index].isStarred;
    todos[index].updatedAt = new Date().toISOString();
    saveStoredTodos(todos);
    return todos[index];
  },

  async clearCompleted() {
    const todos = getStoredTodos();
    const activeOnly = todos.filter((t) => !t.completed);
    saveStoredTodos(activeOnly);
  },

  async setAllCompleted(completed) {
    const todos = getStoredTodos();
    const updated = todos.map((t) => ({ ...t, completed }));
    saveStoredTodos(updated);
  },

  async renameCategoryInTodos(oldName, newName) {
    const todos = getStoredTodos();
    const updated = todos.map((t) =>
      t.category === oldName ? { ...t, category: newName } : t
    );
    saveStoredTodos(updated);
  },

  async reassignDeletedCategory(deletedName, fallbackName) {
    const todos = getStoredTodos();
    const updated = todos.map((t) =>
      t.category === deletedName ? { ...t, category: fallbackName } : t
    );
    saveStoredTodos(updated);
  },
};
