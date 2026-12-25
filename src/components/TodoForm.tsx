import { useState, type FormEvent } from 'react';
import { MAX_TODO_LENGTH } from '../core/todo';

interface TodoFormProps {
  readonly onAdd: (text: string) => Promise<boolean> | void;
  readonly submitting?: boolean;
}

export function TodoForm({ onAdd, submitting = false }: TodoFormProps) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const trimmed = text.trim();
    if (trimmed.length === 0) {
      setError('请输入待办内容');
      return;
    }
    if (trimmed.length > MAX_TODO_LENGTH) {
      setError(`待办内容最多 ${MAX_TODO_LENGTH} 字`);
      return;
    }
    setError('');
    const result = await onAdd(trimmed);
    if (result !== false) {
      setText('');
    }
  };

  return (
    <form className="todo-form" onSubmit={handleSubmit} noValidate>
      <div className="form-row">
        <input
          type="text"
          value={text}
          maxLength={MAX_TODO_LENGTH}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError('');
          }}
          placeholder={`输入待办内容，最多${MAX_TODO_LENGTH}字`}
          aria-label="待办内容"
        />
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? '提交中...' : '添加'}
        </button>
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
