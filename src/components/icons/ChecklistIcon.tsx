interface ChecklistIconProps {
  className?: string
}

export function ChecklistIcon({ className }: ChecklistIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="5" width="6" height="6" rx="1" />
      <path d="M4.5 8l1 1 2-2" />
      <line x1="12" y1="8" x2="21" y2="8" />
      <rect x="3" y="15" width="6" height="6" rx="1" />
      <line x1="12" y1="18" x2="21" y2="18" />
    </svg>
  )
}
