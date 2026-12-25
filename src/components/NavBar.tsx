import { NavLink } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

export function NavBar() {
  const { theme, setTheme } = useTheme();

  return (
    <header className="container site-nav">
      <nav className="nav-links" aria-label="主导航">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            isActive ? 'nav-link active' : 'nav-link'
          }
        >
          首页
        </NavLink>
        <NavLink
          to="/todos"
          className={({ isActive }) =>
            isActive ? 'nav-link active' : 'nav-link'
          }
        >
          待办列表
        </NavLink>
        <NavLink
          to="/archive"
          className={({ isActive }) =>
            isActive ? 'nav-link active' : 'nav-link'
          }
        >
          独立演示页
        </NavLink>
      </nav>
      <button
        type="button"
        className="btn"
        onClick={() =>
          setTheme((current) => (current === 'light' ? 'dark' : 'light'))
        }
      >
        当前：{theme === 'light' ? '浅色' : '深色'}
      </button>
    </header>
  );
}
