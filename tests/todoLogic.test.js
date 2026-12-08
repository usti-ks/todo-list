'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {
  addTask, toggleTask, editTask, removeTasks, restoreTasks, moveTask, filterTasks, normalizeTasks,
} = require('../todoLogic.js');

const first = { id: 'a', text: 'Разобрать письма', important: true, completed: false };
const second = { id: 'b', text: 'Собрать заметки', important: false, completed: true };
const third = { id: 'c', text: 'Записаться на тренировку', important: false, completed: false };
const tasks = Object.freeze([Object.freeze(first), Object.freeze(second), Object.freeze(third)]);

test('добавление обрезает пробелы, сохраняет приоритет и добавляет задачу в конец', () => {
  const result = addTask(tasks, '  Купить хлеб  ', true, 'd');
  assert.deepEqual(result, [...tasks, { id: 'd', text: 'Купить хлеб', important: true, completed: false }]);
});

test('пустая строка и строка из пробелов не создают задачу', () => {
  assert.strictEqual(addTask(tasks, ' \t ', false, 'd'), tasks);
  assert.strictEqual(addTask(tasks, '', false, 'd'), tasks);
});

test('статус задачи переключается в обе стороны', () => {
  const updated = toggleTask(tasks, 'a');
  assert.deepEqual(updated, [{ ...first, completed: true }, second, third]);
  assert.deepEqual(toggleTask(updated, 'a'), tasks);
});

test('редактирование меняет только текст выбранной задачи', () => {
  assert.deepEqual(editTask(tasks, 'b', '  Новые заметки  '), [first, { ...second, text: 'Новые заметки' }, third]);
  assert.strictEqual(editTask(tasks, 'b', '   '), tasks);
});

test('после удаления задача возвращается на прежнее место, сохраняя статус', () => {
  const result = removeTasks(tasks, new Set(['b']));
  assert.deepEqual(result.remaining, [first, third]);
  assert.deepEqual(restoreTasks(result.remaining, result.removed), tasks);
});

test('пакетная отмена сохраняет исходный порядок и новые задачи', () => {
  const result = removeTasks(tasks, new Set(['a', 'b']));
  const withAdded = addTask(result.remaining, 'Купить хлеб', false, 'd');
  assert.deepEqual(restoreTasks(withAdded, result.removed).map(task => task.id), ['a', 'b', 'c', 'd']);
});

test('повторная отмена удаления не дублирует задачи', () => {
  const { removed } = removeTasks(tasks, new Set(['a']));
  assert.deepEqual(restoreTasks(tasks, removed), tasks);
});

test('порядок меняется при переносе задачи вверх и вниз', () => {
  assert.deepEqual(moveTask(tasks, 'c', 'a'), [third, first, second]);
  assert.deepEqual(moveTask(tasks, 'a', 'c', true), [second, third, first]);
  assert.deepEqual(moveTask(tasks, 'a', 'b', true), [second, first, third]);
});

test('недоступная цель и перенос на себя сохраняют порядок', () => {
  assert.strictEqual(moveTask(tasks, 'a', 'z'), tasks);
  assert.strictEqual(moveTask(tasks, 'b', 'b', true), tasks);
  assert.strictEqual(moveTask(tasks, 'a', 'b'), tasks);
});

test('поиск игнорирует регистр и учитывает выбранный фильтр', () => {
  assert.deepEqual(filterTasks(tasks, 'completed', '  ЗАМЕТКИ '), [second]);
  assert.deepEqual(filterTasks(tasks, 'active', 'заметки'), []);
  assert.deepEqual(filterTasks(tasks, 'all', 'РАЗОБРАТЬ'), [first]);
  assert.deepEqual(filterTasks(tasks, 'active', ''), [first, third]);
});

test('хранение принимает задачи без приоритета и пропускает испорченные записи', () => {
  const saved = [null, { id: 'b', text: ' Собрать заметки ', completed: true }, second, { id: '', text: 'X' }, first];
  assert.deepEqual(normalizeTasks(saved), [second, first]);
  assert.deepEqual(normalizeTasks({}), []);
});
