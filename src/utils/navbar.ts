export interface PillTargetBounds {
  offsetLeft: number;
  offsetWidth: number;
}

export interface PillGeometry {
  left: number;
  width: number;
  visible: boolean;
}

/**
 * Tính toán độ phóng đại từ tính (Magnetic Hover) cho từng mục điều hướng
 * dựa trên khoảng cách từ con trỏ chuột đến tâm của mục đó (smoothstep).
 */
export function calculateMagneticScale(
  pointerX: number,
  itemCenterX: number,
  radius = 100,
  maxScale = 0.14
): number {
  if (radius <= 0 || maxScale <= 0) return 1;
  const dist = Math.abs(pointerX - itemCenterX);
  const t = Math.max(0, 1 - dist / radius);
  const smooth = t * t * (3 - 2 * t);
  return Number((1 + maxScale * smooth).toFixed(3));
}

/**
 * Xác định trạng thái thu gọn (compact) của thanh điều hướng khi cuộn trang.
 */
export function shouldCompactNavbar(scrollY: number, threshold = 24): boolean {
  return scrollY > threshold;
}

/**
 * Tính tọa độ & chiều rộng cho viên sáng trượt (sliding pill) trong navbar.
 */
export function computePillGeometry(
  target: PillTargetBounds | null | undefined
): PillGeometry {
  if (!target || target.offsetWidth <= 0) {
    return { left: 0, width: 0, visible: false };
  }
  return {
    left: target.offsetLeft,
    width: target.offsetWidth,
    visible: true,
  };
}

/**
 * Tính tỷ lệ tiến trình cuộn trang chuẩn hóa trong khoảng [0, 1] cho GPU scaleX.
 */
export function computeScrollProgress(
  scrollY: number,
  scrollHeight: number,
  innerHeight: number
): number {
  const max = scrollHeight - innerHeight;
  if (max <= 0 || !Number.isFinite(scrollY)) return 0;
  return Math.min(1, Math.max(0, scrollY / max));
}

/**
 * Tính vị trí phần trăm cho viên sáng trượt trên Mobile Bottom Dock.
 */
export function computeDockIndicatorIndex(
  activeId: string,
  orderedIds: readonly string[]
): number {
  const idx = orderedIds.indexOf(activeId);
  return idx >= 0 ? idx : 0;
}

/**
 * Tách chuỗi theo cụm ký tự (grapheme) để hiệu ứng gõ chữ không cắt đôi emoji/surrogate pair.
 */
export function splitGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const SegmenterCtor = (
      Intl as unknown as {
        Segmenter?: new (
          locale?: string,
          opts?: { granularity: 'grapheme' }
        ) => { segment: (input: string) => Iterable<{ segment: string }> };
      }
    ).Segmenter;
    if (SegmenterCtor) {
      const segmenter = new SegmenterCtor(undefined, { granularity: 'grapheme' });
      return Array.from(segmenter.segment(text), (item) => item.segment);
    }
  }
  return Array.from(text);
}

export interface LiquidTargetElement {
  offsetLeft: number;
  offsetTop: number;
  offsetWidth: number;
  offsetHeight: number;
}

export interface LiquidRect {
  left: number;
  top: number;
  width: number;
  height: number;
  visible: boolean;
}

export interface LiquidSpringState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  vw: number;
  vh: number;
}

/**
 * Đo tọa độ và kích thước chính xác (left, top, width, height) của một mục navbar.
 */
export function computeLiquidRect(
  target: LiquidTargetElement | null | undefined
): LiquidRect {
  if (!target || target.offsetWidth <= 0 || target.offsetHeight <= 0) {
    return { left: 0, top: 0, width: 0, height: 0, visible: false };
  }
  return {
    left: target.offsetLeft,
    top: target.offsetTop,
    width: target.offsetWidth,
    height: target.offsetHeight,
    visible: true,
  };
}

/**
 * Bước mô phỏng lò xo (Spring Physics) cho lớp kính Liquid Glass.
 * Giữ chuyển động liên tục khi đổi mục nhanh và tự dừng khi ổn định.
 */
