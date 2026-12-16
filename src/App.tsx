import { useCallback, useEffect, useRef, useState } from 'react';
import { ColorCustomizer } from './components/ColorCustomizer';
import { ContactSection } from './components/ContactSection';
import { MagicNavbar } from './components/MagicNavbar';
import {
  THEME_STORAGE_KEY,
  applyColorsToRoot,
  areColorOverridesEqual,
  clearStoredColors,
  getEffectiveColors,
  loadStoredColors,
  normalizeHex,
  resetRootColors,
  saveStoredColors,
  shouldToggleCustomizer,
  type ColorKey,
  type StoredColorOverrides,
  type ThemeMode,
} from './utils/colors';

import {
  TRANSLATIONS,
  loadStoredLanguage,
  saveStoredLanguage,
  toggleLanguage,
  type Language,
} from './utils/i18n';
import { computeScrollProgress, splitGraphemes } from './utils/navbar';
import {
  applyBackgroundEffects,
  loadStoredBackgroundEffects,
  saveBackgroundEffects,
} from './utils/backgroundEffects';
import {
  getWallpaperPreset,
  loadWallpaperEnabled,
  loadStoredWallpaper,
  loadStoredWallpaperOverlay,
  saveWallpaper,
  saveWallpaperEnabled,
  saveWallpaperOverlay,
  type WallpaperPreset,
} from './utils/wallpapers';

