import { Link, useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

export function NotFoundPage() {
  const { theme } = useTheme();
  const location = useLocation();

  return (
    <main className="container" data-theme={theme}>
      <section className="notfound-card">
        <h1>404 页面未找到</h1>
        <p className="subtitle">
          路径 <span className="meta-path">{location.pathname}</span> 未匹配到任何路由。
        </p>
        <div className="home-actions">
          <Link to="/" className="btn btn-primary">
            返回首页
          </Link>
          <Link to="/todos" className="btn">
            前往待办列表
          </Link>
        </div>
      </section>
    </main>
  );
}
