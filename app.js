'use strict';

const storageKey = 'moi-dela:v1';
const newTaskInput = document.querySelector('#new-task');
const taskError = document.querySelector('#task-error');
const importantButton = document.querySelector('#important');
const searchInput = document.querySelector('#search');
const list = document.querySelector('#task-list');
const template = document.querySelector('#task-template');
const filterButtons = [...document.querySelectorAll('#filters button')];
const clearButton = document.querySelector('#clear-completed');
const themeButton = document.querySelector('#theme-button');
const emptyState = document.querySelector('#empty-state');
const emptyTitle = document.querySelector('#empty-title');
const emptyDescription = document.querySelector('#empty-description');
const emptyAction = document.querySelector('#empty-action');
const toast = document.querySelector('#toast');
const toastMessage = document.querySelector('#toast-message');
const undoButton = document.querySelector('#undo');
const announcement = document.querySelector('#announcement');
const storageNote = document.querySelector('#storage-note');
const storageText = document.querySelector('#storage-text');
const progressRing = document.querySelector('#progress-ring');
const progressNumber = document.querySelector('#progress-number');
const progressText = document.querySelector('#progress-text');
const remainingCount = document.querySelector('#remaining');
const shownCount = document.querySelector('#shown-count');

let tasks = loadTasks();
let filter = 'all';
let theme = document.documentElement.dataset.theme;
let draggedId = null;
let dropHint = null;
let pendingUndo = [];
let undoTimer;
let fallbackId = 0;

function showStorageStatus(error = false, message = 'Задачи хранятся в этом браузере') {
  storageNote.classList.toggle('has-error', error);
  storageText.textContent = message;
}

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return todoLogic.normalizeTasks(saved?.tasks);
  } catch {
    showStorageStatus(true, 'Не удалось прочитать данные из браузера');
    return [];
  }
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ tasks, theme }));
    showStorageStatus();
  } catch {
    const message = 'Изменения могут пропасть после перезагрузки';
    showStorageStatus(true, message);
    announce(message);
  }
}

function announce(message) {
  announcement.textContent = message;
}

function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `task-${Date.now()}-${++fallbackId}`;
}

function updateDate() {
  const now = new Date();
  const date = document.querySelector('#today');
  date.dateTime = new Intl.DateTimeFormat('sv-SE').format(now);
  date.textContent = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now);
}

function renderTheme() {
  document.documentElement.dataset.theme = theme;
  themeButton.querySelector('span').textContent = theme === 'dark' ? 'Светлая тема' : 'Тёмная тема';
}

function createRow(task) {
  const row = template.content.firstElementChild.cloneNode(true);
  row.dataset.id = task.id;
  return row;
}

function updateRow(row, task) {
  row.classList.toggle('is-completed', task.completed);
  row.classList.toggle('is-important', task.important);
  row.querySelector('.task-text').textContent = task.text;
  row.querySelector('.task-priority').hidden = !task.important;

  const checkbox = row.querySelector('input[type="checkbox"]');
  checkbox.checked = task.completed;
  const label = task.important ? `Важная задача. ${task.text}` : task.text;
  checkbox.setAttribute('aria-label', label);
  row.querySelector('.edit-button').setAttribute('aria-label', `Редактировать задачу «${task.text}»`);
  row.querySelector('.delete-button').setAttribute('aria-label', `Удалить задачу «${task.text}»`);
  row.querySelector('.handle').setAttribute('aria-label', `Переместить задачу «${task.text}» стрелками вверх и вниз`);
}

function renderEmpty(visibleCount) {
  emptyState.hidden = visibleCount > 0;
  emptyAction.hidden = true;
  if (visibleCount > 0) return;

  if (searchInput.value.trim()) {
    emptyTitle.textContent = 'Ничего не найдено';
    emptyDescription.textContent = 'Попробуйте другой запрос или сбросьте поиск';
    emptyAction.textContent = 'Сбросить поиск';
    emptyAction.hidden = false;
  } else if (tasks.length === 0) {
    emptyTitle.textContent = 'Задач пока нет';
    emptyDescription.textContent = 'Добавьте первую задачу или посмотрите, как работает список';
    emptyAction.textContent = 'Загрузить пример';
    emptyAction.hidden = false;
  } else if (filter === 'active') {
    emptyTitle.textContent = 'Все задачи выполнены';
    emptyDescription.textContent = 'Новые задачи появятся здесь';
  } else {
    emptyTitle.textContent = 'Выполненных задач пока нет';
    emptyDescription.textContent = 'Отмеченные задачи появятся здесь';
  }
}

