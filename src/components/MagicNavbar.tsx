import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type ThemeMode } from '../utils/colors';
import { TRANSLATIONS, type Language } from '../utils/i18n';
import {
  calculateMagneticScale,
  computeDockIndicatorIndex,
  computeLiquidRect,
  computeLiquidStretch,
  computeRelativeLiquidRect,
  findNavIdAtPointerX,
  resolveDockSwipeTarget,
  shouldCompactNavbar,
  stepLiquidSpring,
  type LiquidRect,
  type LiquidSpringState,
} from '../utils/navbar';

interface MagicNavbarProps {
  lang: Language;
  theme: ThemeMode;
  activeSection: string;
  onSelectSection: (sectionId: string) => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onOpenCustomizer?: () => void;
  themeBtnRef?: React.RefObject<HTMLButtonElement | null>;
}

interface NavItem {
  id: string;
  href: string;
  label: string;
}

function renderNavIcon(id: string, size = 15): React.ReactNode {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
    className: 'nav-item-icon',
  };

  switch (id) {
    case '#home':
      return (
        <svg {...common}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9.5" />
        </svg>
      );
    case '#about':
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="3.6" />
          <path d="M5 19.5a7 7 0 0 1 14 0" />
        </svg>
      );
    case '#skills':
      return (
        <svg {...common}>
          <path d="m8 8-4 4 4 4" />
          <path d="m16 8 4 4-4 4" />
          <path d="m13.5 5-3 14" />
        </svg>
      );
    case '#quotes':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" />
        </svg>
      );
    case '#contact':
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="m4 7 8 6 8-6" />
        </svg>
      );
    default:
      return null;
  }
}

function applyLiquidStyles(
  el: HTMLElement | null,
  state: LiquidSpringState,
  visible: boolean,
  allowStretch: boolean
) {
  if (!el) return;
  if (!visible || state.w <= 0 || state.h <= 0) {
    el.style.opacity = '0';
    return;
  }
  const { scaleX, scaleY } = allowStretch
    ? computeLiquidStretch(state.vx, state.vw)
    : { scaleX: 1, scaleY: 1 };

  el.style.width = `${state.w.toFixed(2)}px`;
  el.style.height = `${state.h.toFixed(2)}px`;
  el.style.transform = `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(2)}px, 0) scale(${scaleX}, ${scaleY})`;
  el.style.opacity = '1';
}

/**
 * Thanh điều hướng Magic Apple Navbar với hiệu ứng Liquid Glass Following Indicator:
 * - Một lớp kính mờ duy nhất (Desktop #pill / Mobile #dockPill) trượt liên tục với Spring Physics,
 *   tự co giãn nhẹ theo vận tốc (Liquid Glass Stretch) và thích ứng kích thước theo từng mục.
 * - Desktop: Theo dõi con trỏ chuột (hover), focus bàn phím, và tự trượt về mục active khi rời chuột.
 * - Mobile (<= 760px): Chạm hoặc vuốt ngón tay trực tiếp trên Bottom Dock để lớp kính trượt theo ngón tay.
 */
