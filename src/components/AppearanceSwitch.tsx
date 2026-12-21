import { useLayoutEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const storageKey = 'legacy-review-studio.appearance';
type Appearance = 'bright' | 'dark';

export function AppearanceSwitch() {
  const [appearance, setAppearance] = useState<Appearance>(() => {
    try {
      return localStorage.getItem(storageKey) === 'dark' ? 'dark' : 'bright';
    } catch {
      return 'bright';
    }
  });

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = appearance;
  }, [appearance]);

  function select(next: Appearance) {
    setAppearance(next);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // Switching still works for this session when browser storage is blocked.
    }
  }

  return <div className="appearance-switch" role="group" aria-label="Appearance">
    <button type="button" aria-pressed={appearance === 'bright'} onClick={() => select('bright')}>
      <Sun size={14} aria-hidden="true" /> Bright
    </button>
    <button type="button" aria-pressed={appearance === 'dark'} onClick={() => select('dark')}>
      <Moon size={14} aria-hidden="true" /> Dark
    </button>
  </div>;
}
