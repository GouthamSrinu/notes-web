import { useRef, useState } from 'react'
import type { User } from '../api/client'
import { useClickOutside } from '../lib/useClickOutside'

interface ProfileMenuProps {
  user: User
  onLogout: () => void
}

export function ProfileMenu({ user, onLogout }: ProfileMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useClickOutside(containerRef, () => setIsOpen(false))

  const initial = user.email.charAt(0).toUpperCase()

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        title={user.email}
        className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-800 text-xs font-medium text-white transition-opacity hover:opacity-80 dark:bg-neutral-200 dark:text-black"
      >
        {initial}
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 z-50 mt-2 w-56 max-w-[calc(100vw-1rem)] rounded-md border border-neutral-100 bg-white py-2 shadow-lg dark:border-neutral-800 dark:bg-neutral-900">
          <p className="truncate px-3 pb-2 text-sm text-neutral-800 dark:text-neutral-100">
            {user.email}
          </p>
          <div className="border-t border-neutral-100 dark:border-neutral-800" />
          <button
            type="button"
            onClick={onLogout}
            className="w-full px-3 pt-2 text-left text-sm text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  )
}
