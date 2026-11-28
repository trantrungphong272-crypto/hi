import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_COLORS,
  LIGHT_PARTICLE_DEFAULT,
  getEffectiveColors,
  hexToRgbTriplet,
  isTextInputTarget,
  normalizeHex,
  parseStoredColors,
  shouldToggleCustomizer,
} from './colors';

test('normalizeHex validates and normalizes 3-digit and 6-digit hex codes', () => {
  assert.equal(normalizeHex('#FF3B5C'), '#ff3b5c');
  assert.equal(normalizeHex('4f8cff'), '#4f8cff');
  assert.equal(normalizeHex('#f0a'), '#ff00aa');
  assert.equal(normalizeHex('not-a-color'), null);
  assert.equal(normalizeHex('#12345'), null);
});

test('hexToRgbTriplet converts hex colors to comma-separated RGB strings', () => {
  assert.equal(hexToRgbTriplet('#ff3b5c'), '255,59,92');
  assert.equal(hexToRgbTriplet('#4f8cff'), '79,140,255');
  assert.equal(hexToRgbTriplet('#000000'), '0,0,0');
  assert.equal(hexToRgbTriplet('invalid'), null);
});

test('parseStoredColors filters invalid entries and handles corrupt JSON safely', () => {
  assert.deepEqual(parseStoredColors(null), {});
  assert.deepEqual(parseStoredColors('{bad json'), {});
  assert.deepEqual(
    parseStoredColors(
      JSON.stringify({
        accent: '#00E5A3',
        accent2: 'invalid',
        particle: '#22d3ee',
        unknownKey: '#ffffff',
      })
    ),
    {
      accent: '#00e5a3',
      particle: '#22d3ee',
    }
  );
});

test('getEffectiveColors merges overrides and respects dark/light particle defaults', () => {
  assert.deepEqual(getEffectiveColors({}, 'dark'), DEFAULT_COLORS);
  assert.equal(
    getEffectiveColors({}, 'light').particle,
    LIGHT_PARTICLE_DEFAULT
  );
  assert.equal(
    getEffectiveColors({ particle: '#00ffcc' }, 'light').particle,
    '#00ffcc'
  );
});

test('shouldToggleCustomizer triggers on E outside text inputs and ignores editable targets', () => {
  assert.equal(
    shouldToggleCustomizer({ key: 'e' }, { tagName: 'BODY' }),
    true
  );
  assert.equal(
    shouldToggleCustomizer({ key: 'E' }, { tagName: 'BUTTON' }),
    true
  );
  assert.equal(
    shouldToggleCustomizer({ key: 'e', ctrlKey: true }, { tagName: 'BODY' }),
    false
  );
  assert.equal(
    shouldToggleCustomizer({ key: 'x' }, { tagName: 'BODY' }),
    false
  );

  assert.equal(
    isTextInputTarget({ tagName: 'INPUT', type: 'text' }),
    true
  );
  assert.equal(
    isTextInputTarget({ tagName: 'TEXTAREA' }),
    true
  );
  assert.equal(
    isTextInputTarget({ tagName: 'SELECT' }),
    true
  );
  assert.equal(
    isTextInputTarget({ tagName: 'DIV', isContentEditable: true }),
    true
  );
  assert.equal(
    shouldToggleCustomizer(
      { key: 'e' },
      { tagName: 'INPUT', type: 'text' }
    ),
    false
  );
  assert.equal(
    shouldToggleCustomizer(
      { key: 'e' },
      { tagName: 'INPUT', type: 'color' }
    ),
    true
  );
});
