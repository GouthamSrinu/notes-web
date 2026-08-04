// Used for the page dropdown's row backgrounds -- a plain CSS `opacity` on
// the row would fade its text too, not just the background color, so we
// convert the stored hex color into an rgba() with a fixed low alpha
// instead, which only affects the background itself.
export function hexToRgba(hex: string, alpha: number): string {
  const normalized = hex.replace('#', '');
  const bigint = parseInt(normalized, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