function getInitialTheme(): ThemeMode {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') return attr;
  }
  return 'dark';
}
export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [lang, setLang] = useState<Language>(() => loadStoredLanguage());
  const [backgroundEffectsEnabled, setBackgroundEffectsEnabled] = useState(
    () => loadStoredBackgroundEffects()
  );
  const [activeSection, setActiveSection] = useState<string>('#home');
  const [colorOverrides, setColorOverrides] = useState<StoredColorOverrides>(
    () => loadStoredColors()
  );
  const [draftOverrides, setDraftOverrides] = useState<StoredColorOverrides>(
    () => loadStoredColors()
  );
  const [wallpaper, setWallpaper] = useState<WallpaperPreset['id']>(
    () => loadStoredWallpaper()
  );
  const [wallpaperEnabled, setWallpaperEnabled] = useState(
    () => loadWallpaperEnabled()
  );
  const [draftWallpaperEnabled, setDraftWallpaperEnabled] = useState(
    () => loadWallpaperEnabled()
  );
  const [draftWallpaper, setDraftWallpaper] =
    useState<WallpaperPreset['id']>(() => loadStoredWallpaper());
  const [wallpaperOverlay, setWallpaperOverlay] = useState(
    () => loadStoredWallpaperOverlay()
  );
  const [draftWallpaperOverlay, setDraftWallpaperOverlay] = useState(
    () => loadStoredWallpaperOverlay()
  );
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [justApplied, setJustApplied] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const appliedTimerRef = useRef<number | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const typedRef = useRef<HTMLSpanElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const themeBtnRef = useRef<HTMLButtonElement | null>(null);
  const manualNavLockUntilRef = useRef<number>(0);

  const handleSelectSection = useCallback((sectionId: string) => {
    manualNavLockUntilRef.current = performance.now() + 850;
    setActiveSection(sectionId);
  }, []);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    applyBackgroundEffects(backgroundEffectsEnabled);
  }, [backgroundEffectsEnabled]);

  const handleBackgroundEffectsChange = useCallback((enabled: boolean) => {
    setBackgroundEffectsEnabled(enabled);
    saveBackgroundEffects(enabled);
  }, []);

  /* =====================================================
     1. ĐỒNG BỘ THEME SÁNG / TỐI & NGÔN NGỮ (VI / EN)
     ===================================================== */
  const syncThemeToDocument = useCallback((nextTheme: ThemeMode) => {
    const root = document.documentElement;
    root.setAttribute('data-theme', nextTheme);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        nextTheme === 'dark' ? '#080812' : '#f6f5fb'
      );
    }

    document.dispatchEvent(new CustomEvent('themechange', { detail: nextTheme }));
  }, []);

  useEffect(() => {
    syncThemeToDocument(theme);
  }, [theme, syncThemeToDocument]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.metaTitle;
  }, [lang, t.metaTitle]);

  const handleToggleTheme = () => {
    const nextTheme: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
  };

  const handleToggleLanguage = () => {
    setLang((prev) => {
      const next = toggleLanguage(prev);
      saveStoredLanguage(next);
      return next;
    });
  };

  /* =====================================================
     2. ÁP DỤNG, XEM TRƯỚC TRỰC TIẾP & LƯU BẢNG MÀU TÙY CHỈNH
     ===================================================== */
  const activePreviewOverrides = customizerOpen ? draftOverrides : colorOverrides;

  useEffect(() => {
    applyColorsToRoot(activePreviewOverrides);
    document.dispatchEvent(new CustomEvent('colorchange'));
  }, [activePreviewOverrides]);

  useEffect(() => {
    return () => {
      if (appliedTimerRef.current !== null) {
        window.clearTimeout(appliedTimerRef.current);
      }
    };
  }, []);

  const handleOpenCustomizer = useCallback(() => {
    setDraftOverrides(colorOverrides);
    setDraftWallpaper(wallpaper);
    setDraftWallpaperEnabled(wallpaperEnabled);
    setDraftWallpaperOverlay(wallpaperOverlay);
    setJustApplied(false);
    setCustomizerOpen(true);
  }, [colorOverrides, wallpaper, wallpaperEnabled, wallpaperOverlay]);

  const handleCloseCustomizer = useCallback(() => {
    setCustomizerOpen(false);
    setDraftOverrides(colorOverrides);
    setDraftWallpaper(wallpaper);
    setDraftWallpaperEnabled(wallpaperEnabled);
    setDraftWallpaperOverlay(wallpaperOverlay);
    setJustApplied(false);
    applyColorsToRoot(colorOverrides);
    document.dispatchEvent(new CustomEvent('colorchange'));
  }, [colorOverrides, wallpaper, wallpaperEnabled, wallpaperOverlay]);

  const handleColorChange = useCallback((key: ColorKey, rawHex: string) => {
    const normalized = normalizeHex(rawHex);
    if (!normalized) return;

    setJustApplied(false);
    setDraftOverrides((prev) => {
      const next: StoredColorOverrides = { ...prev, [key]: normalized };
      applyColorsToRoot(next);
      document.dispatchEvent(new CustomEvent('colorchange'));
      return next;
    });
  }, []);

  const handleWallpaperSelect = useCallback(
    (id: WallpaperPreset['id']) => {
      setJustApplied(false);
      setDraftWallpaper(id);
    },
    []
  );

  const handleWallpaperOverlayChange = useCallback((value: number) => {
    setJustApplied(false);
    setDraftWallpaperOverlay(value);
  }, []);

  const handleWallpaperEnabledChange = useCallback((enabled: boolean) => {
    setJustApplied(false);
    setDraftWallpaperEnabled(enabled);
  }, []);

  const handleApplyColors = useCallback(() => {
    const committed: StoredColorOverrides = { ...draftOverrides };
    setColorOverrides(committed);
    applyColorsToRoot(committed);
    saveStoredColors(committed);
    setWallpaper(draftWallpaper);
    setDraftWallpaper(draftWallpaper);
    setWallpaperOverlay(draftWallpaperOverlay);
    setDraftWallpaperOverlay(draftWallpaperOverlay);
    setWallpaperEnabled(draftWallpaperEnabled);
    setDraftWallpaperEnabled(draftWallpaperEnabled);
    saveWallpaper(draftWallpaper);
    saveWallpaperOverlay(draftWallpaperOverlay);
    saveWallpaperEnabled(draftWallpaperEnabled);
    document.dispatchEvent(new CustomEvent('colorchange'));
    setJustApplied(true);
    if (appliedTimerRef.current !== null) {
      window.clearTimeout(appliedTimerRef.current);
    }
    appliedTimerRef.current = window.setTimeout(() => {
      setJustApplied(false);
    }, 1800);
  }, [
    draftOverrides,
    draftWallpaper,
    draftWallpaperEnabled,
    draftWallpaperOverlay,
  ]);

  const handleResetColors = useCallback(() => {
    clearStoredColors();
    resetRootColors();
    setColorOverrides({});
    setDraftOverrides({});
    setWallpaper('default');
    setDraftWallpaper('default');
    setWallpaperOverlay(58);
    setDraftWallpaperOverlay(58);
    setWallpaperEnabled(false);
    setDraftWallpaperEnabled(false);
    saveWallpaper('default');
    saveWallpaperOverlay(58);
    saveWallpaperEnabled(false);
    setJustApplied(false);
    document.dispatchEvent(new CustomEvent('colorchange'));
  }, []);

  /* =====================================================
     3. PHÍM TẮT E (MỞ/ĐÓNG) & ESC (ĐÓNG) CHO BẢNG MÀU
     ===================================================== */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (customizerOpen) handleCloseCustomizer();
        return;
      }

      if (
        shouldToggleCustomizer(
          e,
          document.activeElement as Element | null,
          e.target as Element | null
        )
      ) {
        e.preventDefault();
        if (customizerOpen) {
          handleCloseCustomizer();
        } else {
          handleOpenCustomizer();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [customizerOpen, handleCloseCustomizer, handleOpenCustomizer]);

  /* =====================================================
     4. TYPING EFFECT (CẬP NHẬT THEO NGÔN NGỮ)
     ===================================================== */
  useEffect(() => {
    const typedEl = typedRef.current;
    if (!typedEl) return;

    const roles = TRANSLATIONS[lang].hero.roles;
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reduceMotion) {
      typedEl.textContent = roles[0];
      return;
    }

    const roleGraphemes = roles.map((role) => splitGraphemes(role));
    typedEl.textContent = '';
    let ri = 0;
    let ci = 0;
    let deleting = false;
    let timerId: number | null = null;

    const tick = () => {
      const letters = roleGraphemes[ri];
      ci += deleting ? -1 : 1;
      typedEl.textContent = letters.slice(0, ci).join('');

      let delay = deleting ? 42 : 82;

      if (!deleting && ci === letters.length) {
        deleting = true;
        delay = 1700;
      } else if (deleting && ci === 0) {
        deleting = false;
        ri = (ri + 1) % roleGraphemes.length;
        delay = 340;
      }

      timerId = window.setTimeout(tick, delay);
    };

    tick();

    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [lang]);

  /* =====================================================
     5. PARTICLE CANVAS (CHIỀU SÂU 2 LỚP & CẬP NHẬT REAL-TIME)
     ===================================================== */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const root = document.documentElement;
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let dots: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      depth: number;
    }> = [];
    let raf: number | null = null;
    let running = false;
    let resizeTimer: number | null = null;
    let rgb = '255,77,184';
    let accent3Rgb = '168,85,247';
    const pointer = { x: -9999, y: -9999 };

    const LINK_DIST = 136;
    const LINK_DIST2 = LINK_DIST * LINK_DIST;
    const REPEL_DIST2 = 16500;

    function readRgb() {
      const style = getComputedStyle(root);
      const p = style.getPropertyValue('--particle-rgb').trim();
      const a3 = style.getPropertyValue('--accent-3-rgb').trim();
      if (p) rgb = p;
      if (a3) accent3Rgb = a3;
    }

    function build() {
      const target = Math.round((w * h) / 24000);
      const count = Math.max(28, Math.min(w < 720 ? 40 : 80, target));
      dots = [];
      for (let i = 0; i < count; i++) {
        const depth = Math.random() * 0.7 + 0.35; // 0.35 (xa) -> 1.05 (gần)
        dots.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.32 * depth,
          vy: (Math.random() - 0.5) * 0.32 * depth,
          r: (Math.random() * 1.45 + 0.65) * depth,
          depth,
        });
      }
    }

    function drawStatic() {
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      if (root.dataset.backgroundEffects === 'off') return;
      for (let i = 0; i < dots.length; i++) {
        const p = dots[i];
        const color = i % 3 === 0 ? accent3Rgb : rgb;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${color},${(0.28 + 0.36 * p.depth).toFixed(2)})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (reduceMotion) drawStatic();
    }

    function frame() {
      if (!ctx) return;
      if (root.dataset.backgroundEffects === 'off') {
        stop();
        ctx.clearRect(0, 0, w, h);
        return;
      }
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < dots.length; i++) {
        const p = dots[i];
        p.x += p.vx;
        p.y += p.vy;

        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < REPEL_DIST2 && d2 > 0.5) {
          const d = Math.sqrt(d2);
          const f = (1 - d2 / REPEL_DIST2) * 1.45 * p.depth;
          p.x += (dx / d) * f;
          p.y += (dy / d) * f;
        }

        if (p.x < -30) p.x = w + 30;
        else if (p.x > w + 30) p.x = -30;
        if (p.y < -30) p.y = h + 30;
        else if (p.y > h + 30) p.y = -30;
      }

      if (w >= 720) {
        ctx.lineWidth = 1;
        for (let i = 0; i < dots.length; i++) {
          const a = dots[i];
          for (let j = i + 1; j < dots.length; j++) {
            const b = dots[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const dist2 = dx * dx + dy * dy;
            if (dist2 < LINK_DIST2) {
              const alpha =
                (1 - Math.sqrt(dist2) / LINK_DIST) * 0.18 * ((a.depth + b.depth) / 2);
              ctx.strokeStyle = `rgba(${rgb},${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
      }

      for (let i = 0; i < dots.length; i++) {
        const p = dots[i];
        const color = i % 3 === 0 ? accent3Rgb : rgb;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${color},${(0.32 + 0.44 * p.depth).toFixed(2)})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (
        running ||
        reduceMotion ||
        root.dataset.backgroundEffects === 'off'
      ) return;
      running = true;
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      if (raf !== null) cancelAnimationFrame(raf);
      raf = null;
    }

    const onResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        stop();
        resize();
        if (!reduceMotion) start();
      }, 180);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };

    const onPointerLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    const onVisibilityChange = () => {
      if (document.hidden || root.dataset.backgroundEffects === 'off') stop();
      else start();
    };

    const onBackgroundEffectsChange = () => {
      if (root.dataset.backgroundEffects === 'off') {
        stop();
        ctx.clearRect(0, 0, w, h);
      } else if (reduceMotion) {
        drawStatic();
      } else if (!document.hidden) {
        start();
      }
    };

    const onPaletteOrThemeChange = () => {
      readRgb();
      if (reduceMotion) drawStatic();
    };

    readRgb();
    resize();

    if (reduceMotion) {
      drawStatic();
    } else {
      start();
    }

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    document.addEventListener('backgroundeffectschange', onBackgroundEffectsChange);
    document.addEventListener('themechange', onPaletteOrThemeChange);
    document.addEventListener('colorchange', onPaletteOrThemeChange);

    return () => {
      stop();
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('backgroundeffectschange', onBackgroundEffectsChange);
      document.removeEventListener('themechange', onPaletteOrThemeChange);
      document.removeEventListener('colorchange', onPaletteOrThemeChange);
    };
  }, []);

  /* =====================================================
     6. REVEAL ON SCROLL + SKILL BARS + SCROLL PROGRESS + NAV SPY
     ===================================================== */
  useEffect(() => {
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    function fillSkill(el: Element) {
      const bar = el.querySelector<HTMLElement>('.bar-fill');
      if (!bar) return;
      const level = Number(bar.getAttribute('data-level')) || 0;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          bar.style.width = `${level}%`;
        });
      });
    }

    const revealEls = document.querySelectorAll('.reveal');
    let io: IntersectionObserver | null = null;

    if ('IntersectionObserver' in window && !reduceMotion) {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            el.classList.add('in');
            if (el.classList.contains('skill')) fillSkill(el);
            io?.unobserve(el);
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -60px 0px' }
      );
      revealEls.forEach((el) => io?.observe(el));
    } else {
      revealEls.forEach((el) => {
        el.classList.add('in');
        if (el.classList.contains('skill')) fillSkill(el);
      });
    }

    const onScroll = () => {
      const st = window.pageYOffset || document.documentElement.scrollTop || 0;
      const docHeight = document.documentElement.scrollHeight;
      const winHeight = window.innerHeight;
      if (progressRef.current) {
        const ratio = computeScrollProgress(st, docHeight, winHeight);
        progressRef.current.style.transform = `scaleX(${ratio})`;
      }
      if (performance.now() < manualNavLockUntilRef.current) {
        return;
      }
      if (st <= 32) {
        setActiveSection('#home');
      } else if (st + winHeight >= docHeight - 28) {
        setActiveSection('#contact');
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const sectionIds = ['#home', '#about', '#skills', '#quotes', '#contact'];
    const sections = sectionIds
      .map((id) => document.querySelector(id))
      .filter((s): s is Element => Boolean(s));

    let spy: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window && sections.length) {
      spy = new IntersectionObserver(
        (entries) => {
          if (performance.now() < manualNavLockUntilRef.current) return;
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            setActiveSection(`#${entry.target.id}`);
          });
        },
        { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
      );
      sections.forEach((s) => spy?.observe(s));
    }

    return () => {
      io?.disconnect();
      spy?.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const effectiveColors = getEffectiveColors(activePreviewOverrides, theme);
  const hasPendingChanges = !areColorOverridesEqual(
    draftOverrides,
    colorOverrides
  ) ||
    draftWallpaper !== wallpaper ||
    draftWallpaperEnabled !== wallpaperEnabled ||
    draftWallpaperOverlay !== wallpaperOverlay;
  const currentYear = new Date().getFullYear();

  return (
    <>
      {(() => {
        const preset = getWallpaperPreset(wallpaper);
        if (!wallpaperEnabled || !preset.source) return null;
        return (
          <div
            className="site-wallpaper"
            aria-hidden="true"
            style={{
              '--wallpaper-image': `url("${preset.source}")`,
              '--wallpaper-position': preset.position,
              '--wallpaper-overlay': `${wallpaperOverlay / 100}`,
            } as React.CSSProperties}
          />
        );
      })()}

      {/* ================= BACKDROP ================= */}
      <div className="backdrop" aria-hidden="true">
        <div className="glow" />
        <div className="blob blob-pink" />
        <div className="blob blob-purple" />
        <canvas id="particles" data-testid="particles-canvas" ref={canvasRef} />
      </div>

      <div className="progress" id="progress" ref={progressRef} aria-hidden="true" />

      {/* ================= MAGIC APPLE NAVBAR ================= */}
      <MagicNavbar
        lang={lang}
        theme={theme}
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onToggleLanguage={handleToggleLanguage}
        onToggleTheme={handleToggleTheme}
        onOpenCustomizer={handleOpenCustomizer}
        themeBtnRef={themeBtnRef}
      />

      <main>
        {/* ================= HERO ================= */}
        <section id="home" className="hero-section">
              <div className="wrap hero">
                <div className="hero-copy">
                  <p
                    className="hero-kicker hero-stagger"
                    style={{ '--stagger': '0.04s' } as React.CSSProperties}
                  >
                    {t.hero.badge}
                  </p>

                  <h1
                    className="hero-stagger"
                    style={{ '--stagger': '0.10s' } as React.CSSProperties}
                  >
                    {t.hero.greetingPrefix}
                    <span className="grad grad-animated">Trần Trung Phong</span>
                  </h1>

                  <p
                    className="typing hero-stagger"
                    style={{ '--stagger': '0.16s' } as React.CSSProperties}
                    aria-label={t.hero.rolesAria}
                  >
                    <span className="typing-prefix" aria-hidden="true">
                      &lt;/&gt;
                    </span>
                    <span id="typed" ref={typedRef} />
                    <span className="caret" aria-hidden="true" />
                  </p>

                  <p
                    className="lead hero-stagger"
                    style={{ '--stagger': '0.22s' } as React.CSSProperties}
                  >
                    {t.hero.leadBeforeAge}
                    <strong>{t.hero.ageLocation}</strong>
                    {t.hero.leadBetween}
                    <strong>{t.hero.twoYears}</strong>
                    {t.hero.leadBetween2}
                    <strong>{t.hero.football}</strong>
                    {t.hero.leadBetween3}
                    <strong>{t.hero.redHero}</strong>
                    {t.hero.leadAfter}
                  </p>

                  <div
                    className="stats hero-stagger"
                    style={{ '--stagger': '0.28s' } as React.CSSProperties}
                  >
                    <div className="stat-card">
                      <b>2+</b>
                      <span>{t.hero.statYears}</span>
                    </div>
                    <div className="stat-card">
                      <b>13</b>
                      <span>{t.hero.statAge}</span>
                    </div>
                    <div className="stat-card">
                      <b>IT</b>
                      <span>{t.hero.statFocus}</span>
                    </div>
                  </div>

                  <div
                    className="cta hero-stagger"
                    style={{ '--stagger': '0.34s' } as React.CSSProperties}
                  >
                    <a className="btn btn-primary" href="#skills">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m3 17 6-6-6-6" />
                        <path d="M13 19h8" />
                      </svg>
                      {t.hero.ctaSkills}
                    </a>
                    <a
                      className="btn btn-ghost"
                      href="https://www.facebook.com/tran.phong.204376"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.77-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.44-4.92 8.44-9.94z" />
                      </svg>
                      {t.hero.ctaContact}
                    </a>
                  </div>
                </div>

                {/* ORB AVATAR */}
                <div
                  className="orb-wrap hero-stagger"
                  style={{ '--stagger': '0.18s' } as React.CSSProperties}
                >
                  <div className="orb-aura" aria-hidden="true" />
                  <div className="orb-float">
                    <div className="orb">
                      <div className="orb-inner orb-photo">
                        {!avatarError ? (
                          <img
                            id="avatarImg"
                            src="/src/assets/images/avatar_sharp_1795833899026.jpg"
                            alt={t.hero.avatarAlt}
                            decoding="async"
                            fetchPriority="high"
                            referrerPolicy="no-referrer"
                            onError={() => setAvatarError(true)}
                          />
                        ) : (
                          <div className="orb-mono" id="avatarFallback">
                            <span className="orb-initials grad">TP</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="orb-caption">13 y/o · Dev</p>
                  </div>
                </div>
              </div>
            </section>

            {/* ================= ABOUT ================= */}
            <section id="about">
              <div className="wrap">
                <div className="sec-head reveal">
                  <p className="sec-kicker">{t.about.kicker}</p>
                  <h2 className="sec-title">{t.about.title}</h2>
                  <p className="sec-desc">{t.about.desc}</p>
                </div>

                <div className="about-grid">
                  {t.about.cards.map((card, idx) => (
                    <article
                      key={card.icon}
                      className="card reveal"
                      style={{ '--d': `${(idx + 1) * 0.04}s` } as React.CSSProperties}
                    >
                      <div className="ico">{card.icon}</div>
                      <h3>{card.title}</h3>
                      <p>{card.desc}</p>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            {/* ================= SKILLS ================= */}
            <section id="skills">
              <div className="wrap">
                <div className="sec-head reveal">
                  <p className="sec-kicker">{t.skills.kicker}</p>
                  <h2 className="sec-title">{t.skills.title}</h2>
                  <p className="sec-desc">{t.skills.desc}</p>
                </div>

                <div className="skills-grid">
                  {t.skills.items.map((skill, idx) => (
                    <div
                      key={skill.name}
                      className="card skill-card skill reveal"
                      style={
                        idx > 0
                          ? ({ '--d': `.${String(idx * 5).padStart(2, '0')}s` } as React.CSSProperties)
                          : undefined
                      }
                    >
                      <div className="skill-top">
                        <span>{skill.name}</span>
                        <span className="skill-val">{skill.level}%</span>
                      </div>
                      <div className="bar">
                        <div className="bar-fill" data-level={skill.level} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* ================= QUOTES ================= */}
            <section id="quotes">
              <div className="wrap">
                <div className="sec-head reveal">
                  <p className="sec-kicker">{t.quotes.kicker}</p>
                  <h2 className="sec-title">{t.quotes.title}</h2>
                </div>

                <div className="quote-grid">
                  {t.quotes.items.map((quote, idx) => (
                    <blockquote
                      key={idx}
                      className="card quote reveal"
                      style={
                        idx > 0
                          ? ({ '--d': '.08s' } as React.CSSProperties)
                          : undefined
                      }
                    >
                      {quote.text}
                      <span className="quote-author">{quote.author}</span>
                    </blockquote>
                  ))}
                </div>
              </div>
            </section>

            {/* ================= CONTACT ================= */}
            <ContactSection lang={lang} />
      </main>

      {/* ================= FOOTER ================= */}
      <footer>
        <div className="wrap footer-inner">
          <div className="footer-copy">
            <p>
              © <span id="year">{currentYear}</span> Trần Trung Phong · Cam Lâm,
              Khánh Hòa
            </p>
            <p>
              {t.footer.madeWith}
              <span className="heart">❤️</span>
              {t.footer.madeSuffix}
            </p>
          </div>

          <div className="footer-links" aria-label={t.footer.quickLinksAria}>
            <a
              href="https://github.com/trantrungphong272-crypto"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
            <a
              href="https://www.facebook.com/tran.phong.204376"
              target="_blank"
              rel="noopener noreferrer"
            >
              Facebook
            </a>
            <a
              href="https://www.tiktok.com/@kenken8297"
              target="_blank"
              rel="noopener noreferrer"
            >
              TikTok
            </a>
            <a href="#contact">{t.footer.emailLink}</a>
          </div>
        </div>
      </footer>

      {/* ================= COLOR CUSTOMIZER (NHẤN PHÍM E HOẶC MENU) ================= */}
      <ColorCustomizer
        lang={lang}
        isOpen={customizerOpen}
        colors={effectiveColors}
        hasPendingChanges={hasPendingChanges}
        justApplied={justApplied}
        backgroundEffectsEnabled={backgroundEffectsEnabled}
        draftWallpaper={draftWallpaper}
        wallpaperEnabled={wallpaperEnabled}
        draftWallpaperEnabled={draftWallpaperEnabled}
        wallpaperOverlay={wallpaperOverlay}
        draftWallpaperOverlay={draftWallpaperOverlay}
        onColorChange={handleColorChange}
        onBackgroundEffectsChange={handleBackgroundEffectsChange}
        onWallpaperSelect={handleWallpaperSelect}
        onWallpaperOverlayChange={handleWallpaperOverlayChange}
        onWallpaperEnabledChange={handleWallpaperEnabledChange}
        onApply={handleApplyColors}
        onReset={handleResetColors}
        onClose={handleCloseCustomizer}
      />
    </>
  );
}

