import { useCallback, useEffect, useState } from 'react'
import type { Note } from '../api/client'
import { assignTag, createNote, deleteNote, listNotes, removeTag, updateNote } from '../api/client'
import { NoteCard } from './NoteCard'
import { NoteFullscreenModal } from './NoteFullscreenModal'
import { PlusIcon } from './PlusIcon'
import { Spinner } from './Spinner'
import { findFreeNotePosition } from '../lib/findFreeNotePosition'

interface BoardProps {
  pageId: number
}

const ACCENT_COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#eab308', '#a855f7', '#ec4899']
const NEW_NOTE_WIDTH = 240
const NEW_NOTE_HEIGHT = 200

export function Board({ pageId }: BoardProps) {
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedNoteId, setExpandedNoteId] = useState<number | null>(null)
  const [isAddingNote, setIsAddingNote] = useState(false)

  useEffect(() => {
    listNotes(pageId).then((data) => {
      setNotes(data)
      setLoading(false)
    })
  }, [pageId])

  const handleAddNote = useCallback(async () => {
    if (isAddingNote) return // guard against a double-click firing this twice
    setIsAddingNote(true)
    try {
      // Scans for the first free grid slot given where notes *actually*
      // currently are (including any the user has dragged around), rather
      // than a random position that could land on top of an existing one.
      const { x, y } = findFreeNotePosition(notes, NEW_NOTE_WIDTH, NEW_NOTE_HEIGHT)
      const note = await createNote(pageId, {
        title: '',
        content: '',
        accent_color: ACCENT_COLORS[Math.floor(Math.random() * ACCENT_COLORS.length)],
        x,
        y,
      })
      setNotes((prev) => [...prev, note])
    } finally {
      setIsAddingNote(false)
    }
  }, [pageId, isAddingNote, notes])

  const handlePositionChange = useCallback((id: number, newX: number, newY: number) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, x: newX, y: newY } : n)))
    updateNote(id, { x: newX, y: newY })
  }, [])

  const handleSizeChange = useCallback((id: number, width: number, height: number) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, width, height } : n)))
    updateNote(id, { width, height })
  }, [])

  // Same local-state update as handleSizeChange but without the API call --
  // fired on every pointermove of an active resize so contentHeight/Width
  // below grow in step with the drag instead of only after it commits.
  // Calling updateNote() at this frequency would spam the API on every
  // frame, so persistence still happens once via handleSizeChange on release.
  const handleSizePreview = useCallback((id: number, width: number, height: number) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, width, height } : n)))
  }, [])

  const handleContentChange = useCallback((id: number, content: string) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, content } : n)))
    updateNote(id, { content })
  }, [])

  const handleTitleChange = useCallback((id: number, title: string) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, title } : n)))
    updateNote(id, { title })
  }, [])

  const handleAccentColorChange = useCallback((id: number, accentColor: string) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, accent_color: accentColor } : n)))
    updateNote(id, { accent_color: accentColor })
  }, [])

  const handleDelete = useCallback((id: number) => {
    setNotes((prev) => prev.filter((n) => n.id !== id))
    deleteNote(id)
  }, [])

  // Unlike the other handlers, assign/remove return the *full* updated note
  // (tags included) from the backend rather than us patching one field
  // locally -- get-or-create means we don't know the resulting tag's id
  // ahead of time, so there's nothing to optimistically merge in ourselves.
  const handleAssignTag = useCallback(async (id: number, name: string) => {
    const updated = await assignTag(id, name)
    setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)))
  }, [])

  const handleRemoveTag = useCallback(async (id: number, tagId: number) => {
    const updated = await removeTag(id, tagId)
    setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)))
  }, [])

  if (loading) {
    return <p className="p-6 text-neutral-400">Loading notes…</p>
  }

  const expandedNote = notes.find((n) => n.id === expandedNoteId) ?? null

  // Notes are positioned with CSS `transform` (not `top`/`left`), so the
  // browser computes this container's scrollable area from each note's
  // *painted* position. Framer Motion briefly clears a note's transform
  // (back to none, i.e. position 0,0) on every re-render of ANY note before
  // reapplying it a moment later -- for that one frame the container's
  // scrollWidth/scrollHeight collapses to its own clientWidth/clientHeight,
  // and the browser clamps scrollLeft/scrollTop to 0 as a result. It never
  // restores the old scroll offset once the transform comes back, so any
  // note's re-render -- typing a title, toggling the theme, anything -- was
  // silently resetting the whole board's scroll position. Giving the
  // container explicit min-width/min-height computed from the notes' actual
  // x/y/width/height (not their live transform) keeps its size stable
  // regardless of that transient transform flicker.
  const contentWidth = Math.max(0, ...notes.map((n) => n.x + n.width))
  const contentHeight = Math.max(0, ...notes.map((n) => n.y + n.height))

  return (
    <div
      className="relative h-full w-full"
      style={{ minWidth: contentWidth, minHeight: contentHeight }}
    >
      {notes.map((note) => (
        <NoteCard
          key={note.id}
          note={note}
          onPositionChange={handlePositionChange}
          onSizeChange={handleSizeChange}
          onSizePreview={handleSizePreview}
          onContentChange={handleContentChange}
          onTitleChange={handleTitleChange}
          onAccentColorChange={handleAccentColorChange}
          onAssignTag={handleAssignTag}
          onRemoveTag={handleRemoveTag}
          onDelete={handleDelete}
          onExpand={setExpandedNoteId}
        />
      ))}

      {expandedNote && (
        <NoteFullscreenModal
          note={expandedNote}
          onContentChange={handleContentChange}
          onTitleChange={handleTitleChange}
          onAccentColorChange={handleAccentColorChange}
          onAssignTag={handleAssignTag}
          onRemoveTag={handleRemoveTag}
          onClose={() => setExpandedNoteId(null)}
        />
      )}

      <button
        type="button"
        onClick={handleAddNote}
        disabled={isAddingNote}
        className="fixed bottom-6 right-6 flex h-12 w-12 items-center justify-center rounded-full bg-black text-white shadow-lg transition-transform hover:scale-105 disabled:opacity-60 dark:bg-white dark:text-black"
      >
        {isAddingNote ? <Spinner className="h-5 w-5" /> : <PlusIcon className="h-5 w-5" />}
      </button>
    </div>
  )
}
