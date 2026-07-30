// A drawn plus, not a text "+" glyph -- font glyphs for "+" are rarely
// centered within their own bounding box (depends on the font's metrics),
// which is exactly why the FAB and corner pluses looked misaligned. An SVG
// built on a symmetric 24x24 viewBox is centered by construction.
interface PlusIconProps {
  className?: string
}

export function PlusIcon({ className }: PlusIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className={className}
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  )
}
