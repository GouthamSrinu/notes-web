interface SpinnerProps {
  className?: string
}

// A single-stroke spinning arc -- deliberately minimal (no dots, no
// multi-color), matching the rest of the app's plain-line icon style.
export function Spinner({ className }: SpinnerProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={`animate-spin ${className ?? ''}`}>
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="42"
        strokeDashoffset="32"
      />
    </svg>
  )
}
