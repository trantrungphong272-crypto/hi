import React from 'react';
import {
  COLOR_FIELDS,
  type ColorKey,
  type ColorPalette,
} from '../utils/colors';
import { TRANSLATIONS, type Language } from '../utils/i18n';

interface ColorCustomizerProps {
  lang: Language;
  isOpen: boolean;
  colors: ColorPalette;
  hasPendingChanges: boolean;
  justApplied: boolean;
  backgroundEffectsEnabled: boolean;
  onColorChange: (key: ColorKey, hexValue: string) => void;
  onBackgroundEffectsChange: (enabled: boolean) => void;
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
  onColorChange,
  onBackgroundEffectsChange,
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
          background: `radial-gradient(circle at 18% 15%, ${colors.accent}2e, transparent 58%), radial-gradient(circle at 86% 80%, ${colors.accent3}2e, transparent 58%), ${colors.bg}`,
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
        {COLOR_FIELDS.map((field) => {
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

