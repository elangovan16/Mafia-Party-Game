import { useUI } from '@/context/UIContext';

export function ThemeToggle() {
  const { toggleTheme } = useUI();
  return (
    <button
      id="theme-toggle"
      className="theme-toggle-btn"
      aria-label="Toggle Theme"
      onClick={toggleTheme}
    >
      <span className="icon-sun">☀️</span>
      <span className="icon-moon">🌙</span>
    </button>
  );
}
