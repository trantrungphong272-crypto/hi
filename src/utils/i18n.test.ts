import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRANSLATIONS,
  parseStoredLanguage,
  toggleLanguage,
} from './i18n';

test('parseStoredLanguage defaults to vi and accepts en', () => {
  assert.equal(parseStoredLanguage(null), 'vi');
  assert.equal(parseStoredLanguage('fr'), 'vi');
  assert.equal(parseStoredLanguage('vi'), 'vi');
  assert.equal(parseStoredLanguage('en'), 'en');
});

test('toggleLanguage switches cleanly between vi and en', () => {
  assert.equal(toggleLanguage('vi'), 'en');
  assert.equal(toggleLanguage('en'), 'vi');
});

test('TRANSLATIONS keeps matching structure for both vi and en', () => {
  assert.equal(TRANSLATIONS.vi.about.cards.length, TRANSLATIONS.en.about.cards.length);
  assert.equal(TRANSLATIONS.vi.skills.items.length, TRANSLATIONS.en.skills.items.length);
  assert.equal(TRANSLATIONS.vi.quotes.items.length, TRANSLATIONS.en.quotes.items.length);
  assert.equal(TRANSLATIONS.vi.hero.roles.length, TRANSLATIONS.en.hero.roles.length);
});

test('skills omit GitHub and UI/UX entries in both languages', () => {
  for (const language of [TRANSLATIONS.vi, TRANSLATIONS.en]) {
    const skillNames = language.skills.items.map(({ name }) => name);
    assert.equal(skillNames.includes('Git & GitHub'), false);
    assert.equal(skillNames.some((name) => name.toLowerCase().includes('ui / ux')), false);
  }
});
