export const WALLPAPER_STORAGE_KEY = 'ttp-wallpaper';
export const WALLPAPER_OVERLAY_STORAGE_KEY = 'ttp-wallpaper-overlay';
export const WALLPAPER_ENABLED_STORAGE_KEY = 'ttp-wallpaper-enabled';

export interface WallpaperPreset {
  id:
    | 'default'
    | 'cosmic-dream'
    | 'aurora-blue'
    | 'arctic-lights'
    | 'fuji-autumn'
    | 'emerald-falls'
    | 'alpine-bloom';
  name: string;
  source: string | null;
  position: string;
}

export const WALLPAPER_PRESETS: readonly WallpaperPreset[] = [
  {
    id: 'default',
    name: 'Original',
    source: null,
    position: 'center',
  },
  {
    id: 'cosmic-dream',
    name: 'Cosmic Dream — Purple & Blue',
    source: '/wallpapers/cosmic-dream.webp',
    position: 'center 58%',
  },
  {
    id: 'aurora-blue',
    name: 'Aurora Blue',
    source: '/wallpapers/aurora-blue.webp',
    position: 'center',
  },
  {
    id: 'arctic-lights',
    name: 'Arctic Lights',
    source: '/wallpapers/arctic-lights.webp',
    position: 'center',
  },
  {
    id: 'fuji-autumn',
    name: 'Fuji Autumn',
    source: '/wallpapers/fuji-autumn.webp',
    position: 'center',
  },
  {
    id: 'emerald-falls',
    name: 'Emerald Falls',
    source: '/wallpapers/emerald-falls.webp',
    position: 'center',
  },
  {
    id: 'alpine-bloom',
    name: 'Alpine Bloom',
    source: '/wallpapers/alpine-bloom.webp',
    position: 'center',
  },
];

type WallpaperStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function parseStoredWallpaper(raw: string | null): WallpaperPreset['id'] {
  return (
    WALLPAPER_PRESETS.find((preset) => preset.id === raw && preset.source)?.id ??
    'default'
  );
}

export function loadStoredWallpaper(
  storage?: WallpaperStorage
): WallpaperPreset['id'] {
  try {
    const store = storage ?? window.localStorage;
    return parseStoredWallpaper(store.getItem(WALLPAPER_STORAGE_KEY));
  } catch {
    return 'default';
  }
}

export function saveWallpaper(
  id: WallpaperPreset['id'],
  storage?: WallpaperStorage
): void {
  try {
    const store = storage ?? window.localStorage;
    if (id === 'default') {
      store.removeItem(WALLPAPER_STORAGE_KEY);
    } else {
      store.setItem(WALLPAPER_STORAGE_KEY, id);
    }
  } catch {
    // Keep the current preference for this page when storage is unavailable.
  }
}

export function loadWallpaperEnabled(
  storage?: WallpaperStorage
): boolean {
  try {
    const store = storage ?? window.localStorage;
    return store.getItem(WALLPAPER_ENABLED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveWallpaperEnabled(
  enabled: boolean,
  storage?: WallpaperStorage
): void {
  try {
    const store = storage ?? window.localStorage;
    store.setItem(WALLPAPER_ENABLED_STORAGE_KEY, String(enabled));
  } catch {
    // Keep the current preference for this page when storage is unavailable.
  }
}

export function parseStoredOverlay(raw: string | null): number {
  if (!raw) return 58;
  const value = Number(raw);
  if (!Number.isFinite(value)) return 58;
  return Math.min(72, Math.max(35, Math.round(value)));
}

export function loadStoredWallpaperOverlay(
  storage?: WallpaperStorage
): number {
  try {
    const store = storage ?? window.localStorage;
    return parseStoredOverlay(store.getItem(WALLPAPER_OVERLAY_STORAGE_KEY));
  } catch {
    return 58;
  }
}

export function saveWallpaperOverlay(
  opacityPercent: number,
  storage?: WallpaperStorage
): void {
  try {
    const store = storage ?? window.localStorage;
    const value = Math.min(72, Math.max(35, Math.round(opacityPercent)));
    store.setItem(WALLPAPER_OVERLAY_STORAGE_KEY, String(value));
  } catch {
    // Keep the current preference for this page when storage is unavailable.
  }
}

export function getWallpaperPreset(
  id: WallpaperPreset['id']
): WallpaperPreset {
  return (
    WALLPAPER_PRESETS.find((preset) => preset.id === id) ??
    WALLPAPER_PRESETS[0]
  );
}
