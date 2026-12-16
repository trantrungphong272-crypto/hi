import React from 'react';
import {
  COLOR_FIELDS,
  type ColorKey,
  type ColorPalette,
} from '../utils/colors';
import { TRANSLATIONS, type Language } from '../utils/i18n';
import {
  WALLPAPER_PRESETS,
  type WallpaperPreset,
} from '../utils/wallpapers';

interface ColorCustomizerProps {
  lang: Language;
  isOpen: boolean;
  colors: ColorPalette;
  hasPendingChanges: boolean;
  justApplied: boolean;
  backgroundEffectsEnabled: boolean;
  draftWallpaper: WallpaperPreset['id'];
  wallpaperEnabled: boolean;
  draftWallpaperEnabled: boolean;
  wallpaperOverlay: number;
  draftWallpaperOverlay: number;
  onColorChange: (key: ColorKey, hexValue: string) => void;
  onBackgroundEffectsChange: (enabled: boolean) => void;
  onWallpaperSelect: (id: WallpaperPreset['id']) => void;
  onWallpaperOverlayChange: (value: number) => void;
  onWallpaperEnabledChange: (enabled: boolean) => void;
  onApply: () => void;
  onReset: () => void;
  onClose: () => void;
}

/**
 * Bảng điều chỉnh màu sắc (Color Customizer) dạng Apple Liquid Glass.
 * Hỗ trợ xem trước trực tiếp, nút Áp dụng (lưu vĩnh viễn) và Khôi phục mặc định.
 */
