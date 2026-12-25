import type { Todo } from '../core/todo';
import { TodoItem } from './TodoItem';

interface TodoListProps {
  readonly todos: readonly Todo[];
  readonly pendingIds?: ReadonlySet<number>;
  readonly onToggle: (todo: Todo) => void;
  readonly onDelete: (id: number) => void;
}

export function TodoList({
  todos,
  pendingIds,
  onToggle,
  onDelete,
}: TodoListProps) {
  if (todos.length === 0) {
    return <p className="empty-hint">暂无待办任务</p>;
  }
  return (
    <ul className="todo-list">
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          busy={pendingIds?.has(todo.id) ?? false}
          onToggle={onToggle}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
