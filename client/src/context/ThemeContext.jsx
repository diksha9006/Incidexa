import { createContext, useCallback, useContext, useMemo, useState } from 'react';

// Light / dark theme. The choice is only a display preference, so it is kept in the
// browser (localStorage). Everything else in Incidexa is stored in MongoDB.
const KEY = 'incidexa-theme';
const ThemeContext = createContext({ theme: 'light', toggleTheme: () => {} });

// index.html sets data-theme before React loads, so we just read it here.
const initialTheme = () => document.documentElement.dataset.theme || 'light';

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(initialTheme);

  const toggleTheme = useCallback(() => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next; // set before re-render so charts read new colours
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode: the theme still works for this visit */
    }
    setThemeState(next);
  }, []);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
