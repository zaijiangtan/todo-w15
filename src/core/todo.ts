export interface Todo {
  readonly id: number;
  readonly text: string;
  readonly completed: boolean;
}

export interface TodoStats {
  readonly total: number;
  readonly completed: number;
  readonly active: number;
}

export type Filter = 'all' | 'active' | 'completed';

export const MAX_TODO_LENGTH = 50;

export function isTodo(value: unknown): value is Todo {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'number' &&
    Number.isFinite(record.id) &&
    typeof record.text === 'string' &&
    record.text.trim().length > 0 &&
    typeof record.completed === 'boolean'
  );
}

export function isTodoArray(value: unknown): value is Todo[] {
  return Array.isArray(value) && value.every(isTodo);
}

export function isTodoStats(value: unknown): value is TodoStats {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.total === 'number' &&
    Number.isFinite(record.total) &&
    typeof record.completed === 'number' &&
    Number.isFinite(record.completed) &&
    typeof record.active === 'number' &&
    Number.isFinite(record.active)
  );
}

export function isFilter(value: string | null): value is Filter {
  return value === 'all' || value === 'active' || value === 'completed';
}

export function addLocal(todos: readonly Todo[], text: string): readonly Todo[] {
  const clean = text.trim().slice(0, MAX_TODO_LENGTH);
  if (clean.length === 0) return todos;
  const maxId = todos.reduce((acc, item) => Math.max(acc, item.id), 0);
  return [...todos, { id: maxId + 1, text: clean, completed: false }];
}

export function toggleLocal(todos: readonly Todo[], id: number): readonly Todo[] {
  return todos.map((item) =>
    item.id === id ? { ...item, completed: !item.completed } : item,
  );
}

export function removeLocal(todos: readonly Todo[], id: number): readonly Todo[] {
  return todos.filter((item) => item.id !== id);
}