export function stepLiquidSpring(
  state: LiquidSpringState,
  target: { x: number; y: number; w: number; h: number },
  dtSeconds: number,
  config?: { stiffness?: number; damping?: number }
): { state: LiquidSpringState; settled: boolean } {
  const stiffness = config?.stiffness ?? 400;
  const damping = config?.damping ?? 28;
  const safeDt = Math.min(0.16, Math.max(0.001, dtSeconds));
  const subSteps = Math.max(1, Math.min(14, Math.ceil(safeDt / 0.012)));
  const hDt = safeDt / subSteps;

  let { x, y, w, h, vx, vy, vw, vh } = state;

  for (let i = 0; i < subSteps; i++) {
    const ax = (target.x - x) * stiffness - vx * damping;
    const ay = (target.y - y) * stiffness - vy * damping;
    const aw = (target.w - w) * stiffness - vw * damping;
    const ah = (target.h - h) * stiffness - vh * damping;

    vx += ax * hDt;
    vy += ay * hDt;
    vw += aw * hDt;
    vh += ah * hDt;

    x += vx * hDt;
    y += vy * hDt;
    w += vw * hDt;
    h += vh * hDt;
  }

  const posEps = 0.08;
  const velEps = 0.25;
  const settled =
    Math.abs(target.x - x) < posEps &&
    Math.abs(target.y - y) < posEps &&
    Math.abs(target.w - w) < posEps &&
    Math.abs(target.h - h) < posEps &&
    Math.abs(vx) < velEps &&
    Math.abs(vy) < velEps &&
    Math.abs(vw) < velEps &&
    Math.abs(vh) < velEps;

  if (settled) {
    return {
      state: {
        x: target.x,
        y: target.y,
        w: target.w,
        h: target.h,
        vx: 0,
        vy: 0,
        vw: 0,
        vh: 0,
      },
      settled: true,
    };
  }

  return {
    state: { x, y, w, h, vx, vy, vw, vh },
    settled: false,
  };
}

/**
 * Tính độ co giãn đàn hồi nhẹ theo vận tốc trượt (Liquid Glass stretch).
 */
export function computeLiquidStretch(
  vx: number,
  vw = 0
): { scaleX: number; scaleY: number } {
  const speed = Math.abs(vx) + Math.abs(vw) * 0.35;
  const impulse = Math.min(0.11, speed / 4800);
  const scaleX = Number((1 + impulse).toFixed(4));
  const scaleY = Number((1 - impulse * 0.42).toFixed(4));
  return { scaleX, scaleY };
}

/**
 * Tính vị trí kính mờ & chỉ số mục đang chọn khi người dùng vuốt ngón tay trên Mobile Dock.
 */
export function resolveDockSwipeTarget(
  pointerClientX: number,
  innerLeft: number,
  innerWidth: number,
  itemCount: number
): { index: number; clampedLeft: number; itemWidth: number } {
  if (itemCount <= 0 || innerWidth <= 0) {
    return { index: 0, clampedLeft: 0, itemWidth: 0 };
  }
  const itemWidth = innerWidth / itemCount;
  const relX = pointerClientX - innerLeft;
  const rawLeft = relX - itemWidth / 2;
  const maxLeft = Math.max(0, innerWidth - itemWidth);
  const clampedLeft = Math.max(0, Math.min(maxLeft, rawLeft));
  const rawIndex = Math.floor(relX / itemWidth);
  const index = Math.max(0, Math.min(itemCount - 1, rawIndex));
  return { index, clampedLeft, itemWidth };
}

export interface BoundingRectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Tính tọa độ và kích thước chính xác của mục tiêu tương đối so với container bằng getBoundingClientRect().
 */
export function computeRelativeLiquidRect(
  targetRect: BoundingRectLike | null | undefined,
  containerRect: BoundingRectLike | null | undefined
): LiquidRect {
  if (
    !targetRect ||
    !containerRect ||
    targetRect.width <= 0 ||
    targetRect.height <= 0
  ) {
    return { left: 0, top: 0, width: 0, height: 0, visible: false };
  }
  return {
    left: Number((targetRect.left - containerRect.left).toFixed(2)),
    top: Number((targetRect.top - containerRect.top).toFixed(2)),
    width: Number(targetRect.width.toFixed(2)),
    height: Number(targetRect.height.toFixed(2)),
    visible: true,
  };
}

/**
 * Tìm ID mục Navbar gần con trỏ chuột theo trục X (loại bỏ vùng chết ở khe giữa các nút).
 */
export function findNavIdAtPointerX(
  pointerClientX: number,
  items: ReadonlyArray<{ id: string; left: number; right: number }>
): string | null {
  if (items.length === 0 || !Number.isFinite(pointerClientX)) return null;

  for (const item of items) {
    if (pointerClientX >= item.left && pointerClientX <= item.right) {
      return item.id;
    }
  }

  let closestId: string | null = null;
  let minDist = Infinity;
  for (const item of items) {
    const center = (item.left + item.right) / 2;
    const dist = Math.abs(pointerClientX - center);
    if (dist < minDist) {
      minDist = dist;
      closestId = item.id;
    }
  }
  return closestId;
}

