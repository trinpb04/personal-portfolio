import { useEffect, useSyncExternalStore } from 'react';

// Tiny hash router: #/ (hub), #/airflow (track), #/airflow/7 (lesson),
// #/airflow/glossary, #/sql/learn/<lesson>. Hash routing keeps every page a static file on Vercel.

function subscribe(cb) {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

const getHash = () => window.location.hash;

export function useRoute() {
  const hash = useSyncExternalStore(subscribe, getHash, () => '');
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  return { track: parts[0] || null, page: parts[1] || null, sub: parts[2] || null, key: hash };
}

export function href(...parts) {
  return '#/' + parts.filter((p) => p !== null && p !== undefined && p !== '').join('/');
}

export function useScrollTopOnChange(key) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [key]);
}

// Edit mode: open /learn/?edit once; it then stays on for this browser tab.
// /learn/?edit=0 (or the toolbar's exit button) turns it off.
const EDIT_KEY = 'learn-edit-mode';

export function initEditMode() {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.has('edit')) {
      if (params.get('edit') === '0') sessionStorage.removeItem(EDIT_KEY);
      else sessionStorage.setItem(EDIT_KEY, '1');
    }
    return sessionStorage.getItem(EDIT_KEY) === '1';
  } catch {
    return false;
  }
}

export function exitEditMode() {
  try {
    sessionStorage.removeItem(EDIT_KEY);
  } catch {
    /* ignore */
  }
  window.location.href = window.location.pathname + window.location.hash;
}
