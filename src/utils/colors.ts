export const THEME_STORAGE_KEY = 'ttp-theme';
export const COLOR_STORAGE_KEY = 'ttp-colors';

export type ThemeMode = 'dark' | 'light';

export type ColorKey =
  | 'accent'
  | 'accent2'
  | 'accent3'
  | 'accentWarm'
  | 'bg'
  | 'particle';

export interface ColorPalette {
  accent: string;
  accent2: string;
  accent3: string;
  accentWarm: string;
  bg: string;
  particle: string;
}

export interface StoredColorOverrides {
  accent?: string;
  accent2?: string;
  accent3?: string;
  accentWarm?: string;
  bg?: string;
  particle?: string;
}

export const DARK_BG_DEFAULT = '#080812';
export const LIGHT_BG_DEFAULT = '#f6f5fb';

export const DEFAULT_COLORS: ColorPalette = {
  accent: '#ff2daa',
  accent2: '#7c5cff',
  accent3: '#a855f7',
  accentWarm: '#ff6ac2',
  bg: DARK_BG_DEFAULT,
  particle: '#ff4db8',
};

export const LIGHT_PARTICLE_DEFAULT = '#7c5cff';

export interface ColorFieldMeta {
  key: ColorKey;
  label: string;
  cssVar: string;
}

export const COLOR_FIELDS: readonly ColorFieldMeta[] = [
  { key: 'accent', label: 'Primary Color', cssVar: '--accent' },
  { key: 'accent2', label: 'Secondary Color', cssVar: '--accent-2' },
  { key: 'accent3', label: 'Third Color', cssVar: '--accent-3' },
  { key: 'accentWarm', label: 'Warm Color', cssVar: '--accent-warm' },
  { key: 'bg', label: 'Background Color', cssVar: '--bg' },
  { key: 'particle', label: 'Particle Color', cssVar: '--particle-rgb' },
];

const HEX_6_RE = /^#?[0-9a-fA-F]{6}$/;
const HEX_3_RE = /^#?[0-9a-fA-F]{3}$/;

/**
 * Chuẩn hóa chuỗi mã màu HEX về dạng `#rrggbb` chữ thường.
 * Trả về `null` nếu không hợp lệ.
 */
