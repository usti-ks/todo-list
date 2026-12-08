'use strict';

const todoLogic = (() => {
  function addTask(tasks, text, important, id) {
    const trimmed = text.trim();
    if (!trimmed) return tasks;

    return [...tasks, { id, text: trimmed, important, completed: false }];
  }

  function toggleTask(tasks, id) {
    return tasks.map(task => task.id === id ? { ...task, completed: !task.completed } : task);
  }

  function editTask(tasks, id, text) {
    const trimmed = text.trim();
    if (!trimmed) return tasks;

    return tasks.map(task => task.id === id && task.text !== trimmed
      ? { ...task, text: trimmed }
      : task);
  }

  function removeTasks(tasks, ids) {
    const removed = [];
    const remaining = tasks.filter((task, index) => {
      if (!ids.has(task.id)) return true;

      removed.push({ task, index, nextId: tasks[index + 1]?.id });
      return false;
    });

    return { remaining, removed };
  }

  function restoreTasks(tasks, removed) {
    const restored = [...tasks];

    for (const { task, index, nextId } of removed) {
      if (restored.some(item => item.id === task.id)) continue;

      const nextIndex = restored.findIndex(item => item.id === nextId);
      restored.splice(nextIndex < 0 ? index : nextIndex, 0, task);
    }

    return restored;
  }

  function moveTask(tasks, id, targetId, after = false) {
    if (id === targetId) return tasks;

    const from = tasks.findIndex(task => task.id === id);
    const target = tasks.findIndex(task => task.id === targetId);
    if (from < 0 || target < 0) return tasks;

    const to = target + Number(after) - Number(from < target);
    if (from === to) return tasks;

    const reordered = [...tasks];
    const [task] = reordered.splice(from, 1);
    reordered.splice(to, 0, task);
    return reordered;
  }

  function filterTasks(tasks, filter, query) {
    const search = query.trim().toLocaleLowerCase('ru');

    return tasks.filter(task => {
      if (filter === 'active' && task.completed) return false;
      if (filter === 'completed' && !task.completed) return false;

      return task.text.toLocaleLowerCase('ru').includes(search);
    });
  }

  function normalizeTasks(value) {
    if (!Array.isArray(value)) return [];

    const ids = new Set();
    const tasks = [];

    for (const item of value) {
      if (typeof item?.id !== 'string' || !item.id || ids.has(item.id)) continue;
      if (typeof item.text !== 'string' || !item.text.trim()) continue;

      ids.add(item.id);
      tasks.push({
        id: item.id,
        text: item.text.trim(),
        completed: item.completed === true,
        important: item.important === true,
      });
    }

    return tasks;
  }

  return { addTask, toggleTask, editTask, removeTasks, restoreTasks, moveTask, filterTasks, normalizeTasks };
})();

if (typeof module !== 'undefined') module.exports = todoLogic;
