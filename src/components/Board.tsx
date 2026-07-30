import { useCallback, useEffect, useState } from 'react'
import type { Note } from '../api/client'
import { createNote, deleteNote, listNotes, updateNote } from '../api/client'
import { NoteCard } from './NoteCard'
import { NoteFullscreenModal } from './NoteFullscreenModal'
import { PlusIcon } from './PlusIcon'

interface BoardProps {
  pageId: number
}

const ACCENT_COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#eab308', '#a855f7', '#ec4899']

export function Board({ pageId }: BoardProps) {
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedNoteId, setExpandedNoteId] = useState<number | null>(null)

  useEffect(() => {
    listNotes(pageId).then((data) => {
      setNotes(data)
      setLoading(false)
    })
  }, [pageId])

  const handleAddNote = useCallback(async () => {
    const note = await createNote(pageId, {
      title: '',
      content: '',
      accent_color: ACCENT_COLORS[Math.floor(Math.random() * ACCENT_COLORS.length)],
      x: 40 + Math.random() * 60,
      y: 40 + Math.random() * 60,
    })
    setNotes((prev) => [...prev, note])
  }, [pageId])

  const handlePositionChange = useCallback((id: number, newX: number, newY: number) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, x: newX, y: newY } : n)))
    updateNote(id, { x: newX, y: newY })
  }, [])

  const handleSizeChange = useCallback((id: number, width: number, height: number) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, width, height } : n)))
    updateNote(id, { width, height })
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

  if (loading) {
    return <p className="p-6 text-neutral-400">Loading notes…</p>
  }

  const expandedNote = notes.find((n) => n.id === expandedNoteId) ?? null

  return (
    <div className="relative h-full w-full">
      {notes.map((note) => (
        <NoteCard
          key={note.id}
          note={note}
          onPositionChange={handlePositionChange}
          onSizeChange={handleSizeChange}
          onContentChange={handleContentChange}
          onTitleChange={handleTitleChange}
          onAccentColorChange={handleAccentColorChange}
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
          onClose={() => setExpandedNoteId(null)}
        />
      )}

      <button
        type="button"
        onClick={handleAddNote}
        className="fixed bottom-6 right-6 flex h-12 w-12 items-center justify-center rounded-full bg-black text-white shadow-lg transition-transform hover:scale-105 dark:bg-white dark:text-black"
      >
        <PlusIcon className="h-5 w-5" />
      </button>
    </div>
  )
}
