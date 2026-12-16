import test from 'node:test';
import assert from 'node:assert/strict';

import {
  THEME_STORAGE_KEY,
  readStoredTheme,
  writeStoredTheme,
  getSystemPrefersDark,
  resolveInitialTheme,
  syncToggleButton,
  applyTheme,
  toggleTheme,
  initThemeToggle,
} from '../public/js/theme-toggle.js';

function createMockStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, val) {
      store.set(key, String(val));
    },
  };
}

function createMockDom(initialTheme = null) {
  const attrs = new Map();
  if (initialTheme) attrs.set('data-theme', initialTheme);

  const labelEl = { textContent: 'Dark' };
  const btnAttrs = new Map([
    ['aria-pressed', 'false'],
    ['aria-label', 'Switch to dark mode'],
    ['title', 'Switch to dark mode'],
  ]);
  const listeners = new Map();

  const toggleBtn = {
    dataset: {},
    setAttribute(k, v) {
      btnAttrs.set(k, String(v));
    },
    getAttribute(k) {
      return btnAttrs.get(k) ?? null;
    },
    querySelector(sel) {
      return sel === '.sg-theme-toggle-label' ? labelEl : null;
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    click() {
      for (const fn of listeners.get('click') || []) fn();
    },
  };

  const doc = {
    documentElement: {
      setAttribute(k, v) {
        attrs.set(k, String(v));
      },
      getAttribute(k) {
        return attrs.get(k) ?? null;
      },
    },
    getElementById(id) {
      return id === 'sgThemeToggle' ? toggleBtn : null;
    },
  };

  return { doc, toggleBtn, labelEl };
}

function createMockWin(prefersDark = false) {
  const mediaListeners = [];
  const winListeners = new Map();
  const mql = {
    matches: prefersDark,
    addEventListener(type, fn) {
      if (type === 'change') mediaListeners.push(fn);
    },
  };
  return {
    matchMedia(query) {
      assert.equal(query, '(prefers-color-scheme: dark)');
      return mql;
    },
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    emitMediaChange(matches) {
      mql.matches = matches;
      for (const fn of mediaListeners) fn({ matches });
    },
    emitStorage(key, newValue) {
      for (const fn of winListeners.get('storage') || []) fn({ key, newValue });
    },
  };
}

test('THEME_STORAGE_KEY is sg-theme and read/write handle valid and invalid values', () => {
  assert.equal(THEME_STORAGE_KEY, 'sg-theme');
  const storage = createMockStorage({ 'sg-theme': 'bogus' });
  assert.equal(readStoredTheme(storage), null);
  writeStoredTheme('dark', storage);
  assert.equal(readStoredTheme(storage), 'dark');
  writeStoredTheme('light', storage);
  assert.equal(readStoredTheme(storage), 'light');
});

test('resolveInitialTheme uses OS preference when no stored override exists', () => {
  const emptyStorage = createMockStorage();
  assert.equal(getSystemPrefersDark(createMockWin(true)), true);
  assert.equal(getSystemPrefersDark(createMockWin(false)), false);
  assert.equal(resolveInitialTheme({ storage: emptyStorage, win: createMockWin(true) }), 'dark');
  assert.equal(resolveInitialTheme({ storage: emptyStorage, win: createMockWin(false) }), 'light');
});

test('resolveInitialTheme gives stored override precedence over OS preference', () => {
  const darkStored = createMockStorage({ 'sg-theme': 'dark' });
  const lightStored = createMockStorage({ 'sg-theme': 'light' });
  assert.equal(resolveInitialTheme({ storage: darkStored, win: createMockWin(false) }), 'dark');
  assert.equal(resolveInitialTheme({ storage: lightStored, win: createMockWin(true) }), 'light');
});

test('applyTheme and syncToggleButton update data-theme, aria-pressed, and label', () => {
  const { doc, toggleBtn, labelEl } = createMockDom();
  const storage = createMockStorage();

  applyTheme('dark', { doc, storage, persist: false });
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(toggleBtn.getAttribute('aria-pressed'), 'true');
  assert.equal(toggleBtn.getAttribute('aria-label'), 'Switch to light mode');
  assert.equal(toggleBtn.getAttribute('title'), 'Switch to light mode');
  assert.equal(labelEl.textContent, 'Light');
  assert.equal(readStoredTheme(storage), null);

  syncToggleButton('light', doc);
  assert.equal(toggleBtn.getAttribute('aria-pressed'), 'false');
  assert.equal(toggleBtn.getAttribute('aria-label'), 'Switch to dark mode');
  assert.equal(labelEl.textContent, 'Dark');
});

test('toggleTheme flips current theme, updates DOM, and persists to storage', () => {
  const { doc, toggleBtn, labelEl } = createMockDom('light');
  const storage = createMockStorage();

  const next1 = toggleTheme({ doc, storage });
  assert.equal(next1, 'dark');
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(readStoredTheme(storage), 'dark');
  assert.equal(toggleBtn.getAttribute('aria-pressed'), 'true');
  assert.equal(labelEl.textContent, 'Light');

  const next2 = toggleTheme({ doc, storage });
  assert.equal(next2, 'light');
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'light');
  assert.equal(readStoredTheme(storage), 'light');
  assert.equal(toggleBtn.getAttribute('aria-pressed'), 'false');
  assert.equal(labelEl.textContent, 'Dark');
});

test('initThemeToggle binds click, OS change (when unstored), and storage sync', () => {
  const { doc, toggleBtn, labelEl } = createMockDom();
  const storage = createMockStorage();
  const win = createMockWin(false);

  initThemeToggle({ doc, win, storage });
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'light');

  // OS switches to dark while no stored override exists
  win.emitMediaChange(true);
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(labelEl.textContent, 'Light');

  // User clicks toggle -> persists light override
  toggleBtn.click();
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'light');
  assert.equal(readStoredTheme(storage), 'light');

  // OS changes no longer override stored user choice
  win.emitMediaChange(true);
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'light');

  // Cross-tab storage event updates theme
  win.emitStorage('sg-theme', 'dark');
  assert.equal(doc.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(toggleBtn.getAttribute('aria-pressed'), 'true');
});