function renderTasks() {
  const visible = todoLogic.filterTasks(tasks, filter, searchInput.value);
  const visibleIds = new Set(visible.map(task => task.id));
  const existing = new Map([...list.children].map(row => [row.dataset.id, row]));
  const previouslyFocused = document.activeElement;
  const focusWasInList = list.contains(previouslyFocused);

  for (const [id, row] of existing) {
    if (!visibleIds.has(id)) row.remove();
  }

  visible.forEach((task, index) => {
    const row = existing.get(task.id) ?? createRow(task);
    updateRow(row, task);

    const current = list.children[index];
    if (row !== current) list.insertBefore(row, current ?? null);
  });

  if (focusWasInList && document.activeElement !== previouslyFocused) {
    (previouslyFocused.isConnected ? previouslyFocused : newTaskInput).focus({ preventScroll: true });
  }

  renderEmpty(visible.length);
  const completed = tasks.filter(task => task.completed).length;
  const percentage = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
  progressRing.style.setProperty('--progress-value', `${percentage}%`);
  progressNumber.textContent = `${percentage}%`;
  progressText.textContent = `Выполнено ${completed} из ${tasks.length}`;
  remainingCount.textContent = `Осталось ${tasks.length - completed}`;
  shownCount.textContent = `Показано ${visible.length} из ${tasks.length}`;
  clearButton.disabled = completed === 0;
  for (const button of filterButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  }
}

function updateTasks(nextTasks) {
  tasks = nextTasks;
  renderTasks();
  save();
}

function startEditing(row) {
  if (row.querySelector('.task-edit')) return;

  const text = row.querySelector('.task-text');
  const input = document.createElement('input');
  const button = row.querySelector('.edit-button');
  input.type = 'text';
  input.className = 'task-edit';
  input.maxLength = Math.max(240, text.textContent.length);
  input.value = text.textContent;
  input.setAttribute('aria-label', 'Текст задачи');
  text.hidden = true;
  text.after(input);

  function finish(commit, restoreFocus = false) {
    const revised = input.value.trim();
    const changed = commit && revised && revised !== text.textContent;
    input.removeEventListener('blur', onBlur);
    input.remove();
    text.hidden = false;

    if (changed) {
      updateTasks(todoLogic.editTask(tasks, row.dataset.id, revised));
      announce('Текст задачи обновлён');
    }

    if (restoreFocus) (row.isConnected ? button : searchInput).focus();
  }

  function onBlur() {
    finish(true);
  }

  input.addEventListener('blur', onBlur);
  input.addEventListener('keydown', event => {
    if (event.isComposing) return;

    if (event.key === 'Enter' || event.key === 'Escape') {
      event.preventDefault();
      finish(event.key === 'Enter', true);
    }
  });
  input.focus();
  input.select();
}

function hideUndo() {
  const undoHadFocus = document.activeElement === undoButton;
  window.clearTimeout(undoTimer);
  pendingUndo = [];
  toast.hidden = true;
  if (undoHadFocus) newTaskInput.focus({ preventScroll: true });
}

function animateRemoval(ids) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const rows = [...list.children].filter(row => ids.has(row.dataset.id));
  const frames = rows.map(row => ({ row, bounds: row.getBoundingClientRect() }));

  for (const { row, bounds } of frames) {
    if (bounds.bottom < 0 || bounds.top > window.innerHeight) continue;

    const ghost = document.createElement('div');
    ghost.className = `${row.className} task-removal`;
    ghost.append(...row.cloneNode(true).children);
    ghost.inert = true;
    ghost.setAttribute('aria-hidden', 'true');
    Object.assign(ghost.style, {
      top: `${bounds.top}px`,
      left: `${bounds.left}px`,
      width: `${bounds.width}px`,
      height: `${bounds.height}px`,
    });
    document.body.append(ghost);
    const animation = ghost.animate(
      [{ opacity: 1, transform: 'translateX(0)' }, { opacity: 0, transform: 'translateX(12px)' }],
      { duration: 180, easing: 'ease-out' },
    );
    animation.finished.then(() => ghost.remove(), () => ghost.remove());
  }
}

function removeWithUndo(ids, message, focusTarget) {
  const { remaining, removed } = todoLogic.removeTasks(tasks, ids);
  if (!removed.length) return;

  window.clearTimeout(undoTimer);
  pendingUndo = removed;
  toastMessage.textContent = message;
  toast.hidden = false;
  announce(`${message}. Можно отменить`);
  animateRemoval(ids);
  updateTasks(remaining);
  if (focusTarget?.isConnected) focusTarget.focus({ preventScroll: true });
  undoTimer = window.setTimeout(hideUndo, 4000);
}

function updateDropHint(row, after) {
  if (dropHint) dropHint.classList.remove('drop-before', 'drop-after');
  dropHint = row;
  if (row) row.classList.add(after ? 'drop-after' : 'drop-before');
}

function finishDrag() {
  draggedId = null;
  updateDropHint(null);
  list.querySelector('.dragging')?.classList.remove('dragging');
}

