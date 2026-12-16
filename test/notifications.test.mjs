import test from 'node:test';
import assert from 'node:assert/strict';

import {
  NOTIF_STORAGE_KEY,
  readLastSeen,
  writeLastSeen,
  getUnreadEvents,
  formatRelativeTime,
} from '../public/js/notifications.js';

function createMockStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    store,
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, val) {
      store.set(key, String(val));
    },
  };
}

function createThrowingStorage() {
  return {
    getItem() {
      throw new Error('storage blocked');
    },
    setItem() {
      throw new Error('storage blocked');
    },
  };
}

test('NOTIF_STORAGE_KEY is the sg-notif-last-seen storage key', () => {
  assert.equal(NOTIF_STORAGE_KEY, 'sg-notif-last-seen');
});

test('readLastSeen returns the stored value', () => {
  const storage = createMockStorage({ [NOTIF_STORAGE_KEY]: 'evt-42' });
  assert.equal(readLastSeen(storage), 'evt-42');
});

test('readLastSeen returns null when nothing is stored', () => {
  assert.equal(readLastSeen(createMockStorage()), null);
  assert.equal(readLastSeen(createMockStorage({ [NOTIF_STORAGE_KEY]: '' })), null);
});

test('readLastSeen returns null when storage is missing or unusable', () => {
  assert.equal(readLastSeen(null), null);
  assert.equal(readLastSeen(undefined), null);
  assert.equal(readLastSeen({}), null);
});

test('readLastSeen returns null when storage throws', () => {
  assert.equal(readLastSeen(createThrowingStorage()), null);
});

test('writeLastSeen stores the value under NOTIF_STORAGE_KEY and returns true', () => {
  const storage = createMockStorage();
  assert.equal(writeLastSeen('evt-7', storage), true);
  assert.equal(storage.store.get(NOTIF_STORAGE_KEY), 'evt-7');
  assert.equal(readLastSeen(storage), 'evt-7');
});

test('writeLastSeen returns false when storage is missing', () => {
  assert.equal(writeLastSeen('evt-7', null), false);
  assert.equal(writeLastSeen('evt-7', {}), false);
});

test('writeLastSeen returns false when storage throws', () => {
  assert.equal(writeLastSeen('evt-7', createThrowingStorage()), false);
});

const EVENTS = [
  { id: 'evt-c', timestamp: '2026-12-16T12:00:00.000Z', title: 'Newest' },
  { id: 'evt-b', timestamp: '2026-12-15T12:00:00.000Z', title: 'Middle' },
  { id: 'evt-a', timestamp: '2026-12-14T12:00:00.000Z', title: 'Oldest' },
];

test('getUnreadEvents returns [] for empty or non-array input', () => {
  assert.deepEqual(getUnreadEvents([], null), []);
  assert.deepEqual(getUnreadEvents(null, null), []);
  assert.deepEqual(getUnreadEvents(undefined, 'evt-a'), []);
});

test('getUnreadEvents returns all events when there is no lastSeen', () => {
  assert.deepEqual(getUnreadEvents(EVENTS, null), EVENTS);
  assert.deepEqual(getUnreadEvents(EVENTS, undefined), EVENTS);
  assert.deepEqual(getUnreadEvents(EVENTS, ''), EVENTS);
});

test('getUnreadEvents returns events newer than the lastSeen timestamp', () => {
  assert.deepEqual(getUnreadEvents(EVENTS, '2026-12-15T12:00:00.000Z'), [EVENTS[0]]);
  assert.deepEqual(getUnreadEvents(EVENTS, '2026-12-13T12:00:00.000Z'), EVENTS);
  assert.deepEqual(getUnreadEvents(EVENTS, '2026-12-17T12:00:00.000Z'), []);
});

test('getUnreadEvents returns events before the matching id when lastSeen is an id', () => {
  assert.deepEqual(getUnreadEvents(EVENTS, 'evt-b'), [EVENTS[0]]);
  assert.deepEqual(getUnreadEvents(EVENTS, 'evt-c'), []);
  assert.deepEqual(getUnreadEvents(EVENTS, 'evt-missing'), EVENTS);
});

const NOW = Date.parse('2026-12-16T12:00:00.000Z');

function isoMsAgo(ms) {
  return new Date(NOW - ms).toISOString();
}

test('formatRelativeTime says just now for under a minute', () => {
  assert.equal(formatRelativeTime(isoMsAgo(0), NOW), 'just now');
  assert.equal(formatRelativeTime(isoMsAgo(30_000), NOW), 'just now');
});

test('formatRelativeTime formats minutes', () => {
  assert.equal(formatRelativeTime(isoMsAgo(5 * 60_000), NOW), '5m ago');
  assert.equal(formatRelativeTime(isoMsAgo(59 * 60_000), NOW), '59m ago');
});

test('formatRelativeTime formats hours', () => {
  assert.equal(formatRelativeTime(isoMsAgo(60 * 60_000), NOW), '1h ago');
  assert.equal(formatRelativeTime(isoMsAgo(3 * 3_600_000), NOW), '3h ago');
  assert.equal(formatRelativeTime(isoMsAgo(23 * 3_600_000), NOW), '23h ago');
});

test('formatRelativeTime formats days', () => {
  assert.equal(formatRelativeTime(isoMsAgo(24 * 3_600_000), NOW), '1d ago');
  assert.equal(formatRelativeTime(isoMsAgo(2 * 86_400_000), NOW), '2d ago');
  assert.equal(formatRelativeTime(isoMsAgo(30 * 86_400_000), NOW), '30d ago');
});

test('formatRelativeTime returns empty string for invalid dates', () => {
  assert.equal(formatRelativeTime('not-a-date', NOW), '');
  assert.equal(formatRelativeTime('', NOW), '');
  assert.equal(formatRelativeTime(null, NOW), '');
  assert.equal(formatRelativeTime(undefined, NOW), '');
});
