import { useRef, useState } from 'react'
import { useClickOutside } from '../lib/useClickOutside'
import { HistoryIcon } from './icons/HistoryIcon'

export function AiChatHistoryDropdown() {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  useClickOutside(containerRef, () => setIsOpen(false))

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        title="Recent chats"
        className="rounded p-1 text-neutral-400 transition-colors hover:text-neutral-900 dark:hover:text-neutral-100"
      >
        <HistoryIcon className="h-4 w-4" />
      </button>
      {isOpen && (
        <div className="absolute right-0 top-full z-10 mt-2 w-56 rounded-md border border-neutral-200 bg-white p-2 text-sm shadow-lg dark:border-neutral-800 dark:bg-neutral-900">
          {/* No chat-history endpoint exists yet -- this stays an empty
              state until conversations are actually persisted server-side. */}
          <p className="px-1 py-1 text-neutral-400">No past conversations yet.</p>
        </div>
      )}
    </div>
  )
}
