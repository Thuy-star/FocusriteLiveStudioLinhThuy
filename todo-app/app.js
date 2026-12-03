(() => {
  'use strict';

  const STORAGE_KEY = 'daylist.tasks.v1';
  const form = document.querySelector('#todo-form');
  const input = document.querySelector('#todo-input');
  const list = document.querySelector('#todo-list');
  const emptyState = document.querySelector('#empty-state');
  const remainingCount = document.querySelector('#remaining-count');
  const allCount = document.querySelector('#all-count');
  const clearCompletedButton = document.querySelector('#clear-completed');
  const filterButtons = [...document.querySelectorAll('[data-filter]')];
  const todayLabel = document.querySelector('#today-label');

  let tasks = loadTasks();
  let currentFilter = 'all';

  todayLabel.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: 'long', month: 'long', day: 'numeric'
  }).format(new Date());

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const title = input.value.trim();
    if (!title) {
      input.focus();
      return;
    }

    tasks.unshift({
      id: createId(),
      title,
      completed: false,
      createdAt: new Date().toISOString()
    });
    input.value = '';
    persistAndRender();
    input.focus();
  });

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      currentFilter = button.dataset.filter;
      filterButtons.forEach((item) => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      render();
    });
  });

  clearCompletedButton.addEventListener('click', () => {
    tasks = tasks.filter((task) => !task.completed);
    persistAndRender();
  });

  function loadTasks() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (!Array.isArray(stored)) return [];
      return stored.filter((task) =>
        task && typeof task.id === 'string' && typeof task.title === 'string' &&
        typeof task.completed === 'boolean'
      );
    } catch (error) {
      console.warn('Could not read saved tasks from local storage.', error);
      return [];
    }
  }

  function persistAndRender() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (error) {
      console.error('Could not save tasks to local storage.', error);
      window.alert('Your browser could not save this change. Check available storage and privacy settings.');
    }
    render();
  }

  function render() {
    const visibleTasks = tasks.filter((task) => {
      if (currentFilter === 'active') return !task.completed;
      if (currentFilter === 'completed') return task.completed;
      return true;
    });
    const remaining = tasks.filter((task) => !task.completed).length;
    const completed = tasks.length - remaining;

    list.replaceChildren(...visibleTasks.map(createTaskElement));
    emptyState.hidden = visibleTasks.length !== 0;
    list.hidden = visibleTasks.length === 0;
    allCount.textContent = String(tasks.length);
    remainingCount.textContent = `${remaining} ${remaining === 1 ? 'task' : 'tasks'} left`;
    clearCompletedButton.hidden = completed === 0;
  }

  function createTaskElement(task) {
    const item = document.createElement('li');
    item.className = `todo-item${task.completed ? ' is-completed' : ''}`;

    const checkbox = document.createElement('input');
    checkbox.className = 'todo-checkbox';
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `${task.completed ? 'Mark as to do' : 'Complete'}: ${task.title}`);
    checkbox.addEventListener('change', () => {
      task.completed = checkbox.checked;
      persistAndRender();
    });

    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = task.title;

    const remove = document.createElement('button');
    remove.className = 'delete-button';
    remove.type = 'button';
    remove.setAttribute('aria-label', `Delete: ${task.title}`);
    remove.title = 'Delete task';
    remove.textContent = '×';
    remove.addEventListener('click', () => {
      tasks = tasks.filter((candidate) => candidate.id !== task.id);
      persistAndRender();
    });

    item.append(checkbox, text, remove);
    return item;
  }

  function createId() {
    return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  render();
})();
