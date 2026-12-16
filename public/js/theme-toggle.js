export const THEME_STORAGE_KEY = 'sg-theme';

function getDefaultStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function readStoredTheme(storage = getDefaultStorage()) {
  if (!storage || typeof storage.getItem !== 'function') return null;
  try {
    const raw = storage.getItem(THEME_STORAGE_KEY);
    return raw === 'dark' || raw === 'light' ? raw : null;
  } catch {
    return null;
  }
}

export function writeStoredTheme(theme, storage = getDefaultStorage()) {
  if (!storage || typeof storage.setItem !== 'function') return false;
  if (theme !== 'dark' && theme !== 'light') return false;
  try {
    storage.setItem(THEME_STORAGE_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

export function getSystemPrefersDark(win = typeof window !== 'undefined' ? window : null) {
  try {
    return Boolean(win?.matchMedia?.('(prefers-color-scheme: dark)')?.matches);
  } catch {
    return false;
  }
}

export function resolveInitialTheme({ storage = getDefaultStorage(), win = typeof window !== 'undefined' ? window : null } = {}) {
  const stored = readStoredTheme(storage);
  if (stored) return stored;
  return getSystemPrefersDark(win) ? 'dark' : 'light';
}

export function syncToggleButton(theme, doc = typeof document !== 'undefined' ? document : null) {
  const btn = doc?.getElementById?.('sgThemeToggle');
  if (!btn) return;
  const isDark = theme === 'dark';
  const actionLabel = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
  btn.setAttribute('aria-label', actionLabel);
  btn.setAttribute('title', actionLabel);
  const labelEl = btn.querySelector?.('.sg-theme-toggle-label');
  if (labelEl) {
    labelEl.textContent = isDark ? 'Light' : 'Dark';
  }
}

export function applyTheme(
  theme,
  {
    doc = typeof document !== 'undefined' ? document : null,
    storage = getDefaultStorage(),
    persist = false,
  } = {}
) {
  const normalized = theme === 'dark' ? 'dark' : 'light';
  doc?.documentElement?.setAttribute?.('data-theme', normalized);
  syncToggleButton(normalized, doc);
  if (persist) {
    writeStoredTheme(normalized, storage);
  }
  return normalized;
}

export function toggleTheme({
  doc = typeof document !== 'undefined' ? document : null,
  storage = getDefaultStorage(),
} = {}) {
  const current = doc?.documentElement?.getAttribute?.('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  return applyTheme(next, { doc, storage, persist: true });
}

function bindMediaListener(win, doc, storage) {
  try {
    const mql = win?.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mql || typeof mql.addEventListener !== 'function') return;
    mql.addEventListener('change', (event) => {
      if (readStoredTheme(storage)) return;
      applyTheme(event.matches ? 'dark' : 'light', { doc, storage, persist: false });
    });
  } catch {
    // Ignore environments without matchMedia listener support
  }
}

function bindStorageListener(win, doc, storage) {
  if (!win || typeof win.addEventListener !== 'function') return;
  win.addEventListener('storage', (event) => {
    if (event?.key !== THEME_STORAGE_KEY) return;
    const next = event.newValue === 'dark' || event.newValue === 'light'
      ? event.newValue
      : resolveInitialTheme({ storage, win });
    applyTheme(next, { doc, storage, persist: false });
  });
}

export function initThemeToggle({
  doc = typeof document !== 'undefined' ? document : null,
  win = typeof window !== 'undefined' ? window : null,
  storage = getDefaultStorage(),
} = {}) {
  const initial = resolveInitialTheme({ storage, win });
  applyTheme(initial, { doc, storage, persist: false });

  const btn = doc?.getElementById?.('sgThemeToggle');
  if (btn && btn.dataset?.themeBound !== '1') {
    if (btn.dataset) btn.dataset.themeBound = '1';
    btn.addEventListener('click', () => {
      toggleTheme({ doc, storage });
    });
  }

  if (doc?.documentElement && !doc.documentElement._sgThemeListenersBound) {
    doc.documentElement._sgThemeListenersBound = true;
    bindMediaListener(win, doc, storage);
    bindStorageListener(win, doc, storage);
  }

  return initial;
}
