import { useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TextAlign from '@tiptap/extension-text-align'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { TextStyle, FontSize } from '@tiptap/extension-text-style'
import { Markdown } from 'tiptap-markdown'
import type { Note } from '../api/client'
import { ToolbarControls } from './ToolbarControls'

interface NoteFullscreenModalProps {
  note: Note
  onClose: () => void
  onContentChange: (id: number, content: string) => void
  onTitleChange: (id: number, title: string) => void
  onAccentColorChange: (id: number, accentColor: string) => void
}

const AUTOSAVE_DELAY_MS = 600

export function NoteFullscreenModal({
  note,
  onClose,
  onContentChange,
  onTitleChange,
  onAccentColorChange,
}: NoteFullscreenModalProps) {
  const [title, setTitle] = useState(note.title)
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Tiptap owns the document's live state internally -- we don't mirror
  // the editor's content into React state the way we did with the plain
  // textarea before. `content: note.content` sets the *initial* document
  // once; the tiptap-markdown extension is what lets us hand it a plain
  // markdown string here and read one back out in onUpdate, rather than
  // dealing with Tiptap's native JSON document format directly. That keeps
  // our actual storage format (markdown text, in the same `content` column
  // as before) unchanged -- still portable to whatever renders it on
  // Android/iOS later, not locked to this one editor's internal shape.
  const editor = useEditor({
    extensions: [
      StarterKit,
      Markdown,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TaskList,
      TaskItem.configure({ nested: true }),
      TextStyle,
      FontSize,
    ],
    content: note.content,
    autofocus: 'end',
    editorProps: {
      attributes: {
        class: 'note-editor-content',
      },
    },
    onUpdate: ({ editor }) => {
      const markdown = editor.storage.markdown.getMarkdown() as string
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
      // Save 600ms after the user stops typing -- same debounce approach as
      // the plain-textarea version had, just now reading Tiptap's markdown
      // serialization instead of a textarea's raw value.
      saveTimeoutRef.current = setTimeout(() => {
        onContentChange(note.id, markdown)
      }, AUTOSAVE_DELAY_MS)
    },
  })

  function handleClose() {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
    if (editor) {
      onContentChange(note.id, editor.storage.markdown.getMarkdown() as string)
    }
    onTitleChange(note.id, title)
    onClose()
  }

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-black">
      <div className="flex items-center justify-end px-4 py-2">
        <button
          type="button"
          onClick={handleClose}
          className="shrink-0 text-sm text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
        >
          Close
        </button>
      </div>

      <div className="border-b border-neutral-100 px-4 py-1.5 dark:border-neutral-800">
        <ToolbarControls editor={editor} />
      </div>

      {/* Title lives at the top of the document body itself now, not in a
          separate header field -- same idea as Notion/Google Docs: the
          title is just the first, biggest line of the document. */}
      <div className="flex-1 overflow-y-auto p-8">
        <div className="mb-4 flex items-center gap-3">
          <input
            type="color"
            value={note.accent_color}
            onChange={(event) => onAccentColorChange(note.id, event.target.value)}
            title="Accent color"
            className="h-5 w-6 shrink-0 cursor-pointer appearance-none rounded-sm border-none bg-transparent p-0"
            style={{ backgroundColor: note.accent_color }}
          />
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={() => onTitleChange(note.id, title)}
            placeholder="Untitled"
            className="w-full bg-transparent text-3xl font-bold text-neutral-800 outline-none placeholder:text-neutral-300 dark:text-neutral-100 dark:placeholder:text-neutral-600"
          />
        </div>
        <EditorContent editor={editor} className="text-base text-neutral-800 dark:text-neutral-100" />
      </div>
    </div>
  )
}