export function normalizeHex(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (HEX_6_RE.test(trimmed)) {
    return `#${trimmed.replace(/^#/, '').toLowerCase()}`;
  }
  if (HEX_3_RE.test(trimmed)) {
    const raw = trimmed.replace(/^#/, '').toLowerCase();
    return `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`;
  }
  return null;
}

export function isValidHex(value: unknown): boolean {
  return normalizeHex(value) !== null;
}

/**
 * Chuyển đổi mã màu HEX (`#ff3b5c`) sang chuỗi `"r,g,b"` dùng cho CSS `rgba(var(...), alpha)` và particle canvas.
 */
export function hexToRgbTriplet(hex: string): string | null {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  return `${r},${g},${b}`;
}

/**
 * Điều chỉnh nhẹ độ sáng cho màu nền phụ `--bg-2` dựa trên `--bg`.
 */
export function shiftHexBrightness(hex: string, delta: number): string | null {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const r = clamp(parseInt(normalized.slice(1, 3), 16) + delta);
  const g = clamp(parseInt(normalized.slice(3, 5), 16) + delta);
  const b = clamp(parseInt(normalized.slice(5, 7), 16) + delta);
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Xác định màu HEX thuộc tông sáng hay tối dựa trên độ chói tương đối (luminance).
 */
export function isLightHexColor(hex: string): boolean {
  const normalized = normalizeHex(hex);
  if (!normalized) return false;
  const r = parseInt(normalized.slice(1, 3), 16) / 255;
  const g = parseInt(normalized.slice(3, 5), 16) / 255;
  const b = parseInt(normalized.slice(5, 7), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance >= 0.45;
}

/**
 * Đọc và kiểm tra tính hợp lệ của JSON màu tùy chỉnh từ localStorage.
 */
export function parseStoredColors(raw: string | null): StoredColorOverrides {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};

    const result: StoredColorOverrides = {};
    const keys: ColorKey[] = [
      'accent',
      'accent2',
      'accent3',
      'accentWarm',
      'bg',
      'particle',
    ];

    for (const key of keys) {
      const normalized = normalizeHex(parsed[key]);
      if (normalized) {
        result[key] = normalized;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function loadStoredColors(storage?: Storage): StoredColorOverrides {
  try {
    const store = storage ?? window.localStorage;
    return parseStoredColors(store.getItem(COLOR_STORAGE_KEY));
  } catch {
    return {};
  }
}

export function saveStoredColors(
  overrides: StoredColorOverrides,
  storage?: Storage
): void {
  try {
    const store = storage ?? window.localStorage;
    if (Object.keys(overrides).length === 0) {
      store.removeItem(COLOR_STORAGE_KEY);
    } else {
      store.setItem(COLOR_STORAGE_KEY, JSON.stringify(overrides));
    }
  } catch {
    // Bỏ qua lỗi quyền truy cập storage (ví dụ chế độ riêng tư)
  }
}

export function clearStoredColors(storage?: Storage): void {
  try {
    const store = storage ?? window.localStorage;
    store.removeItem(COLOR_STORAGE_KEY);
  } catch {
    // Bỏ qua lỗi quyền truy cập storage
  }
}

/**
 * So sánh 2 tập màu tùy chỉnh để biết có thay đổi chưa lưu hay không.
 */
export function areColorOverridesEqual(
  a: StoredColorOverrides,
  b: StoredColorOverrides
): boolean {
  const keys: ColorKey[] = [
    'accent',
    'accent2',
    'accent3',
    'accentWarm',
    'bg',
    'particle',
  ];
  return keys.every((key) => normalizeHex(a[key]) === normalizeHex(b[key]));
}

/**
 * Trả về bảng màu đang hiển thị trên UI dựa trên cấu hình đã lưu và theme hiện tại.
 */
export function getEffectiveColors(
  overrides: StoredColorOverrides,
  theme: ThemeMode
): ColorPalette {
  return {
    accent: overrides.accent ?? DEFAULT_COLORS.accent,
    accent2: overrides.accent2 ?? DEFAULT_COLORS.accent2,
    accent3: overrides.accent3 ?? DEFAULT_COLORS.accent3,
    accentWarm: overrides.accentWarm ?? DEFAULT_COLORS.accentWarm,
    bg:
      overrides.bg ??
      (theme === 'light' ? LIGHT_BG_DEFAULT : DARK_BG_DEFAULT),
    particle:
      overrides.particle ??
      (theme === 'light' ? LIGHT_PARTICLE_DEFAULT : DEFAULT_COLORS.particle),
  };
}

/**
 * Áp dụng màu tùy chỉnh lên `document.documentElement` để đồng bộ toàn bộ CSS variables và particle canvas.
 */
export function applyColorsToRoot(
  overrides: StoredColorOverrides,
  root: HTMLElement = document.documentElement
): void {
  const varPairs: Array<[ColorKey, string, string]> = [
    ['accent', '--accent', '--accent-rgb'],
    ['accent2', '--accent-2', '--accent-2-rgb'],
    ['accent3', '--accent-3', '--accent-3-rgb'],
    ['accentWarm', '--accent-warm', '--accent-warm-rgb'],
  ];

  for (const [key, hexVar, rgbVar] of varPairs) {
    const hex = normalizeHex(overrides[key]);
    const rgb = hex ? hexToRgbTriplet(hex) : null;
    if (hex && rgb) {
      root.style.setProperty(hexVar, hex);
      root.style.setProperty(rgbVar, rgb);
    } else {
      root.style.removeProperty(hexVar);
      root.style.removeProperty(rgbVar);
    }
  }

  const bgHex = normalizeHex(overrides.bg);
  const contrastProps = [
    '--text',
    '--muted',
    '--surface',
    '--surface-2',
    '--border',
    '--border-strong',
    '--nav-bg',
    '--nav-bg-compact',
    '--mobile-menu-bg',
  ];
  if (bgHex) {
    const isLightBg = isLightHexColor(bgHex);
    const bg2Hex = shiftHexBrightness(bgHex, isLightBg ? -10 : 12) ?? bgHex;
    root.style.setProperty('--bg', bgHex);
    root.style.setProperty('--bg-2', bg2Hex);
    if (isLightBg) {
      root.style.setProperty('--text', '#0f1020');
      root.style.setProperty('--muted', '#565872');
      root.style.setProperty('--surface', 'rgba(255,255,255,.78)');
      root.style.setProperty('--surface-2', 'rgba(255,255,255,.96)');
      root.style.setProperty('--border', 'rgba(15,16,32,.10)');
      root.style.setProperty('--border-strong', 'rgba(15,16,32,.18)');
      root.style.setProperty('--nav-bg', 'rgba(255,255,255,.74)');
      root.style.setProperty('--nav-bg-compact', 'rgba(255,255,255,.92)');
      root.style.setProperty('--mobile-menu-bg', 'rgba(255,255,255,.92)');
    } else {
      root.style.setProperty('--text', '#f5f5f7');
      root.style.setProperty('--muted', 'rgba(245,245,247,.72)');
      root.style.setProperty('--surface', 'rgba(18,18,31,.72)');
      root.style.setProperty('--surface-2', 'rgba(28,28,48,.88)');
      root.style.setProperty('--border', 'rgba(255,255,255,.12)');
      root.style.setProperty('--border-strong', 'rgba(255,255,255,.20)');
      root.style.setProperty('--nav-bg', 'rgba(18,18,31,.66)');
      root.style.setProperty('--nav-bg-compact', 'rgba(12,12,22,.86)');
      root.style.setProperty('--mobile-menu-bg', 'rgba(18,18,31,.88)');
    }
  } else {
    root.style.removeProperty('--bg');
    root.style.removeProperty('--bg-2');
    for (const prop of contrastProps) {
      root.style.removeProperty(prop);
    }
  }

  const particleHex = normalizeHex(overrides.particle);
  const particleRgb = particleHex ? hexToRgbTriplet(particleHex) : null;
  if (particleRgb) {
    root.style.setProperty('--particle-rgb', particleRgb);
  } else {
    root.style.removeProperty('--particle-rgb');
  }
}

/**
 * Xóa toàn bộ CSS custom properties inline để khôi phục màu mặc định theo Dark/Light theme.
 */
export function resetRootColors(
  root: HTMLElement = document.documentElement
): void {
  const props = [
    '--accent',
    '--accent-rgb',
    '--accent-2',
    '--accent-2-rgb',
    '--accent-3',
    '--accent-3-rgb',
    '--accent-warm',
    '--accent-warm-rgb',
    '--bg',
    '--bg-2',
    '--text',
    '--muted',
    '--surface',
    '--surface-2',
    '--border',
    '--border-strong',
    '--nav-bg',
    '--nav-bg-compact',
    '--mobile-menu-bg',
    '--particle-rgb',
  ];
  for (const prop of props) {
    root.style.removeProperty(prop);
  }
}

export interface KeyEventLike {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}

export interface TargetElementLike {
  tagName?: string;
  type?: string;
  isContentEditable?: boolean;
  getAttribute?: (name: string) => string | null;
}

const NON_TEXT_INPUT_TYPES = new Set([
  'color',
  'button',
  'checkbox',
  'radio',
  'range',
  'submit',
  'reset',
  'file',
  'image',
  'hidden',
]);

/**
 * Kiểm tra xem người dùng có đang nhập liệu trong input, textarea, select hoặc phần tử contentEditable hay không.
 */
export function isTextInputTarget(
  target: TargetElementLike | null | undefined
): boolean {
  if (!target) return false;
  if (target.isContentEditable) return true;
  const contentEditableAttr = target.getAttribute?.('contenteditable');
  if (
    contentEditableAttr !== null &&
    contentEditableAttr !== undefined &&
    contentEditableAttr.toLowerCase() !== 'false'
  ) {
    return true;
  }

  const tag = (target.tagName ?? '').toUpperCase();
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const inputType = (target.type ?? 'text').toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(inputType);
  }
  return false;
}

/**
 * Xác định phím E có được phép bật/tắt bảng điều chỉnh màu hay không.
 */
export function shouldToggleCustomizer(
  event: KeyEventLike,
  activeElement: TargetElementLike | null | undefined,
  eventTarget?: TargetElementLike | null
): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  if (event.key !== 'e' && event.key !== 'E') return false;
  if (isTextInputTarget(activeElement) || isTextInputTarget(eventTarget)) {
    return false;
  }
  return true;
}
