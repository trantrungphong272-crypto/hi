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
  onColorChange: (key: ColorKey, hexValue: string) => void;
  onReset: () => void;
  onClose: () => void;
}

/**
 * Bảng điều chỉnh màu sắc (Color Customizer) dạng Glassmorphism.
 * Mặc định ẩn, bật/tắt bằng phím E, đóng bằng ESC hoặc nút X.
 */
export const ColorCustomizer: React.FC<ColorCustomizerProps> = ({
  lang,
  isOpen,
  colors,
  onColorChange,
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
          <span className="cc-kicker">Color Customizer</span>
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

      <div className="cc-list">
        {COLOR_FIELDS.map((field) => {
          const inputId = `cc-input-${field.key}`;
          const value = colors[field.key];
          const handleColorEvent = (e: React.FormEvent<HTMLInputElement>) => {
            onColorChange(field.key, e.currentTarget.value);
          };

          return (
            <div className="cc-row" key={field.key}>
              <div className="cc-label-group">
                <label className="cc-label" htmlFor={inputId}>
                  {field.label}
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
                  aria-label={`${field.label} (${value.toUpperCase()})`}
                  onInput={handleColorEvent}
                  onChange={handleColorEvent}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="cc-foot">
        <span className="cc-note">{copy.autoSaveNote}</span>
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
          Reset Colors
        </button>
      </div>
    </aside>
  );
};
