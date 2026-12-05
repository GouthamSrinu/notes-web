import { useEffect, useState } from 'react'
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react'
import { motion, useDragControls, useMotionValue } from 'framer-motion'
import { EditorContent, useEditor } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import { PluginKey } from '@tiptap/pm/state'
import StarterKit from '@tiptap/starter-kit'
import TextAlign from '@tiptap/extension-text-align'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { TextStyle, FontSize } from '@tiptap/extension-text-style'
import { Markdown } from 'tiptap-markdown'
import type { Note } from '../api/client'
import { AiSelectionMenu } from './AiSelectionMenu'
import { PlusIcon } from './PlusIcon'
import { ExpandIcon } from './ExpandIcon'
import { CloseIcon } from './icons/CloseIcon'
import { ToolbarControls } from './ToolbarControls'
import { TagPills } from './TagPills'

// Defined once at module scope, not inline inside the component -- this is
// the actual fix for a real bug: `.configure(...)` returns a *new* extension
// instance every time it's called, and Tiptap's useEditor compares each
// extension in this array by reference to decide whether to reconfigure the
// editor. Building this array (with TextAlign.configure/TaskItem.configure
// inline) fresh on every render meant literally any re-render anywhere in
// the app -- even something as unrelated as the theme toggle -- caused
// every note's editor to be reconfigured, which rebuilds its internal
// ProseMirror view and was resetting the whole board's scroll position as
// a side effect. A module-level constant is the same array reference
// forever, so the comparison correctly sees "nothing changed."
const NOTE_EDITOR_EXTENSIONS = [
  StarterKit,
  Markdown,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  TaskList,
  // onReadOnlyChecked: TaskItem's own checkbox "change" listener reverts
  // the visual toggle whenever the editor isn't editable -- its built-in
  // safeguard against mutating a genuinely static/read-only render.
  // Returning true here tells it "leave the checkbox as-is" instead,
  // since our own handleContentClick (below) already applies the real
  // change via a direct transaction and persists it -- this only
  // suppresses the revert, it doesn't do the toggle itself.
  TaskItem.configure({ nested: true, onReadOnlyChecked: () => true }),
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

// Tiptap mounts the bubble menu inside the editor's own wrapper by default,
// which here sits inside the note's clipped, scrolling content area and the
// note's transformed (stacking-context) card -- so the bar got cut off and
// painted underneath neighbouring notes. Mounting it on <body> lets it float
// above the whole board. Module-level so the reference stays stable.
const appendBubbleMenuToBody = () => document.body
import { formatRelativeTime } from '../lib/formatRelativeTime'

interface NoteCardProps {
  note: Note
  onPositionChange: (id: number, x: number, y: number) => void
  onSizeChange: (id: number, width: number, height: number) => void
  // Fired on every pointermove during an active resize (not just on
  // release) so the board's container can grow to keep up -- otherwise
  // resizing the bottom-most note downward has nowhere to expand into.
  onSizePreview: (id: number, width: number, height: number) => void
  onContentChange: (id: number, content: string) => void
  onTitleChange: (id: number, title: string) => void
  onAccentColorChange: (id: number, accentColor: string) => void
  onAssignTag: (id: number, name: string) => Promise<void>
  onRemoveTag: (id: number, tagId: number) => Promise<void>
  onDelete: (id: number) => void
  onExpand: (id: number) => void
}

const MIN_WIDTH = 160
const MIN_HEIGHT = 120
const AUTO_SCROLL_EDGE = 56
const AUTO_SCROLL_SPEED = 14

// The pointer can't move past the browser window's own edge, so resizing
// the bottom/right-most note used to hard-cap right at the window boundary
// -- there was nowhere further down/right to drag into. Auto-scrolling the
// board's scrollable ancestor while the pointer is parked near its edge
// (same pattern as drag-and-drop file managers, Trello, etc.) gives it
// somewhere to grow into.
function findScrollableAncestor(el: HTMLElement | null): HTMLElement | null {
  let node = el?.parentElement ?? null
  while (node) {
    const overflowY = getComputedStyle(node).overflowY
    if (overflowY === 'auto' || overflowY === 'scroll') {
      return node
    }
    node = node.parentElement
  }
  return null
}

export function NoteCard({
  note,
  onPositionChange,
  onSizeChange,
  onSizePreview,
  onContentChange,
  onTitleChange,
  onAccentColorChange,
  onAssignTag,
  onRemoveTag,
  onDelete,
  onExpand,
}: NoteCardProps) {
  const x = useMotionValue(note.x)
  const y = useMotionValue(note.y)

  const dragControls = useDragControls()

  const [size, setSize] = useState({ width: note.width, height: note.height })
  const [title, setTitle] = useState(note.title)
  const [isEditing, setIsEditing] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [bubbleMenuKey] = useState(() => new PluginKey('noteBubbleMenu'))

  useEffect(() => {
    setTitle(note.title)
  }, [note.title])

  // A small, toolbar-less Tiptap instance -- this is what fixes the "raw
  // markdown syntax visible in the small card" problem: it renders the same
  // formatted HTML as the fullscreen editor (bold, headings, lists) instead
  // of a plain textarea showing "## **text**" literally. `editable` toggles
  // between view mode (rendered, read-only) and edit mode (entered with a
  // single click), driven by Tiptap's own editable flag.
  const editor = useEditor({
    extensions: NOTE_EDITOR_EXTENSIONS,
    content: note.content,
    editable: false,
    editorProps: NOTE_EDITOR_PROPS,
    onBlur: ({ editor: blurredEditor }) => {
      setIsEditing(false)
      blurredEditor.setEditable(false)
      onContentChange(note.id, blurredEditor.storage.markdown.getMarkdown())
    },
  })

  // Re-sync from the canonical prop whenever it changes for a reason other
  // than this card's own typing -- most notably, edits saved through the
  // fullscreen modal, which is a completely separate editor instance with
  // no knowledge of this one. Guarded on `!isEditing` since this card can
  // never be mid-edit at the same time the modal is open anyway (opening
  // the modal forces isEditing false here first), so this only ever fires
  // for genuinely external updates.
  useEffect(() => {
    if (!editor || isEditing) return
    const current = editor.storage.markdown.getMarkdown()
    if (current !== note.content) {
      editor.commands.setContent(note.content)
    }
  }, [editor, note.content, isEditing])

  // Once the bubble menu lives on <body> it no longer scrolls along with the
  // note, and Tiptap only re-positions it on *window* scroll -- but here the
  // board and each note scroll inside their own containers. Scroll events
  // don't bubble, yet a capture-phase listener on window still sees every
  // one of them, so any scroll re-positions the bar (at most once a frame).
  useEffect(() => {
    if (!editor || !isEditing) return
    let frame: number | null = null
    function handleScroll() {
      if (frame !== null) return
      frame = requestAnimationFrame(() => {
        frame = null
        if (!editor || editor.isDestroyed) return
        editor.view.dispatch(editor.state.tr.setMeta(bubbleMenuKey, 'updatePosition'))
      })
    }
    window.addEventListener('scroll', handleScroll, true)
    return () => {
      window.removeEventListener('scroll', handleScroll, true)
      if (frame !== null) cancelAnimationFrame(frame)
    }
  }, [editor, isEditing, bubbleMenuKey])

  // Checkboxes inside task lists should be checkable directly in view mode
  // -- without this, ticking one off would mean double-clicking into edit
  // mode first, just to check a box. Tiptap's own checkbox handler reverts
  // the toggle whenever `editable` is false (its built-in read-only
  // safeguard, meant for genuinely static renders), so we intercept clicks
  // that land on a checkbox specifically and apply the toggle ourselves via
  // a direct ProseMirror transaction. Dispatching a transaction isn't gated
  // by `editable` the way native typing/input is -- that flag only affects
  // the browser's own contentEditable input handling, not programmatic
  // dispatch -- so this works even while the rest of the note stays
  // read-only and draggable.
  function handleContentClick(event: ReactMouseEvent<HTMLDivElement>) {
    if (isEditing || !editor) return
    const target = event.target as HTMLElement
    if (target.tagName !== 'INPUT' || (target as HTMLInputElement).type !== 'checkbox') return

    const listItem = target.closest('li[data-checked]')
    if (!listItem) return

    // Resolve the DOM position back to a document position, then walk up
    // the resulting node's ancestor chain to find the enclosing taskItem --
    // posAtDOM can land anywhere inside that node's subtree depending on
    // exact boundary semantics, so we search rather than assume depth 0.
    const pos = editor.view.posAtDOM(listItem, 0)
    const resolved = editor.state.doc.resolve(pos)
    for (let depth = resolved.depth; depth >= 0; depth--) {
      const node = resolved.node(depth)
      if (node.type.name === 'taskItem') {
        const nodePos = resolved.before(depth)
        editor.view.dispatch(
          editor.state.tr.setNodeMarkup(nodePos, undefined, {
            ...node.attrs,
            checked: !node.attrs.checked,
          }),
        )
        onContentChange(note.id, editor.storage.markdown.getMarkdown())
        break
      }
    }
  }

  // Runs on mousedown rather than click: flipping the editor to editable
  // *before* the browser's default mousedown handling lets the browser itself
  // place the caret exactly where the user pressed (or start a drag-selection
  // from there), with no click-coordinate-to-document-position math of our own.
  function handleContentMouseDown(event: ReactMouseEvent<HTMLDivElement>) {
    if (isEditing || !editor) return
    // Task checkboxes toggle in place without entering edit mode -- see
    // handleContentClick below.
    if ((event.target as HTMLElement).tagName === 'INPUT') return
    setIsEditing(true)
    editor.setEditable(true)
    // Fallback for a press that didn't land on the editable text itself.
    // `scrollIntoView: false` avoids ProseMirror's scroll correction, which
    // would jump the board.
    requestAnimationFrame(() => {
      if (!editor.isFocused) editor.commands.focus('end', { scrollIntoView: false })
    })
  }

  function handleResizePointerDown(event: ReactPointerEvent<HTMLSpanElement>) {
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)

    const scrollContainer = findScrollableAncestor(event.currentTarget)

    const start = {
      width: size.width,
      height: size.height,
      pointerX: event.clientX,
      pointerY: event.clientY,
    }
    let latest = { width: start.width, height: start.height }
    let lastClientX = event.clientX
    let lastClientY = event.clientY
    // Extra distance "dragged" contributed by auto-scrolling rather than by
    // the pointer itself moving -- folded into the size calculation below so
    // parking at the edge keeps growing the note even once the pointer is
    // physically pinned against the window boundary.
    let autoScrollX = 0
    let autoScrollY = 0
    let rafId: number | null = null

    function applySize() {
      latest = {
        width: Math.max(MIN_WIDTH, start.width + (lastClientX - start.pointerX) + autoScrollX),
        height: Math.max(MIN_HEIGHT, start.height + (lastClientY - start.pointerY) + autoScrollY),
      }
      setSize(latest)
      onSizePreview(note.id, latest.width, latest.height)
    }

    function autoScrollTick() {
      if (scrollContainer) {
        const rect = scrollContainer.getBoundingClientRect()
        let scrolled = false

        // Only auto-scroll while actively dragging *toward* that edge (dy/dx
        // still positive relative to where the drag started) -- proximity
        // alone isn't enough, since a bottom-most note's handle can already
        // sit inside the edge zone at rest, and without this a shrink-drag
        // that starts there would have auto-scroll fighting it on every frame.
        if (lastClientY - start.pointerY >= 0 && rect.bottom - lastClientY < AUTO_SCROLL_EDGE) {
          const before = scrollContainer.scrollTop
          scrollContainer.scrollTop += AUTO_SCROLL_SPEED
          autoScrollY += scrollContainer.scrollTop - before
          scrolled = true
        }
        if (lastClientX - start.pointerX >= 0 && rect.right - lastClientX < AUTO_SCROLL_EDGE) {
          const before = scrollContainer.scrollLeft
          scrollContainer.scrollLeft += AUTO_SCROLL_SPEED
          autoScrollX += scrollContainer.scrollLeft - before
          scrolled = true
        }
        if (scrolled) applySize()
      }
      rafId = requestAnimationFrame(autoScrollTick)
    }
    rafId = requestAnimationFrame(autoScrollTick)

    function handleMove(moveEvent: PointerEvent) {
      lastClientX = moveEvent.clientX
      lastClientY = moveEvent.clientY
      applySize()
    }

    function handleUp() {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      if (rafId !== null) cancelAnimationFrame(rafId)
      onSizeChange(note.id, latest.width, latest.height)
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
  }

  const cornerClass =
    'pointer-events-none absolute h-4 w-4 select-none text-neutral-300 transition-transform duration-300 group-hover:rotate-180 dark:text-neutral-600'

  return (
    <motion.div
      drag
      dragListener={false}
      dragControls={dragControls}
      dragMomentum={false}
      style={{ x, y, width: size.width, height: size.height, position: 'absolute' }}
      // Lifts the note while it's being carried. Shadow and stacking go
      // through a class rather than whileDrag: Framer leaves whatever it
      // animates behind as an inline style, which would permanently override
      // the hover:shadow-md class once the drag ended.
      whileDrag={{ scale: 1.02 }}
      onDragStart={() => setIsDragging(true)}
      onDragEnd={() => {
        setIsDragging(false)
        onPositionChange(note.id, x.get(), y.get())
      }}
      className={`group flex flex-col bg-neutral-100 transition-shadow duration-200 dark:bg-neutral-900/90 ${
        isDragging ? 'z-20 shadow-xl' : 'shadow-sm hover:shadow-md'
      }`}
    >
      {/* Drag handle: the only place a note can be picked up from, so the
          content area is free to enter edit mode on a single click. The
          whole strip is the hit target; the visible pill grows in from the
          center and its dots drop in one after another on hover. */}
      <div
        onPointerDown={(event) => dragControls.start(event)}
        className="flex h-5 shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
      >
        <span
          className={`flex items-center gap-1 rounded-full px-2 py-1 transition duration-500 ease-out ${
            isDragging
              ? 'scale-x-100 bg-neutral-300 opacity-100 dark:bg-neutral-700'
              : 'scale-x-50 bg-neutral-200 opacity-0 group-hover:scale-x-100 group-hover:opacity-100 dark:bg-neutral-800'
          }`}
        >
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              style={{ transitionDelay: `${dot * 120}ms` }}
              className={`h-1 w-1 rounded-full bg-neutral-500 transition duration-500 ease-out dark:bg-neutral-400 ${
                isDragging ? 'translate-y-0 opacity-100' : '-translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100'
              }`}
            />
          ))}
        </span>
      </div>

      {/* Title bar: accent color swatch (doubles as a color picker) + title
          text, kept as its own always-editable input. */}
      <div className="flex items-center gap-2 px-3">
        <input
          type="color"
          value={note.accent_color}
          onChange={(event) => onAccentColorChange(note.id, event.target.value)}
          title="Accent color"
          className="h-3 w-4 shrink-0 cursor-pointer appearance-none rounded-sm border-none bg-transparent p-0"
          style={{ backgroundColor: note.accent_color }}
        />
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={() => onTitleChange(note.id, title)}
          placeholder="Untitled"
          className="w-full truncate bg-transparent text-[21px] font-medium text-neutral-800 outline-none placeholder:text-neutral-300 dark:text-neutral-100 dark:placeholder:text-neutral-600"
        />
      </div>

      <div className="px-3 pb-1">
        <TagPills
          tags={note.tags}
          onAssign={(name) => onAssignTag(note.id, name)}
          onRemove={(tagId) => onRemoveTag(note.id, tagId)}
          size="sm"
        />
      </div>

      {/* overflow-x-hidden lives on this inner wrapper, not the outer card --
          the corner icons below are deliberately positioned just outside
          the card's own edges, and clipping at the card level would cut
          them off too. overflow-y is *scrollable* rather than clipped: lets
          a note longer than its box be read in place, without needing to
          resize or expand it first. min-h-full (not h-full) on the editor
          itself is what makes that possible -- h-full would cap the editor
          at exactly the box's height, so it could never actually grow
          taller and trigger a scrollbar in the first place. */}
      <div
        onMouseDown={handleContentMouseDown}
        onClick={handleContentClick}
        className="hover-scrollbar min-h-0 flex-1 cursor-text overflow-x-hidden overflow-y-auto text-sm text-neutral-800 dark:text-neutral-100"
      >
        <EditorContent editor={editor} className="min-h-full [&_.note-editor-content]:min-h-full [&_.note-editor-content]:p-3 [&_.note-editor-content]:pt-1" />

        {/* Only mounted while actively editing -- BubbleMenu shows itself
            automatically whenever there's a non-empty text selection and
            hides itself the instant the selection is cleared, so there's
            no manual show/hide logic needed here at all. */}
        {isEditing && editor && (
          // Text styles are set here explicitly: on <body> the bar no longer
          // inherits the note's text colour, so dark mode would turn it black.
          <BubbleMenu
            editor={editor}
            pluginKey={bubbleMenuKey}
            appendTo={appendBubbleMenuToBody}
            className="z-[60] flex flex-col rounded-md border border-neutral-200 bg-white text-sm text-neutral-800 shadow-lg dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
          >
            {/* AI actions get their own row above formatting, not a single
                icon squeezed into the same row -- keeps room to add more AI
                actions later without crowding ToolbarControls. */}
            <div className="flex items-center gap-1 border-b border-neutral-200 p-1 dark:border-neutral-700">
              <AiSelectionMenu editor={editor} noteId={note.id} onContentChange={onContentChange} />
            </div>
            <div className="flex items-center p-1">
              <ToolbarControls editor={editor} />
            </div>
          </BubbleMenu>
        )}
      </div>

      {/* Last-updated timestamp: only visible on hover, small and grey so it
          doesn't compete for attention with the actual content. */}
      {note.updated_at && (
        <span className="pointer-events-none absolute bottom-1 left-2 text-[10px] text-neutral-300 opacity-0 transition-opacity group-hover:opacity-100 dark:text-neutral-600">
          {formatRelativeTime(note.updated_at)}
        </span>
      )}

      {/* Corners stand in for a border -- three are purely decorative, the
          bottom-right one doubles as the resize handle. All four rotate
          180 degrees on hover (and unwind back on hover-out) via the
          group-hover:rotate-180 class above. */}
      <PlusIcon className={`${cornerClass} -top-2 -left-2`} />
      <PlusIcon className={`${cornerClass} -top-2 -right-2`} />
      <PlusIcon className={`${cornerClass} -bottom-2 -left-2`} />
      <span
        onPointerDown={handleResizePointerDown}
        className="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize select-none text-neutral-300 dark:text-neutral-600"
      >
        <PlusIcon className="h-4 w-4 transition-transform duration-300 group-hover:rotate-180" />
      </span>

      {/* The only way to open the fullscreen view. preventDefault on
          pointerdown keeps editor focus, so onBlur doesn't race this. */}
      <button
        type="button"
        title="Open"
        onPointerDown={(event) => {
          event.stopPropagation()
          event.preventDefault()
        }}
        onClick={() => {
          if (editor && isEditing) {
            onContentChange(note.id, editor.storage.markdown.getMarkdown())
            editor.setEditable(false)
          }
          setIsEditing(false)
          onExpand(note.id)
        }}
        className={`absolute top-1 right-6 text-neutral-400 transition-opacity hover:text-neutral-900 dark:hover:text-neutral-100 ${
          isEditing ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        }`}
      >
        <ExpandIcon className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => onDelete(note.id)}
        className="absolute top-1 right-1 text-neutral-400 opacity-0 transition-opacity hover:text-red-400 group-hover:opacity-100"
      >
        <CloseIcon className="h-4 w-4" />
      </button>
    </motion.div>
  )
}
