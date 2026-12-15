export const BACKGROUND_EFFECTS_STORAGE_KEY = 'ttp-background-effects';
type BackgroundPreferenceStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function parseStoredBackgroundEffects(raw: string | null): boolean {
  if (raw === 'false') return false;
  return true;
}

export function loadStoredBackgroundEffects(
  storage?: BackgroundPreferenceStorage
): boolean {
  try {
    const store = storage ?? window.localStorage;
    return parseStoredBackgroundEffects(
      store.getItem(BACKGROUND_EFFECTS_STORAGE_KEY)
    );
  } catch {
    return true;
  }
}

export function saveBackgroundEffects(
  enabled: boolean,
  storage?: BackgroundPreferenceStorage
): void {
  try {
    const store = storage ?? window.localStorage;
    store.setItem(BACKGROUND_EFFECTS_STORAGE_KEY, String(enabled));
  } catch {
    // Keep the current preference for this page when storage is unavailable.
  }
}

export function applyBackgroundEffects(enabled: boolean): void {
  document.documentElement.dataset.backgroundEffects = enabled ? 'on' : 'off';
  document.dispatchEvent(new CustomEvent('backgroundeffectschange'));
}