export const ColorCustomizer: React.FC<ColorCustomizerProps> = ({
  lang,
  isOpen,
  colors,
  hasPendingChanges,
  justApplied,
  backgroundEffectsEnabled,
  draftWallpaper,
  wallpaperEnabled,
  draftWallpaperEnabled,
  wallpaperOverlay,
  draftWallpaperOverlay,
  onColorChange,
  onBackgroundEffectsChange,
  onWallpaperSelect,
  onWallpaperOverlayChange,
  onWallpaperEnabledChange,
  onApply,
  onReset,
  onClose,
}) => {
  const tabIndex = isOpen ? 0 : -1;
  const copy = TRANSLATIONS[lang].customizer;

  return (
    <aside
      id="colorCustomizer"
      className={`color-customizer${isOpen ? ' is-open' : ''}`}
      role="dialog"
      aria-label={copy.dialogAria}
      aria-hidden={!isOpen}
    >
      <div className="cc-head">
        <div className="cc-title-wrap">
          <span className="cc-kicker">🎨 Liquid Glass Palette</span>
          <h2 className="cc-title">{copy.title}</h2>
          <p className="cc-sub">
            {lang === 'vi' ? 'Nhấn ' : 'Press '}
            <kbd className="cc-kbd">E</kbd> {copy.hintToggle} ·{' '}
            <kbd className="cc-kbd">ESC</kbd> {copy.hintClose}
          </p>
        </div>

        <button
          type="button"
          className="cc-close"
          onClick={onClose}
          tabIndex={tabIndex}
          aria-label={copy.closeAria}
          title={copy.closeTitle}
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Live Color Preview */}
      <div
        className="cc-preview"
        data-testid="cc-live-preview"
        style={{
          backgroundImage:
            draftWallpaperEnabled && draftWallpaper !== 'default'
              ? `linear-gradient(rgba(5,7,20,${draftWallpaperOverlay / 100}), rgba(5,7,20,${draftWallpaperOverlay / 100})), url(${WALLPAPER_PRESETS.find((preset) => preset.id === draftWallpaper)?.source})`
              : `radial-gradient(circle at 18% 15%, ${colors.accent}2e, transparent 58%), radial-gradient(circle at 86% 80%, ${colors.accent3}2e, transparent 58%), ${colors.bg}`,
          borderColor: `${colors.accent}44`,
        }}
      >
        <div className="cc-preview-top">
          <span className="cc-preview-label">{copy.livePreviewLabel}</span>
          <div className="cc-preview-dots" aria-hidden="true">
            <span style={{ background: colors.accent }} />
            <span style={{ background: colors.accentWarm }} />
            <span style={{ background: colors.accent3 }} />
            <span style={{ background: colors.accent2 }} />
            <span style={{ background: colors.particle }} />
          </div>
        </div>

        <div className="cc-preview-body">
          <span
            className="cc-preview-title"
            style={{
              backgroundImage: `linear-gradient(100deg, ${colors.accent}, ${colors.accentWarm}, ${colors.accent3}, ${colors.accent2})`,
            }}
          >
            {copy.livePreviewTitle}
          </span>
          <span
            className="cc-preview-pill"
            style={{
              background: `linear-gradient(135deg, ${colors.accent}, ${colors.accent3})`,
            }}
          >
            {copy.livePreviewAction}
          </span>
        </div>
      </div>

      <div className="cc-list">
        {COLOR_FIELDS.filter((field) => field.key !== 'bg').map((field) => {
          const inputId = `cc-input-${field.key}`;
          const value = colors[field.key];
          const label = copy.fieldLabels[field.key] ?? field.label;
          const handleColorEvent = (e: React.FormEvent<HTMLInputElement>) => {
            onColorChange(field.key, e.currentTarget.value);
          };

          return (
            <div className="cc-row" key={field.key}>
              <div className="cc-label-group">
                <label className="cc-label" htmlFor={inputId}>
                  {label}
                </label>
                <span className="cc-var">{field.cssVar}</span>
              </div>

              <div className="cc-controls">
                <span
                  className="cc-hex"
                  data-testid={`cc-hex-${field.key}`}
                >
                  {value.toUpperCase()}
                </span>
                <input
                  id={inputId}
                  className="cc-picker"
                  type="color"
                  value={value}
                  tabIndex={tabIndex}
                  aria-label={`${label} (${value.toUpperCase()})`}
                  onInput={handleColorEvent}
                  onChange={handleColorEvent}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="cc-wallpaper">
        <div className="cc-wallpaper-head">
          <div className="cc-label-group">
            <span className="cc-label">
              {lang === 'vi' ? 'Hình nền website — WALLPAPER' : 'WEBSITE WALLPAPER'}
            </span>
            <span className="cc-wallpaper-description">
              Choose a wallpaper for your experience.
            </span>
            <span className="cc-var">
              {WALLPAPER_PRESETS.find((preset) => preset.id === draftWallpaper)?.name ??
                WALLPAPER_PRESETS[0].name}
            </span>
          </div>
          <button
            type="button"
            className={`cc-switch${draftWallpaperEnabled ? ' is-on' : ''}`}
            role="switch"
            aria-checked={draftWallpaperEnabled}
            aria-label={lang === 'vi' ? 'Bật hình nền website' : 'Enable website wallpaper'}
            onClick={() => onWallpaperEnabledChange(!draftWallpaperEnabled)}
            tabIndex={tabIndex}
          >
            <span className="cc-switch-track" aria-hidden="true"><span /></span>
            <span className="cc-switch-state">
              {draftWallpaperEnabled ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        {draftWallpaperEnabled && (
        <>
        <div className="cc-wallpaper-grid" role="radiogroup" aria-label={
          lang === 'vi' ? 'Thư viện hình nền' : 'Wallpaper library'
        }>
          {WALLPAPER_PRESETS.filter((preset) => preset.source).map((preset) => {
            const active = draftWallpaper === preset.id;
            return (
              <button
                type="button"
                role="radio"
                aria-checked={active}
                className={`cc-wallpaper-card${active ? ' is-selected' : ''}`}
                key={preset.id}
                onClick={() => onWallpaperSelect(preset.id)}
                tabIndex={tabIndex}
                title={preset.name}
              >
                <span
                  className="cc-wallpaper-thumb"
                  style={
                    preset.source
                      ? { backgroundImage: `url(${preset.source})` }
                      : undefined
                  }
                >
                  {active && (
                    <span className="cc-wallpaper-check" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    </span>
                  )}
                </span>
                <span className="cc-wallpaper-name">{preset.name}</span>
              </button>
            );
          })}
        </div>

        {WALLPAPER_PRESETS.some(
          (preset) => preset.id === draftWallpaper && preset.source
        ) && (
          <label className="cc-overlay-control">
            <span>{lang === 'vi' ? 'Độ tối lớp phủ' : 'Overlay darkness'}</span>
            <input
              type="range"
              min="35"
              max="72"
              step="1"
              value={draftWallpaperOverlay}
              tabIndex={tabIndex}
              onChange={(event) =>
                onWallpaperOverlayChange(Number(event.currentTarget.value))
              }
            />
            <span className="cc-overlay-value">{draftWallpaperOverlay}%</span>
          </label>
        )}
        </>
        )}
      </div>

      <div className="cc-background-row">
        <div className="cc-label-group">
          <span className="cc-label">{copy.backgroundEffectsLabel}</span>
          <span className="cc-var">{copy.backgroundEffectsHint}</span>
        </div>
        <button
          type="button"
          className={`cc-switch${backgroundEffectsEnabled ? ' is-on' : ''}`}
          role="switch"
          aria-checked={backgroundEffectsEnabled}
          aria-label={copy.backgroundEffectsLabel}
          onClick={() => onBackgroundEffectsChange(!backgroundEffectsEnabled)}
          tabIndex={tabIndex}
        >
          <span className="cc-switch-track" aria-hidden="true">
            <span />
          </span>
          <span className="cc-switch-state">
            {backgroundEffectsEnabled
              ? copy.backgroundEffectsOn
              : copy.backgroundEffectsOff}
          </span>
        </button>
      </div>

      <div className="cc-foot">
        <span className="cc-note">{copy.autoSaveNote}</span>
        <div className="cc-actions">
          <button
            type="button"
            className="cc-reset"
            onClick={onReset}
            tabIndex={tabIndex}
          >
            <svg
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            <span>{copy.resetBtn}</span>
          </button>

          <button
            type="button"
            className={`cc-apply${justApplied ? ' is-applied' : ''}${
              hasPendingChanges ? ' is-dirty' : ''
            }`}
            onClick={onApply}
            tabIndex={tabIndex}
          >
            <svg
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 6 9 17l-5-5" />
            </svg>
            <span>{justApplied ? copy.appliedBtn : copy.applyBtn}</span>
          </button>
        </div>
      </div>
    </aside>
  );
};

