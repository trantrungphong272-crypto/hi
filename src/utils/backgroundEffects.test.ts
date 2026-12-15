import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BACKGROUND_EFFECTS_STORAGE_KEY,
  loadStoredBackgroundEffects,
  parseStoredBackgroundEffects,
  saveBackgroundEffects,
} from './backgroundEffects';

test('background effects default to enabled and parse stored preferences', () => {
  assert.equal(parseStoredBackgroundEffects(null), true);
  assert.equal(parseStoredBackgroundEffects('true'), true);
  assert.equal(parseStoredBackgroundEffects('false'), false);
  assert.equal(parseStoredBackgroundEffects('invalid'), true);
});

test('background effects preference can be loaded and saved', () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };

  assert.equal(loadStoredBackgroundEffects(storage), true);
  saveBackgroundEffects(false, storage);
  assert.equal(values.get(BACKGROUND_EFFECTS_STORAGE_KEY), 'false');
  assert.equal(loadStoredBackgroundEffects(storage), false);
});