document.querySelector('#task-form').addEventListener('submit', event => {
  event.preventDefault();
  const text = newTaskInput.value.trim();
  if (!text) {
    taskError.hidden = false;
    newTaskInput.setAttribute('aria-invalid', 'true');
    newTaskInput.focus();
    announce(taskError.textContent);
    return;
  }

  const important = importantButton.getAttribute('aria-pressed') === 'true';
  const id = createId();
  const next = todoLogic.addTask(tasks, text, important, id);
  if (!todoLogic.filterTasks(next, filter, searchInput.value).some(task => task.id === id)) {
    filter = 'all';
    searchInput.value = '';
  }
  newTaskInput.value = '';
  importantButton.setAttribute('aria-pressed', 'false');
  updateTasks(next);
  newTaskInput.focus();
  announce('Задача добавлена');
});

newTaskInput.addEventListener('input', () => {
  taskError.hidden = true;
  newTaskInput.removeAttribute('aria-invalid');
});

importantButton.addEventListener('click', () => {
  const pressed = importantButton.getAttribute('aria-pressed') === 'true';
  importantButton.setAttribute('aria-pressed', String(!pressed));
});

themeButton.addEventListener('click', () => {
  theme = theme === 'dark' ? 'light' : 'dark';
  renderTheme();
  save();
});

for (const button of filterButtons) {
  button.addEventListener('click', () => {
    filter = button.dataset.filter;
    renderTasks();
  });
}

searchInput.addEventListener('input', renderTasks);

emptyAction.addEventListener('click', () => {
  if (searchInput.value.trim()) {
    searchInput.value = '';
    renderTasks();
    searchInput.focus();
    return;
  }

  const examples = [
    { text: 'Подготовить материалы к встрече', important: true, completed: false },
    { text: 'Разобрать входящие письма', important: false, completed: false },
    { text: 'Записаться на тренировку', important: false, completed: false },
    { text: 'Собрать заметки за неделю', important: false, completed: true },
  ];
  filter = 'all';
  updateTasks(examples.map(task => ({ ...task, id: createId() })));
  newTaskInput.focus();
  announce('Пример загружен. Добавлено четыре задачи');
});

list.addEventListener('change', event => {
  if (!event.target.matches('input[type="checkbox"]')) return;

  const row = event.target.closest('.task');
  updateTasks(todoLogic.toggleTask(tasks, row.dataset.id));
});

list.addEventListener('click', event => {
  const button = event.target.closest('button');
  const row = button?.closest('.task');
  if (!row) return;

  if (button.matches('.delete-button')) {
    const neighbor = row.nextElementSibling ?? row.previousElementSibling;
    removeWithUndo(new Set([row.dataset.id]), 'Задача удалена', neighbor?.querySelector('.delete-button'));
  } else if (button.matches('.edit-button')) {
    startEditing(row);
  }
});

list.addEventListener('dblclick', event => {
  if (event.target.closest('.task-text')) startEditing(event.target.closest('.task'));
});

clearButton.addEventListener('click', () => {
  const ids = new Set(tasks.filter(task => task.completed).map(task => task.id));
  removeWithUndo(ids, 'Выполненные задачи удалены', newTaskInput);
});

undoButton.addEventListener('click', () => {
  const restored = todoLogic.restoreTasks(tasks, pendingUndo);
  const firstRestoredId = pendingUndo[0]?.task.id;
  hideUndo();
  updateTasks(restored);
  const row = [...list.children].find(item => item.dataset.id === firstRestoredId);
  (row?.querySelector('input[type="checkbox"]') ?? newTaskInput).focus({ preventScroll: true });
  announce('Удаление отменено');
});

list.addEventListener('keydown', event => {
  if (!event.target.matches('.handle') || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;

  event.preventDefault();
  const row = event.target.closest('.task');
  const down = event.key === 'ArrowDown';
  const target = down ? row.nextElementSibling : row.previousElementSibling;
  if (!target) return;

  updateTasks(todoLogic.moveTask(tasks, row.dataset.id, target.dataset.id, down));
  announce('Порядок задач изменён');
});

list.addEventListener('dragstart', event => {
  const handle = event.target.closest('.handle');
  if (!handle) return;

  const row = handle.closest('.task');
  draggedId = row.dataset.id;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', draggedId);
  event.dataTransfer.setDragImage(row, Math.min(row.clientWidth / 2, 120), row.clientHeight / 2);
  row.classList.add('dragging');
});

list.addEventListener('dragover', event => {
  const row = event.target.closest('.task');
  if (!draggedId) return;

  if (!row || row.dataset.id === draggedId) {
    updateDropHint(null);
    return;
  }

  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  const rect = row.getBoundingClientRect();
  updateDropHint(row, event.clientY > rect.top + rect.height / 2);
});

list.addEventListener('dragleave', event => {
  if (!list.contains(event.relatedTarget)) updateDropHint(null);
});

list.addEventListener('drop', event => {
  if (!draggedId || !dropHint) return;

  event.preventDefault();
  const next = todoLogic.moveTask(tasks, draggedId, dropHint.dataset.id, dropHint.classList.contains('drop-after'));
  finishDrag();
  if (next !== tasks) {
    updateTasks(next);
    announce('Порядок задач изменён');
  }
});

list.addEventListener('dragend', finishDrag);

updateDate();
renderTheme();
renderTasks();
