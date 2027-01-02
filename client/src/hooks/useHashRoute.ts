import { useCallback, useEffect, useState } from 'react';
import { isValidModuleId } from '@learn-about-ai/shared';

export type ModuleRoutePane =
  | { type: 'default' }
  | { type: 'section'; sectionId: string }
  | { type: 'lab' }
  | { type: 'quiz' };

export type AppRoute =
  | { view: 'profiles' }
  | { view: 'tree' }
  | { view: 'resources' }
  | { view: 'family' }
  | { view: 'module'; moduleId: string; pane: ModuleRoutePane };

export function parseHashRoute(hash: string): AppRoute {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const cleaned = raw.replace(/^\/+|\/+$/g, '');
  if (!cleaned) return { view: 'profiles' };

  const parts = cleaned.split('/').map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  });

  if (parts[0] === 'tree' && parts.length === 1) {
    return { view: 'tree' };
  }
  if (parts[0] === 'resources' && parts.length === 1) {
    return { view: 'resources' };
  }
  if (parts[0] === 'family' && parts.length === 1) {
    return { view: 'family' };
  }
  if (parts[0] === 'module' && parts.length >= 2 && isValidModuleId(parts[1])) {
    const moduleId = parts[1];
    if (parts.length === 2) {
      return { view: 'module', moduleId, pane: { type: 'default' } };
    }
    if (parts.length === 3 && parts[2] === 'lab') {
      return { view: 'module', moduleId, pane: { type: 'lab' } };
    }
    if (parts.length === 3 && parts[2] === 'quiz') {
      return { view: 'module', moduleId, pane: { type: 'quiz' } };
    }
    if (parts.length === 4 && parts[2] === 'section' && parts[3]) {
      return { view: 'module', moduleId, pane: { type: 'section', sectionId: parts[3] } };
    }
  }

  return { view: 'profiles' };
}

export function formatHashRoute(route: AppRoute): string {
  switch (route.view) {
    case 'profiles':
      return '#/';
    case 'tree':
      return '#/tree';
    case 'resources':
      return '#/resources';
    case 'family':
      return '#/family';
    case 'module': {
      const base = `#/module/${encodeURIComponent(route.moduleId)}`;
      if (route.pane.type === 'lab') return `${base}/lab`;
      if (route.pane.type === 'quiz') return `${base}/quiz`;
      if (route.pane.type === 'section') {
        return `${base}/section/${encodeURIComponent(route.pane.sectionId)}`;
      }
      return base;
    }
  }
}

export function useHashRoute() {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute(window.location.hash));

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: AppRoute, options?: { replace?: boolean }) => {
    const nextHash = formatHashRoute(next);
    if (options?.replace) {
      window.history.replaceState(null, '', nextHash);
    } else if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setRoute(next);
  }, []);

  return { route, navigate };
}