export const MagicNavbar: React.FC<MagicNavbarProps> = ({
  lang,
  theme,
  activeSection,
  onSelectSection,
  onToggleLanguage,
  onToggleTheme,
  onOpenCustomizer,
  themeBtnRef,
}) => {
  const t = TRANSLATIONS[lang];
  const [isCompact, setIsCompact] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [scrubIndex, setScrubIndex] = useState<number | null>(null);

  const shellRef = useRef<HTMLElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const navCenterRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const dockInnerRef = useRef<HTMLDivElement | null>(null);
  const dockPillRef = useRef<HTMLSpanElement | null>(null);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);

  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const dockLinkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  // Desktop Liquid Spring state
  const desktopSpringRef = useRef<LiquidSpringState>({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    vx: 0,
    vy: 0,
    vw: 0,
    vh: 0,
  });
  const desktopTargetRef = useRef<{ x: number; y: number; w: number; h: number }>({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
  });
  const desktopVisibleRef = useRef(false);
  const desktopRafRef = useRef<number | null>(null);
  const desktopLastTimeRef = useRef<number>(0);
  const desktopInitializedRef = useRef(false);
  const leaveTimerRef = useRef<number | null>(null);

  // Mobile Dock Liquid Spring state
  const dockSpringRef = useRef<LiquidSpringState>({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    vx: 0,
    vy: 0,
    vw: 0,
    vh: 0,
  });
  const dockTargetRef = useRef<{ x: number; y: number; w: number; h: number }>({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
  });
  const dockVisibleRef = useRef(false);
  const dockRafRef = useRef<number | null>(null);
  const dockLastTimeRef = useRef<number>(0);
  const dockInitializedRef = useRef(false);
  const dockSpringCfgRef = useRef<{ stiffness: number; damping: number }>({
    stiffness: 340,
    damping: 26,
  });

  // Touch drag/swipe scrubbing state on Mobile Dock
  const swipeRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    isDragging: boolean;
    previewIndex: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    isDragging: false,
    previewIndex: 0,
  });
  const suppressDockClickRef = useRef(false);

  // Magnetic hover rAF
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

  const navItemIds = useMemo(() => navItems.map((item) => item.id), [navItems]);
  const currentActiveId = activeSection || '#home';
  const desktopVisualId = hoveredId ?? currentActiveId;
  const desktopVisualIdRef = useRef(desktopVisualId);
  desktopVisualIdRef.current = desktopVisualId;

  const activeDockIndex =
    scrubIndex !== null
      ? scrubIndex
      : computeDockIndicatorIndex(currentActiveId, navItemIds);
  const activeDockIdRef = useRef(navItems[activeDockIndex]?.id ?? '#home');
  activeDockIdRef.current = navItems[activeDockIndex]?.id ?? '#home';

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* =========================================================
     DESKTOP LIQUID SPRING RUNNER
     ========================================================= */
  const runDesktopSpringLoop = useCallback(() => {
    if (desktopRafRef.current !== null) return;
    desktopLastTimeRef.current = performance.now();

    const step = (now: number) => {
      const dt = (now - desktopLastTimeRef.current) / 1000;
      desktopLastTimeRef.current = now;

      const { state, settled } = stepLiquidSpring(
        desktopSpringRef.current,
        desktopTargetRef.current,
        dt,
        { stiffness: 430, damping: 29 }
      );
      desktopSpringRef.current = state;
      applyLiquidStyles(pillRef.current, state, desktopVisibleRef.current, !settled);

      if (settled) {
        desktopRafRef.current = null;
        return;
      }
      desktopRafRef.current = requestAnimationFrame(step);
    };

    desktopRafRef.current = requestAnimationFrame(step);
  }, []);

  const moveDesktopLiquidToRect = useCallback(
    (rect: LiquidRect, instant = false) => {
      if (!rect.visible) {
        desktopVisibleRef.current = false;
        applyLiquidStyles(pillRef.current, desktopSpringRef.current, false, false);
        return;
      }

      const target = {
        x: rect.left,
        y: rect.top,
        w: rect.width,
        h: rect.height,
      };
      desktopTargetRef.current = target;
      desktopVisibleRef.current = true;

      if (instant || prefersReducedMotion() || desktopSpringRef.current.w <= 0) {
        if (desktopRafRef.current !== null) {
          cancelAnimationFrame(desktopRafRef.current);
          desktopRafRef.current = null;
        }
        const snapped: LiquidSpringState = {
          ...target,
          vx: 0,
          vy: 0,
          vw: 0,
          vh: 0,
        };
        desktopSpringRef.current = snapped;
        applyLiquidStyles(pillRef.current, snapped, true, false);
        return;
      }

      runDesktopSpringLoop();
    },
    [runDesktopSpringLoop]
  );

  const moveDesktopLiquidToId = useCallback(
    (sectionId: string, instant = false) => {
      const targetEl =
        linkRefs.current[sectionId] ?? linkRefs.current['#home'] ?? null;
      const containerEl = navCenterRef.current;
      if (!targetEl || !containerEl) {
        moveDesktopLiquidToRect(
          { left: 0, top: 0, width: 0, height: 0, visible: false },
          instant
        );
        return;
      }
      const rect = computeRelativeLiquidRect(
        targetEl.getBoundingClientRect(),
        containerEl.getBoundingClientRect()
      );
      moveDesktopLiquidToRect(rect, instant);
    },
    [moveDesktopLiquidToRect]
  );

  /* =========================================================
     MOBILE DOCK LIQUID SPRING RUNNER
     ========================================================= */
  const runDockSpringLoop = useCallback(() => {
    if (dockRafRef.current !== null) return;
    dockLastTimeRef.current = performance.now();

    const step = (now: number) => {
      const dt = (now - dockLastTimeRef.current) / 1000;
      dockLastTimeRef.current = now;

      const { state, settled } = stepLiquidSpring(
        dockSpringRef.current,
        dockTargetRef.current,
        dt,
        dockSpringCfgRef.current
      );
      dockSpringRef.current = state;
      applyLiquidStyles(dockPillRef.current, state, dockVisibleRef.current, !settled);

      if (settled) {
        dockRafRef.current = null;
        return;
      }
      dockRafRef.current = requestAnimationFrame(step);
    };

    dockRafRef.current = requestAnimationFrame(step);
  }, []);

  const moveDockLiquidToRect = useCallback(
    (rect: LiquidRect, instant = false, springCfg = { stiffness: 360, damping: 27 }) => {
      if (!rect.visible) {
        dockVisibleRef.current = false;
        applyLiquidStyles(dockPillRef.current, dockSpringRef.current, false, false);
        return;
      }

      const target = {
        x: rect.left,
        y: rect.top,
        w: rect.width,
        h: rect.height,
      };
      dockTargetRef.current = target;
      dockVisibleRef.current = true;
      dockSpringCfgRef.current = springCfg;

      if (instant || prefersReducedMotion() || dockSpringRef.current.w <= 0) {
        if (dockRafRef.current !== null) {
          cancelAnimationFrame(dockRafRef.current);
          dockRafRef.current = null;
        }
        const snapped: LiquidSpringState = {
          ...target,
          vx: 0,
          vy: 0,
          vw: 0,
          vh: 0,
        };
        dockSpringRef.current = snapped;
        applyLiquidStyles(dockPillRef.current, snapped, true, false);
        return;
      }

      runDockSpringLoop();
    },
    [runDockSpringLoop]
  );

  const moveDockLiquidToId = useCallback(
    (sectionId: string, instant = false) => {
      const targetEl =
        dockLinkRefs.current[sectionId] ?? dockLinkRefs.current['#home'] ?? null;
      moveDockLiquidToRect(computeLiquidRect(targetEl), instant);
    },
    [moveDockLiquidToRect]
  );

  /* =========================================================
     SYNC ON STATE / FONT / RESIZE CHANGES
     ========================================================= */
  useEffect(() => {
    const isFirst = !desktopInitializedRef.current;
    desktopInitializedRef.current = true;
    const rafId = requestAnimationFrame(() => {
      moveDesktopLiquidToId(desktopVisualId, isFirst);
    });
    return () => cancelAnimationFrame(rafId);
  }, [lang, desktopVisualId, moveDesktopLiquidToId]);

  useEffect(() => {
    if (swipeRef.current.isDragging) return;
    const isFirst = !dockInitializedRef.current;
    dockInitializedRef.current = true;
    const targetItem = navItems[activeDockIndex] ?? navItems[0];
    const rafId = requestAnimationFrame(() => {
      moveDockLiquidToId(targetItem.id, isFirst);
    });
    return () => cancelAnimationFrame(rafId);
  }, [lang, activeDockIndex, navItems, moveDockLiquidToId]);

  useEffect(() => {
    const handleResize = () => {
      moveDesktopLiquidToId(desktopVisualIdRef.current, true);
      moveDockLiquidToId(activeDockIdRef.current, true);
    };

    window.addEventListener('resize', handleResize, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        moveDesktopLiquidToId(desktopVisualIdRef.current, false);
        if (!swipeRef.current.isDragging) {
          moveDockLiquidToId(activeDockIdRef.current, true);
        }
      });
      if (navCenterRef.current) ro.observe(navCenterRef.current);
      if (dockInnerRef.current) ro.observe(dockInnerRef.current);
    }

    let cancelled = false;
    if (document.fonts) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          moveDesktopLiquidToId(desktopVisualIdRef.current, true);
          moveDockLiquidToId(activeDockIdRef.current, true);
        }
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
      ro?.disconnect();
    };
  }, [moveDesktopLiquidToId, moveDockLiquidToId]);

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

  // Đóng menu mobile khi bấm ESC hoặc chạm ra ngoài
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

  // Cleanup all animation frames & timers on unmount
  useEffect(() => {
    return () => {
      if (magneticRafRef.current !== null) cancelAnimationFrame(magneticRafRef.current);
      if (desktopRafRef.current !== null) cancelAnimationFrame(desktopRafRef.current);
      if (dockRafRef.current !== null) cancelAnimationFrame(dockRafRef.current);
      if (leaveTimerRef.current !== null) window.clearTimeout(leaveTimerRef.current);
    };
  }, []);

  /* =========================================================
     DESKTOP HOVER / MAGNETIC / SPECULAR LIGHT
     ========================================================= */
  const handleNavMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (
      prefersReducedMotion() ||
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

      const pill = pillRef.current;
      if (pill) {
        const pr = pill.getBoundingClientRect();
        if (pr.width > 0) {
          pill.style.setProperty('--pmx', `${pt.x - pr.left}px`);
          pill.style.setProperty('--pmy', `${pt.y - pr.top}px`);
        }
      }

      for (const item of navItems) {
        const link = linkRefs.current[item.id];
        if (!link) continue;
        const r = link.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const scale = calculateMagneticScale(pt.x, cx, 100, 0.09);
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

  const handleLinkEnter = (itemId: string) => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    setHoveredId(itemId);
  };

  const handleListPointerMove = (e: React.PointerEvent<HTMLUListElement>) => {
    if (e.pointerType === 'touch') return;
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    const itemBoxes = navItems
      .map((item) => {
        const el = linkRefs.current[item.id];
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { id: item.id, left: r.left, right: r.right };
      })
      .filter((x): x is { id: string; left: number; right: number } => Boolean(x));

    const hitId = findNavIdAtPointerX(e.clientX, itemBoxes);
    if (hitId) {
      setHoveredId((prev) => (prev === hitId ? prev : hitId));
    }
  };

  const handleListMouseLeave = () => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
    }
    leaveTimerRef.current = window.setTimeout(() => {
      leaveTimerRef.current = null;
      setHoveredId(null);
    }, 35);
  };

  const handleListBlur = (e: React.FocusEvent<HTMLUListElement>) => {
    const nextFocus = e.relatedTarget as Node | null;
    if (!nextFocus || !listRef.current?.contains(nextFocus)) {
      setHoveredId(null);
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

  const handleNavClick = (item: NavItem, fromMobile = false) => {
    setMobileMenuOpen(false);
    if (fromMobile) {
      setHoveredId(null);
    }
    if (item.id.startsWith('#')) {
      onSelectSection(item.id);
    }
  };

  /* =========================================================
     MOBILE DOCK TOUCH & SWIPE SCRUBBING
     ========================================================= */
  const handleDockPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    swipeRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      isDragging: false,
      previewIndex: activeDockIndex,
    };
  };

  const handleDockPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const sw = swipeRef.current;
    if (!sw.active || sw.pointerId !== e.pointerId) return;

    const dx = e.clientX - sw.startX;
    const dy = e.clientY - sw.startY;

    if (!sw.isDragging) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        sw.isDragging = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Bỏ qua nếu trình duyệt không hỗ trợ capture
        }
      } else {
        return;
      }
    }

    const inner = dockInnerRef.current;
    if (!inner) return;
    const containerRect = inner.getBoundingClientRect();
    const pad = 4;
    const usableWidth = Math.max(1, containerRect.width - pad * 2);
    const { index, clampedLeft, itemWidth } = resolveDockSwipeTarget(
      e.clientX,
      containerRect.left + pad,
      usableWidth,
      navItems.length
    );

    sw.previewIndex = index;
    setScrubIndex((prev) => (prev === index ? prev : index));

    const refTab = dockLinkRefs.current[navItems[index].id];
    const refRect = computeLiquidRect(refTab);
    const h = refRect.visible ? refRect.height : Math.max(42, containerRect.height - pad * 2);
    const top = refRect.visible ? refRect.top : pad;

    const dockPill = dockPillRef.current;
    if (dockPill) {
      const pr = dockPill.getBoundingClientRect();
      if (pr.width > 0) {
        dockPill.style.setProperty('--pmx', `${e.clientX - pr.left}px`);
        dockPill.style.setProperty('--pmy', `${e.clientY - pr.top}px`);
      }
    }

    moveDockLiquidToRect(
      {
        left: pad + clampedLeft,
        top,
        width: itemWidth,
        height: h,
        visible: true,
      },
      false,
      { stiffness: 620, damping: 34 }
    );
  };

  const finishDockSwipe = (e: React.PointerEvent<HTMLDivElement>, commit: boolean) => {
    const sw = swipeRef.current;
    if (!sw.active || sw.pointerId !== e.pointerId) return;

    const wasDragging = sw.isDragging;
    const chosenIdx = sw.previewIndex;
    sw.active = false;
    sw.isDragging = false;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Bỏ qua nếu capture đã kết thúc
    }

    setScrubIndex(null);

    if (wasDragging) {
      suppressDockClickRef.current = true;
      window.setTimeout(() => {
        suppressDockClickRef.current = false;
      }, 160);

      const targetItem = navItems[chosenIdx] ?? navItems[0];
      if (commit && targetItem) {
        onSelectSection(targetItem.id);
        moveDockLiquidToId(targetItem.id, false);
        const sectionEl = document.querySelector(targetItem.href);
        if (sectionEl) {
          sectionEl.scrollIntoView({
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          });
        }
      } else {
        moveDockLiquidToId(currentActiveId, false);
      }
    }
  };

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
            <img className="brand-mark" src="/brand/kenken-mark.png" alt="" />
            <span className="brand-text">Trần Trung Phong</span>
          </a>

          <div className="nav-center" ref={navCenterRef}>
            <span
              className="pill liquid-pill"
              id="pill"
              ref={pillRef}
              data-target={desktopVisualId}
              aria-hidden="true"
            >
              <span className="liquid-pill-sheen" />
            </span>
            <ul
              className="nav-list nav-links"
              id="navList"
              ref={listRef}
              onPointerMove={handleListPointerMove}
              onMouseLeave={handleListMouseLeave}
              onBlur={handleListBlur}
            >
              {navItems.map((item, idx) => {
                const isActive = currentActiveId === item.id;
                const isVisualTarget = desktopVisualId === item.id;
                return (
                  <li key={item.id}>
                    <a
                      ref={(el) => {
                        linkRefs.current[item.id] = el;
                      }}
                      href={item.href}
                      className={`nav-link${isActive ? ' active' : ''}${
                        isVisualTarget ? ' is-glass-target' : ''
                      }`}
                      aria-current={isActive ? 'page' : undefined}
                      onMouseEnter={() => handleLinkEnter(item.id)}
                      onFocus={() => handleLinkEnter(item.id)}
                      onKeyDown={(e) => handleLinkKeyDown(e, idx)}
                      onClick={() => handleNavClick(item, false)}
                    >
                      <span className="nav-link-inner">
                        {renderNavIcon(item.id, 14)}
                        <span className="nav-link-label">{item.label}</span>
                      </span>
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
                width="17"
                height="17"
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
                width="17"
                height="17"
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
              <span />
            </button>
          </div>
        </nav>
      </header>

      {/* Expanded Apple Liquid Glass menu: exclusively holds Customize Palette */}
      <div
        className={`mobile-menu${mobileMenuOpen ? ' open' : ''}`}
        id="mobileMenu"
        ref={mobileMenuRef}
        role="region"
        aria-label={t.nav.mobileAria}
        aria-hidden={!mobileMenuOpen}
      >
        <button
          type="button"
          className="mobile-menu-action liquid-palette-btn"
          tabIndex={mobileMenuOpen ? 0 : -1}
          onClick={() => {
            setMobileMenuOpen(false);
            onOpenCustomizer?.();
          }}
        >
          <span className="liquid-palette-sheen" aria-hidden="true" />
          <span className="liquid-palette-badge" aria-hidden="true">
            🎨
          </span>
          <span className="liquid-palette-copy">
            <span className="liquid-palette-title">{t.nav.customizeColors}</span>
            <span className="liquid-palette-sub">{t.nav.customizeColorsHint}</span>
          </span>
          <svg
            className="liquid-palette-chevron"
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>

      {/* Mobile-first floating bottom Liquid Glass Dock (supports tap & finger swipe) */}
      <nav
        className="mobile-dock"
        aria-label={t.nav.dockAria}
      >
        <div
          ref={dockInnerRef}
          className={`mobile-dock-inner${scrubIndex !== null ? ' is-scrubbing' : ''}`}
          style={
            {
              '--dock-count': navItems.length,
            } as React.CSSProperties
          }
          onPointerDown={handleDockPointerDown}
          onPointerMove={handleDockPointerMove}
          onPointerUp={(e) => finishDockSwipe(e, true)}
          onPointerCancel={(e) => finishDockSwipe(e, false)}
        >
          <span
            className="dock-pill liquid-pill"
            id="dockPill"
            ref={dockPillRef}
            data-target={navItems[activeDockIndex]?.id ?? '#home'}
            aria-hidden="true"
          >
            <span className="liquid-pill-sheen" />
          </span>
          {navItems.map((item, idx) => {
            const isActive = currentActiveId === item.id;
            const isGlassTarget = idx === activeDockIndex;
            return (
              <a
                key={item.id}
                ref={(el) => {
                  dockLinkRefs.current[item.id] = el;
                }}
                href={item.href}
                className={`dock-item${isActive ? ' active' : ''}${
                  isGlassTarget ? ' is-glass-target' : ''
                }`}
                aria-current={isActive ? 'page' : undefined}
                draggable={false}
                onClick={(e) => {
                  if (suppressDockClickRef.current) {
                    e.preventDefault();
                    return;
                  }
                  handleNavClick(item, true);
                }}
              >
                {renderNavIcon(item.id, 18)}
                <span className="dock-label">{item.label}</span>
              </a>
            );
          })}
        </div>
      </nav>
    </>
  );
};
