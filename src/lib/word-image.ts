/**
 * Tỷ lệ khung (rộng/cao) để giữ chỗ trước khi ảnh tải xong. Thiếu kích thước -> 1 (vuông);
 * kẹp 0.5–2 để ảnh quá dẹt/cao không làm vỡ bố cục.
 */
export function imageAspectRatio(image: { width: number | null; height: number | null }): number {
  const { width, height } = image;
  if (!width || !height || width <= 0 || height <= 0) return 1;
  return Math.min(2, Math.max(0.5, width / height));
}
