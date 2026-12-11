/**
 * A tiny hash router: #/lab?op=rotate&angle=90 → { path: '/lab', query }.
 * Hash routing works on GitHub Pages without any server configuration.
 */
import { useEffect, useState } from 'react';

export interface Route {
  path: string;
  query: URLSearchParams;
  /** Changes on every real navigation (not on our own replaceQuery calls). */
  id: number;
}

let navId = 0;

export const parseHash = (hash: string): Route => {
  const h = hash.replace(/^#/, '') || '/';
  const [path, q = ''] = h.split('?');
  return { path: path || '/', query: new URLSearchParams(q), id: ++navId };
};

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

/** Update the query part of the current hash without adding a history entry. */
export const replaceQuery = (path: string, query: URLSearchParams) => {
  const q = query.toString();
  const url = `${window.location.pathname}${window.location.search}#${path}${q ? `?${q}` : ''}`;
  window.history.replaceState(null, '', url);
};
