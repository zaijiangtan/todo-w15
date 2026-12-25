import { memo } from 'react';
import type { Todo } from '../core/todo';
import { useTheme } from '../context/ThemeContext';

interface TodoItemProps {
  readonly todo: Todo;
  readonly busy?: boolean;
  readonly onToggle: (todo: Todo) => void;
  readonly onDelete: (id: number) => void;
}

export const TodoItem = memo(function TodoItem({
  todo,
  busy = false,
  onToggle,
  onDelete,
}: TodoItemProps) {
  const { theme } = useTheme();
  return (
    <li
      data-id={todo.id}
      data-theme={theme}
      className={todo.completed ? 'todo-item completed' : 'todo-item'}
    >
      <span className="todo-text">{todo.text}</span>
      <div className="todo-actions">
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={() => onToggle(todo)}
        >
          {todo.completed ? '撤销' : '完成'}
        </button>
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={() => onDelete(todo.id)}
        >
          删除
        </button>
      </div>
    </li>
  );
});
