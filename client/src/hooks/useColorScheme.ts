import { useCallback, useEffect, useState } from 'react';

export type ColorSchemePref = 'system' | 'light' | 'dark';

function readInitialScheme(): ColorSchemePref {
  try {
    const val = localStorage.getItem('color-scheme');
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // ignore storage errors
  }
  return 'system';
}

function applyColorScheme(pref: ColorSchemePref): void {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const metaVal = pref === 'system' ? 'light dark' : pref;
  if (meta) meta.setAttribute('content', metaVal);
  try {
    if (pref === 'system') localStorage.removeItem('color-scheme');
    else localStorage.setItem('color-scheme', pref);
  } catch {
    // ignore storage errors
  }
}

export function useColorScheme() {
  const [schemePref, setSchemePref] = useState<ColorSchemePref>(() => readInitialScheme());

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        const next = readInitialScheme();
        setSchemePref(next);
        applyColorScheme(next);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setScheme = useCallback((next: ColorSchemePref) => {
    setSchemePref(next);
    applyColorScheme(next);
  }, []);

  return { schemePref, setScheme };
}
