import { useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import StarterKit from '@tiptap/starter-kit'
import TextAlign from '@tiptap/extension-text-align'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { TextStyle, FontSize } from '@tiptap/extension-text-style'
import { Markdown } from 'tiptap-markdown'
import type { Note } from '../api/client'
import { AiSelectionMenu } from './AiSelectionMenu'
import { ToolbarControls } from './ToolbarControls'
import { TagPills } from './TagPills'

// Module-level, not inline in the component -- see the identical constant
// in NoteCard.tsx for why: `.configure(...)` returns a new extension
// instance every call, and building this array fresh on every render was
// causing Tiptap's useEditor to reconfigure the editor (rebuilding its
// ProseMirror view) on literally every re-render anywhere in the app,
// which was resetting the board's scroll position as a side effect.
const NOTE_EDITOR_EXTENSIONS = [
  StarterKit,
  Markdown,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  TaskList,
  TaskItem.configure({ nested: true }),
  TextStyle,
  FontSize,
]

// Same reasoning as NOTE_EDITOR_EXTENSIONS above: useEditor's compareOptions
// does a strict `!==` reference check on every option key that isn't
// "extensions" or a callback -- including editorProps. A fresh object literal
// here every render was independently triggering the same setOptions()
// reconfiguration (and its scroll-resetting side effect), even after the
// extensions array itself was made stable.
const NOTE_EDITOR_PROPS = {
  attributes: {
    class: 'note-editor-content',
  },
}

interface NoteFullscreenModalProps {
  note: Note
  onClose: () => void
  onContentChange: (id: number, content: string) => void
  onTitleChange: (id: number, title: string) => void
  onAccentColorChange: (id: number, accentColor: string) => void
  onAssignTag: (id: number, name: string) => Promise<void>
  onRemoveTag: (id: number, tagId: number) => Promise<void>
}

const AUTOSAVE_DELAY_MS = 600

export function NoteFullscreenModal({
  note,
  onClose,
  onContentChange,
  onTitleChange,
  onAccentColorChange,
  onAssignTag,
  onRemoveTag,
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
    extensions: NOTE_EDITOR_EXTENSIONS,
    content: note.content,
    editorProps: NOTE_EDITOR_PROPS,
    // Not using the `autofocus` option here -- Tiptap's own internal
    // handling of it calls `commands.focus()` with no options, which
    // defaults to `scrollIntoView: true` and resets the board's scroll
    // position (see the same fix in NoteCard/ToolbarControls). Focusing
    // manually in onCreate lets us pass `scrollIntoView: false` ourselves.
    onCreate: ({ editor }) => {
      editor.commands.focus('end', { scrollIntoView: false })
    },
    onUpdate: ({ editor }) => {
      const markdown = editor.storage.markdown.getMarkdown()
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
      onContentChange(note.id, editor.storage.markdown.getMarkdown())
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
      <div className="flex items-center justify-between gap-2 border-b border-neutral-100 px-2 py-1.5 sm:px-4 dark:border-neutral-800">
        <ToolbarControls editor={editor} />
        <button
          type="button"
          onClick={handleClose}
          className="shrink-0 text-sm text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
        >
          Close
        </button>
      </div>

      {/* Title lives at the top of the document body itself now, not in a
          separate header field -- same idea as Notion/Google Docs: the
          title is just the first, biggest line of the document. */}
      <div className="thin-scrollbar flex-1 overflow-y-auto p-4 sm:p-8">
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
            className="w-full min-w-0 bg-transparent text-2xl font-bold text-neutral-800 outline-none placeholder:text-neutral-300 sm:text-3xl dark:text-neutral-100 dark:placeholder:text-neutral-600"
          />
        </div>
        <div className="mb-4">
          <TagPills
            tags={note.tags}
            onAssign={(name) => onAssignTag(note.id, name)}
            onRemove={(tagId) => onRemoveTag(note.id, tagId)}
            size="md"
          />
        </div>
        <EditorContent editor={editor} className="text-base text-neutral-800 dark:text-neutral-100" />

        {/* Same selection-triggered AI action as NoteCard's bubble menu --
            the persistent toolbar above stays as-is, this only adds AI. */}
        {editor && (
          <BubbleMenu
            editor={editor}
            className="flex items-center gap-1 rounded-md border border-neutral-200 bg-white p-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-900"
          >
            <AiSelectionMenu editor={editor} noteId={note.id} onContentChange={onContentChange} />
          </BubbleMenu>
        )}
      </div>
    </div>
  )
}
