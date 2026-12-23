import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../../context/ThemeContext.jsx'

export default function ThemeToggle({ className = '' }) {
  const { isDark, toggleTheme } = useTheme()

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isDark}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border border-line-strong bg-surface p-1 text-xs font-medium text-ink transition luxury-shadow cursor-pointer ${className}`}
    >
      <span
        aria-hidden="true"
        className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
          !isDark
            ? 'bg-gold-btn text-gold-btn-ink'
            : 'text-ink-muted hover:text-ink'
        }`}
      >
        <Sun className="h-3.5 w-3.5" />
      </span>
      <span
        aria-hidden="true"
        className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
          isDark
            ? 'bg-gold-btn text-gold-btn-ink'
            : 'text-ink-muted hover:text-ink'
        }`}
      >
        <Moon className="h-3.5 w-3.5" />
      </span>
    </button>
  )
}
