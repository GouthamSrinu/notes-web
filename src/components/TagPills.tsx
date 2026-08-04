import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import type { Tag } from '../api/client'
import { listTags } from '../api/client'
import { useClickOutside } from '../lib/useClickOutside'
import { PlusIcon } from './PlusIcon'
import { CloseIcon } from './icons/CloseIcon'
import { Spinner } from './Spinner'

interface TagPillsProps {
  tags: Tag[]
  onAssign: (name: string) => Promise<void>
  onRemove: (tagId: number) => Promise<void>
  size?: 'sm' | 'md'
}

const SEARCH_DEBOUNCE_MS = 200

export function TagPills({ tags, onAssign, onRemove, size = 'sm' }: TagPillsProps) {
  const [isAdding, setIsAdding] = useState(false)
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<Tag[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [pendingRemoveId, setPendingRemoveId] = useState<number | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useClickOutside(containerRef, () => {
    setIsAdding(false)
    setQuery('')
  })

  // Debounced search-as-you-type against the backend's tag list -- the same
  // field doubles as "search existing tags" and "type a brand new one",
  // rather than having a separate create step.
  useEffect(() => {
    if (!isAdding) return
    const timeout = setTimeout(() => {
      listTags(query || undefined).then(setSuggestions)
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timeout)
  }, [query, isAdding])

  function stopPropagation(event: ReactPointerEvent) {
    event.stopPropagation()
  }

  async function handleAssign(name: string) {
    const trimmed = name.trim()
    if (!trimmed || isSubmitting) return
    setIsSubmitting(true)
    try {
      await onAssign(trimmed)
      setQuery('')
      setIsAdding(false)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleRemove(tagId: number) {
    if (pendingRemoveId !== null) return
    setPendingRemoveId(tagId)
    try {
      await onRemove(tagId)
    } finally {
      setPendingRemoveId(null)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault()
      handleAssign(query)
    } else if (event.key === 'Escape') {
      setIsAdding(false)
      setQuery('')
    }
  }

  const pillTextClass = size === 'sm' ? 'text-[11px] px-1.5 py-0.5' : 'text-xs px-2 py-1'
  const unassignedSuggestions = suggestions.filter(
    (suggestion) => !tags.some((tag) => tag.id === suggestion.id),
  )
  const exactMatchExists = suggestions.some(
    (suggestion) => suggestion.name.toLowerCase() === query.trim().toLowerCase(),
  )

  return (
    <div
      ref={containerRef}
      onPointerDown={stopPropagation}
      className="flex flex-wrap items-center gap-1 rounded-full"
    >
      {tags.map((tag) => (
        <span
          key={tag.id}
          className={`inline-flex items-center gap-1 rounded-full bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300 ${pillTextClass}`}
        >
          {tag.name}
          {pendingRemoveId === tag.id ? (
            <Spinner className="h-2.5 w-2.5 text-neutral-400" />
          ) : (
            <button
              type="button"
              onClick={() => handleRemove(tag.id)}
              disabled={pendingRemoveId !== null}
              className="text-neutral-400 hover:text-red-400 disabled:opacity-50"
            >
              <CloseIcon className="h-2.5 w-2.5" />
            </button>
          )}
        </span>
      ))}

      {isAdding ? (
        <div className="relative">
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Tag…"
            disabled={isSubmitting}
            className={`w-16 rounded-full bg-neutral-100 text-neutral-800 outline-none disabled:opacity-50 dark:bg-neutral-800 dark:text-neutral-100 ${pillTextClass}`}
          />
          {isSubmitting && (
            <Spinner className="absolute top-1/2 right-1.5 h-2.5 w-2.5 -translate-y-1/2 text-neutral-400" />
          )}
          {!isSubmitting && (unassignedSuggestions.length > 0 || query.trim()) && (
            <div className="absolute top-full left-0 z-50 mt-1 w-32 max-w-[calc(100vw-1rem)] rounded-md border border-neutral-100 bg-white py-1 shadow-lg dark:border-neutral-800 dark:bg-neutral-900">
              {unassignedSuggestions.map((suggestion) => (
                <button
                  key={suggestion.id}
                  type="button"
                  onClick={() => handleAssign(suggestion.name)}
                  className="block w-full truncate px-2 py-1 text-left text-xs text-neutral-800 hover:bg-neutral-100 dark:text-neutral-100 dark:hover:bg-neutral-800"
                >
                  {suggestion.name}
                </button>
              ))}
              {query.trim() && !exactMatchExists && (
                <button
                  type="button"
                  onClick={() => handleAssign(query)}
                  className="block w-full truncate px-2 py-1 text-left text-xs text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  Create "{query.trim()}"
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="flex items-center justify-center rounded-full text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
        >
          <PlusIcon className={size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
        </button>
      )}
    </div>
  )
}
