import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { isFilter, type Filter } from '../core/todo';
import { useTheme } from '../context/ThemeContext';
import { useTodos } from '../hooks/useTodos';
import { useStats } from '../hooks/useStats';
import { TodoForm } from '../components/TodoForm';
import { TodoList } from '../components/TodoList';

const FILTERS: readonly { readonly key: Filter; readonly label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'active', label: '未完成' },
  { key: 'completed', label: '已完成' },
];

export function TodoPage() {
  const { theme, setTheme } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawFilter = searchParams.get('filter');
  const filter: Filter = isFilter(rawFilter) ? rawFilter : 'all';

  const todosQuery = useMemo(() => {
    const p = new URLSearchParams();
    const fail = searchParams.get('fail');
    const delay = searchParams.get('delay');
    if (fail) p.set('fail', fail);
    if (delay) p.set('delay', delay);
    return p.toString();
  }, [searchParams]);

  const statsQuery = useMemo(() => {
    const p = new URLSearchParams();
    const statsFail = searchParams.get('statsFail');
    if (statsFail) p.set('fail', statsFail);
    return p.toString();
  }, [searchParams]);

  const {
    stats,
    loading: statsLoading,
    error: statsError,
    refresh: refreshStats,
  } = useStats(statsQuery);

  const {
    todos,
    loading,
    error,
    submitting,
    mutationError,
    pendingIds,
    retry,
    addTodo,
    toggleTodo,
    removeTodo,
  } = useTodos({
    filter,
    query: todosQuery,
    onMutated: refreshStats,
  });

  const handleFilterChange = (next: Filter) => {
    const nextParams = new URLSearchParams(searchParams);
    if (next === 'all') nextParams.delete('filter');
    else nextParams.set('filter', next);
    setSearchParams(nextParams);
  };

  return (
    <main className="container" data-theme={theme}>
      <h1>V5.0 React 待办列表</h1>
      <div className="home-actions" style={{ marginTop: 0, marginBottom: 8 }}>
        <button
          type="button"
          className="btn"
          onClick={() =>
            setTheme((current) => (current === 'light' ? 'dark' : 'light'))
          }
        >
          {theme === 'light' ? '切换为深色主题' : '切换为浅色主题'}
        </button>
        <button type="button" className="btn" onClick={retry} disabled={loading}>
          刷新列表
        </button>
      </div>
      <p className="subtitle">数据来自 Mock API（/api/todos 与 /api/stats）。</p>

      <section className="stats-bar" aria-label="任务统计">
        {statsLoading ? (
          <span className="summary">统计加载中...</span>
        ) : statsError ? (
          <div className="stats-error" role="alert">
            <span>统计加载失败：{statsError}</span>
            <button type="button" className="btn btn-sm" onClick={refreshStats}>
              重试统计
            </button>
          </div>
        ) : stats ? (
          <span className="summary">
            服务端统计：共 {stats.total} 项 · 未完成 {stats.active} 项 · 已完成{' '}
            {stats.completed} 项
          </span>
        ) : null}
      </section>

      <TodoForm onAdd={addTodo} submitting={submitting} />

      {mutationError && (
        <p className="error-banner" role="alert">
          {mutationError}
        </p>
      )}

      <div className="filter-row" role="group" aria-label="筛选任务">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={
              filter === item.key ? 'btn filter-btn active' : 'btn filter-btn'
            }
            onClick={() => handleFilterChange(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="todo-card">
        {loading ? (
          <p className="loading-hint" role="status">
            正在从 /api/todos 加载任务...
          </p>
        ) : error ? (
          <div className="error-state" role="alert">
            <p className="error-banner">{error}</p>
            <button type="button" className="btn" onClick={retry}>
              重新加载
            </button>
          </div>
        ) : (
          <TodoList
            todos={todos}
            pendingIds={pendingIds}
            onToggle={toggleTodo}
            onDelete={removeTodo}
          />
        )}
      </div>
    </main>
  );
}
