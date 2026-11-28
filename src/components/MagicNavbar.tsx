import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type ThemeMode } from '../utils/colors';
import { TRANSLATIONS, type Language } from '../utils/i18n';
import {
  calculateMagneticScale,
  computePillGeometry,
  shouldCompactNavbar,
} from '../utils/navbar';

interface MagicNavbarProps {
  lang: Language;
  theme: ThemeMode;
  activeSection: string;
  onSelectSection: (sectionId: string) => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  themeBtnRef?: React.RefObject<HTMLButtonElement | null>;
}

interface NavItem {
  id: string;
  href: string;
  label: string;
}

/**
 * Thanh điều hướng Magic Apple Navbar (Glassmorphism Pill):
 * - Viên sáng (.pill) trượt mượt theo mục active / hover / focus với spring easing.
 * - Magnetic Hover: phóng to nhẹ các mục gần con trỏ chuột (chỉ trên thiết bị có chuột).
 * - Cursor Glow: vệt sáng radial di chuyển theo vị trí con trỏ.
 * - Tự thu nhỏ (compact) khi cuộn trang.
 * - Hamburger menu + spring animation trên mobile (<= 760px).
 */
export const MagicNavbar: React.FC<MagicNavbarProps> = ({
  lang,
  theme,
  activeSection,
  onSelectSection,
  onToggleLanguage,
  onToggleTheme,
  themeBtnRef,
}) => {
  const t = TRANSLATIONS[lang];
  const [isCompact, setIsCompact] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const shellRef = useRef<HTMLElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const pillInitializedRef = useRef(false);
  const magneticRafRef = useRef<number | null>(null);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);

  const navItems: NavItem[] = useMemo(
    () => [
      { id: '#home', href: '#home', label: t.nav.home },
      { id: '#about', href: '#about', label: t.nav.about },
      { id: '#skills', href: '#skills', label: t.nav.skills },
      { id: '#quotes', href: '#quotes', label: t.nav.quotes },
      { id: '#contact', href: '#contact', label: t.nav.contact },
    ],
    [t.nav]
  );

  const movePillToElement = useCallback(
    (linkEl: HTMLAnchorElement | null, instant = false) => {
      const pill = pillRef.current;
      if (!pill) return;

      const geom = computePillGeometry(linkEl);
      if (instant) {
        pill.style.transition = 'none';
      }

      if (!geom.visible) {
        pill.style.opacity = '0';
      } else {
        pill.style.width = `${geom.width}px`;
        pill.style.transform = `translateX(${geom.left}px)`;
        pill.style.opacity = '1';
      }

      if (instant) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (pillRef.current) {
              pillRef.current.style.transition = '';
            }
          });
        });
      }
    },
    []
  );

  const syncPillToActive = useCallback(
    (instant = false) => {
      const activeKey = activeSection || '#home';
      const targetEl = linkRefs.current[activeKey] ?? linkRefs.current['#home'] ?? null;
      movePillToElement(targetEl, instant);
    },
    [activeSection, movePillToElement]
  );

  // Khởi tạo pill không animate ở frame đầu + cập nhật khi activeSection, lang, font hoặc resize thay đổi
  useEffect(() => {
    const isFirst = !pillInitializedRef.current;
    pillInitializedRef.current = true;
    const rafId = requestAnimationFrame(() => {
      syncPillToActive(isFirst);
    });
    return () => cancelAnimationFrame(rafId);
  }, [lang, activeSection, syncPillToActive]);

  useEffect(() => {
    const handleResize = () => {
      syncPillToActive(true);
      if (window.innerWidth > 760) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('resize', handleResize, { passive: true });
    let cancelled = false;
    if (document.fonts) {
      document.fonts.ready.then(() => {
        if (!cancelled) syncPillToActive(true);
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
    };
  }, [syncPillToActive]);

  // Thu nhỏ navbar khi cuộn trang
  useEffect(() => {
    const onScroll = () => {
      const nextCompact = shouldCompactNavbar(window.scrollY);
      setIsCompact((prev) => (prev === nextCompact ? prev : nextCompact));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Đóng menu mobile khi bấm ESC hoặc click ra ngoài
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (
        shellRef.current?.contains(target) ||
        mobileMenuRef.current?.contains(target)
      ) {
        return;
      }
      setMobileMenuOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [mobileMenuOpen]);

  // Cleanup rAF khi unmount
  useEffect(() => {
    return () => {
      if (magneticRafRef.current !== null) {
        cancelAnimationFrame(magneticRafRef.current);
      }
    };
  }, []);

  // Magnetic Hover + Cursor Glow (chỉ chạy trên thiết bị có chuột & không reduce motion)
  const handleNavMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ) {
      return;
    }

    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    if (magneticRafRef.current !== null) return;

    magneticRafRef.current = requestAnimationFrame(() => {
      magneticRafRef.current = null;
      const nav = navRef.current;
      const pt = lastPointerRef.current;
      if (!nav || !pt) return;

      const nr = nav.getBoundingClientRect();
      nav.style.setProperty('--mx', `${pt.x - nr.left}px`);
      nav.style.setProperty('--my', `${pt.y - nr.top}px`);

      for (const item of navItems) {
        const link = linkRefs.current[item.id];
        if (!link) continue;
        const r = link.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const scale = calculateMagneticScale(pt.x, cx, 100, 0.14);
        link.style.setProperty('--s', String(scale));
      }
    });
  };

  const handleNavMouseLeave = () => {
    if (magneticRafRef.current !== null) {
      cancelAnimationFrame(magneticRafRef.current);
      magneticRafRef.current = null;
    }
    lastPointerRef.current = null;
    for (const item of navItems) {
      const link = linkRefs.current[item.id];
      if (link) link.style.setProperty('--s', '1');
    }
  };

  const handleListBlur = (e: React.FocusEvent<HTMLUListElement>) => {
    const nextFocus = e.relatedTarget as Node | null;
    if (!nextFocus || !listRef.current?.contains(nextFocus)) {
      syncPillToActive(false);
    }
  };

  const handleLinkKeyDown = (
    e: React.KeyboardEvent<HTMLAnchorElement>,
    idx: number
  ) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const step = e.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (idx + step + navItems.length) % navItems.length;
    const nextItem = navItems[nextIdx];
    linkRefs.current[nextItem.id]?.focus();
  };

  const handleNavClick = (item: NavItem) => {
    setMobileMenuOpen(false);
    if (item.id.startsWith('#')) {
      onSelectSection(item.id);
      movePillToElement(linkRefs.current[item.id] ?? null, false);
    }
  };

  const currentActiveId = activeSection || '#home';

  return (
    <>
      <header
        className={`nav-shell${isCompact ? ' compact' : ''}`}
        id="navShell"
        ref={shellRef}
      >
        <nav
          className="nav"
          id="nav"
          ref={navRef}
          aria-label={t.nav.mainAria}
          onMouseMove={handleNavMouseMove}
          onMouseLeave={handleNavMouseLeave}
        >
          <div className="nav-glow" aria-hidden="true" />

          <a
            className="brand"
            href="#home"
            aria-label={t.nav.brandAria}
            onClick={() => onSelectSection('#home')}
          >
            <span className="brand-mark">TP</span>
            <span className="brand-text">Trần Trung Phong</span>
          </a>

          <div className="nav-center">
            <span className="pill" id="pill" ref={pillRef} aria-hidden="true" />
            <ul
              className="nav-list nav-links"
              id="navList"
              ref={listRef}
              onMouseLeave={() => syncPillToActive(false)}
              onBlur={handleListBlur}
            >
              {navItems.map((item, idx) => {
                const isActive = currentActiveId === item.id;
                return (
                  <li key={item.id}>
                    <a
                      ref={(el) => {
                        linkRefs.current[item.id] = el;
                      }}
                      href={item.href}
                      className={`nav-link${isActive ? ' active' : ''}`}
                      aria-current={isActive ? 'page' : undefined}
                      onMouseEnter={() =>
                        movePillToElement(linkRefs.current[item.id] ?? null, false)
                      }
                      onFocus={() =>
                        movePillToElement(linkRefs.current[item.id] ?? null, false)
                      }
                      onKeyDown={(e) => handleLinkKeyDown(e, idx)}
                      onClick={() => handleNavClick(item)}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="nav-actions">
            <button
              className="lang-btn"
              id="langToggle"
              type="button"
              onClick={onToggleLanguage}
              aria-label={t.nav.langBtnAria}
              title={t.nav.langBtnAria}
              data-lang={lang}
            >
              <svg
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              <span>{t.nav.langBtnText}</span>
            </button>

            <button
              className="theme-btn"
              id="themeToggle"
              ref={themeBtnRef}
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark' ? t.nav.themeToLightAria : t.nav.themeToDarkAria
              }
            >
              <svg
                className="icon-sun"
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4.2" />
                <path d="M12 2.2v2.4M12 19.4v2.4M2.2 12h2.4M19.4 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19" />
              </svg>
              <svg
                className="icon-moon"
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
              </svg>
            </button>

            <button
              className={`burger${mobileMenuOpen ? ' open' : ''}`}
              id="burger"
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={
                mobileMenuOpen ? t.nav.closeMenuAria : t.nav.openMenuAria
              }
              aria-expanded={mobileMenuOpen}
              aria-controls="mobileMenu"
            >
              <span />
              <span />
            </button>
          </div>
        </nav>
      </header>

      <div
        className={`mobile-menu${mobileMenuOpen ? ' open' : ''}`}
        id="mobileMenu"
        ref={mobileMenuRef}
        role="navigation"
        aria-label={t.nav.mobileAria}
        aria-hidden={!mobileMenuOpen}
      >
        {navItems.map((item) => {
          const isActive = currentActiveId === item.id;
          return (
            <a
              key={item.id}
              href={item.href}
              className={isActive ? 'active' : undefined}
              tabIndex={mobileMenuOpen ? 0 : -1}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => handleNavClick(item)}
            >
              {item.label}
            </a>
          );
        })}
      </div>
    </>
  );
};
