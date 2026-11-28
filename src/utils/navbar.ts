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
