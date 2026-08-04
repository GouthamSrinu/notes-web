import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Page } from '../api/client'
import { hexToRgba } from '../lib/hexToRgba'
import { useClickOutside } from '../lib/useClickOutside'
import { ChevronDownIcon } from './icons/ChevronDownIcon'
import { EditIcon } from './icons/EditIcon'
import { CloseIcon } from './icons/CloseIcon'
import { Spinner } from './Spinner'

interface PageDropdownProps {
  pages: Page[]
  currentPage: Page
  onSelectPage: (page: Page) => void
  onCreatePage: (title: string, accentColor: string) => Promise<void>
  onChangeCurrentPageColor: (accentColor: string) => void
  onRenamePage: (pageId: number, title: string) => Promise<void>
  onDeletePage: (pageId: number) => Promise<void>
}

const DEFAULT_NEW_PAGE_COLOR = '#3b82f6'

export function PageDropdown({
  pages,
  currentPage,
  onSelectPage,
  onCreatePage,
  onChangeCurrentPageColor,
  onRenamePage,
  onDeletePage,
}: PageDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newColor, setNewColor] = useState(DEFAULT_NEW_PAGE_COLOR)
  const [isSubmittingCreate, setIsSubmittingCreate] = useState(false)

  const [editingPageId, setEditingPageId] = useState<number | null>(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [pendingRenameId, setPendingRenameId] = useState<number | null>(null)
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null)

  const containerRef = useRef<HTMLDivElement>(null)

  useClickOutside(containerRef, () => {
    setIsOpen(false)
    setIsCreating(false)
    setEditingPageId(null)
  })

  function handleSelect(page: Page) {
    onSelectPage(page)
    setIsOpen(false)
  }

  async function handleCreateSubmit(event: FormEvent) {
    event.preventDefault()
    if (!newTitle.trim() || isSubmittingCreate) return
    setIsSubmittingCreate(true)
    try {
      await onCreatePage(newTitle.trim(), newColor)
      setNewTitle('')
      setNewColor(DEFAULT_NEW_PAGE_COLOR)
      setIsCreating(false)
      setIsOpen(false)
    } finally {
      setIsSubmittingCreate(false)
    }
  }

  function startEditing(page: Page) {
    setEditingPageId(page.id)
    setEditingTitle(page.title)
  }

  async function handleRenameSubmit(event: FormEvent, pageId: number) {
    event.preventDefault()
    if (!editingTitle.trim() || pendingRenameId !== null) return
    setPendingRenameId(pageId)
    try {
      await onRenamePage(pageId, editingTitle.trim())
      setEditingPageId(null)
    } finally {
      setPendingRenameId(null)
    }
  }

  async function handleDelete(page: Page) {
    if (pendingDeleteId !== null) return
    const confirmed = window.confirm(`Delete "${page.title || 'Untitled'}"? Its notes go with it.`)
    if (!confirmed) return
    setPendingDeleteId(page.id)
    try {
      await onDeletePage(page.id)
    } finally {
      setPendingDeleteId(null)
    }
  }

  return (
    <div ref={containerRef} className="relative min-w-0 text-sm">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="flex w-full min-w-0 items-center gap-2 text-neutral-500 transition-colors hover:text-neutral-900 dark:hover:text-neutral-100"
      >
        <input
          type="color"
          value={currentPage.accent_color}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => onChangeCurrentPageColor(event.target.value)}
          title="Page color"
          className="h-3 w-4 shrink-0 cursor-pointer appearance-none rounded-sm border-none bg-transparent p-0"
          style={{ backgroundColor: currentPage.accent_color }}
        />
        <span className="min-w-0 truncate">{currentPage.title || 'Untitled'}</span>
        <ChevronDownIcon className="h-3.5 w-3.5 shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 z-50 mt-2 w-64 max-w-[calc(100vw-1rem)] rounded-md border border-neutral-100 bg-white py-1 shadow-lg dark:border-neutral-800 dark:bg-neutral-900">
          {pages.map((page) => {
            const isEditingThisRow = editingPageId === page.id
            const isRenamingThisRow = pendingRenameId === page.id
            const isDeletingThisRow = pendingDeleteId === page.id
            const isRowBusy = isRenamingThisRow || isDeletingThisRow

            if (isEditingThisRow) {
              return (
                <form
                  key={page.id}
                  onSubmit={(event) => handleRenameSubmit(event, page.id)}
                  className="flex items-center gap-2 px-3 py-1.5"
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: page.accent_color }}
                  />
                  <input
                    autoFocus
                    value={editingTitle}
                    onChange={(event) => setEditingTitle(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') setEditingPageId(null)
                    }}
                    disabled={isRenamingThisRow}
                    className="w-full bg-transparent text-neutral-800 outline-none disabled:opacity-50 dark:text-neutral-100"
                  />
                  {isRenamingThisRow && <Spinner className="h-3.5 w-3.5 shrink-0 text-neutral-400" />}
                </form>
              )
            }

            return (
              <div
                key={page.id}
                style={{ backgroundColor: hexToRgba(page.accent_color, page.id === currentPage.id ? 0.25 : 0.08) }}
                className="group flex w-full items-center gap-2 px-3 py-1.5"
              >
                <button
                  type="button"
                  onClick={() => handleSelect(page)}
                  disabled={isRowBusy}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left text-neutral-800 disabled:opacity-50 dark:text-neutral-100"
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: page.accent_color }}
                  />
                  <span className="truncate">{page.title || 'Untitled'}</span>
                </button>

                {isRowBusy ? (
                  <Spinner className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                ) : (
                  <div className="flex shrink-0 items-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => startEditing(page)}
                      className="text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
                    >
                      <EditIcon className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(page)}
                      className="text-neutral-400 hover:text-red-400"
                    >
                      <CloseIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )
          })}

          <div className="my-1 border-t border-neutral-100 dark:border-neutral-800" />

          {isCreating ? (
            <form onSubmit={handleCreateSubmit} className="flex items-center gap-2 px-3 py-1.5">
              <input
                type="color"
                value={newColor}
                onChange={(event) => setNewColor(event.target.value)}
                disabled={isSubmittingCreate}
                className="h-3 w-4 shrink-0 cursor-pointer appearance-none rounded-sm border-none bg-transparent p-0 disabled:opacity-50"
                style={{ backgroundColor: newColor }}
              />
              <input
                autoFocus
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                placeholder="Page name"
                disabled={isSubmittingCreate}
                className="w-full bg-transparent text-neutral-800 outline-none placeholder:text-neutral-300 disabled:opacity-50 dark:text-neutral-100 dark:placeholder:text-neutral-600"
              />
              {isSubmittingCreate && <Spinner className="h-3.5 w-3.5 shrink-0 text-neutral-400" />}
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="w-full px-3 py-1.5 text-left text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
            >
              + New page
            </button>
          )}
        </div>
      )}
    </div>
  )
}
