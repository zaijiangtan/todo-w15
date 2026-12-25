import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

export function HomePage() {
  const { theme } = useTheme();

  return (
    <main className="container" data-theme={theme}>
      <section className="home-card">
        <h1>V5.0 React 待办列表</h1>
        <p className="subtitle">
          本周在 V4.0 多页面工程基础上对接 Mock API（/api/todos、/api/stats），完善错误处理、
          AbortController 取消竞态、防重复提交与独立统计 Hook。
        </p>
        <p className="summary">
          路由：<span className="meta-path">/</span> ·{' '}
          <span className="meta-path">/todos</span> ·{' '}
          <span className="meta-path">/archive</span> ·{' '}
          <span className="meta-path">*</span>
        </p>
        <div className="home-actions">
          <Link to="/todos" className="btn btn-primary">
            进入待办列表
          </Link>
          <Link to="/archive" className="btn">
            独立内存演示页
          </Link>
        </div>
      </section>
    </main>
  );
}
