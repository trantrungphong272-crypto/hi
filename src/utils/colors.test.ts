import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DARK_BG_DEFAULT,
  DEFAULT_COLORS,
  LIGHT_BG_DEFAULT,
  LIGHT_PARTICLE_DEFAULT,
  areColorOverridesEqual,
  getEffectiveColors,
  hexToRgbTriplet,
  isLightHexColor,
  isTextInputTarget,
  normalizeHex,
  parseStoredColors,
  shiftHexBrightness,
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

test('getEffectiveColors merges overrides and respects dark/light particle and bg defaults', () => {
  assert.deepEqual(getEffectiveColors({}, 'dark'), DEFAULT_COLORS);
  assert.equal(getEffectiveColors({}, 'dark').bg, DARK_BG_DEFAULT);
  assert.equal(getEffectiveColors({}, 'light').bg, LIGHT_BG_DEFAULT);
  assert.equal(
    getEffectiveColors({}, 'light').particle,
    LIGHT_PARTICLE_DEFAULT
  );
  assert.equal(
    getEffectiveColors({ particle: '#00ffcc', bg: '#101426' }, 'light').bg,
    '#101426'
  );
  assert.equal(
    getEffectiveColors({ particle: '#00ffcc' }, 'light').particle,
    '#00ffcc'
  );
});

test('shiftHexBrightness and areColorOverridesEqual work deterministically', () => {
  assert.equal(shiftHexBrightness('#000000', 12), '#0c0c0c');
  assert.equal(shiftHexBrightness('#ffffff', 20), '#ffffff');
  assert.equal(shiftHexBrightness('xyz', 10), null);
  assert.equal(
    areColorOverridesEqual({ accent: '#FF2DAA' }, { accent: '#ff2daa' }),
    true
  );
  assert.equal(
    areColorOverridesEqual({ accent: '#ff2daa' }, { accent: '#00e5a3' }),
    false
  );
  assert.equal(isLightHexColor('#f6f5fb'), true);
  assert.equal(isLightHexColor('#101426'), false);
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
