import { useCallback, useState } from 'react';
import {
  addLocal,
  removeLocal,
  toggleLocal,
  type Todo,
} from '../core/todo';
import { useTheme } from '../context/ThemeContext';
import { TodoForm } from '../components/TodoForm';
import { TodoList } from '../components/TodoList';

export function ArchivePage() {
  const { theme } = useTheme();
  const [todos, setTodos] = useState<readonly Todo[]>([]);

  const handleAdd = useCallback((text: string) => {
    setTodos((prev) => addLocal(prev, text));
  }, []);

  const handleToggle = useCallback((todo: Todo) => {
    setTodos((prev) => toggleLocal(prev, todo.id));
  }, []);

  const handleDelete = useCallback((id: number) => {
    setTodos((prev) => removeLocal(prev, id));
  }, []);

  return (
    <main className="container" data-theme={theme}>
      <h1>独立内存演示页</h1>
      <p className="subtitle">
        仅用于验证页面状态与 /api/todos 互不影响，离开后清空，不发起 API 请求。
      </p>
      <TodoForm onAdd={handleAdd} />
      <div className="todo-card">
        <TodoList
          todos={todos}
          onToggle={handleToggle}
          onDelete={handleDelete}
        />
      </div>
    </main>
  );
}
