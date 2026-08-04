import type { Editor } from '@tiptap/react'
import { useEditorState } from '@tiptap/react'
import { AlignCenterIcon, AlignJustifyIcon, AlignLeftIcon, AlignRightIcon } from './icons/AlignmentIcons'
import { ChecklistIcon } from './icons/ChecklistIcon'
import { ToolbarDropdown } from './ToolbarDropdown'

interface ToolbarControlsProps {
  editor: Editor | null
}

const TEXT_SIZE_OPTIONS = [
  { value: 'p', label: 'Normal' },
  { value: 'h1', label: 'Heading 1' },
  { value: 'h2', label: 'Heading 2' },
  { value: 'h3', label: 'Heading 3' },
]

const FONT_SIZE_OPTIONS = [
  { value: 'default', label: 'Size' },
  { value: '12px', label: 'Small' },
  { value: '20px', label: 'Large' },
  { value: '28px', label: 'Huge' },
]

// Shared between the fullscreen modal's persistent toolbar and the small
// card's selection-triggered bubble menu -- same buttons, same commands,
// just mounted inside two different wrapper components.
export function ToolbarControls({ editor }: ToolbarControlsProps) {
  // `editor` is a stable object reference -- it's a mutable class instance,
  // not immutable React state, so React has no reason to re-render this
  // component just because the user moved the cursor or changed the
  // selection inside it. Without this hook, editor.isActive(...) calls
  // below would only ever reflect whatever was true the last time this
  // component happened to re-render for some unrelated reason -- which is
  // exactly what looked like "random" active buttons. useEditorState
  // subscribes specifically to editor transactions and re-renders this
  // component every time, so the selector below always reflects the *live*
  // cursor/selection state.
  const toolbarState = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor) return null
      return {
        textSize: editor.isActive('heading', { level: 1 })
          ? 'h1'
          : editor.isActive('heading', { level: 2 })
            ? 'h2'
            : editor.isActive('heading', { level: 3 })
              ? 'h3'
              : 'p',
        fontSize: (editor.getAttributes('textStyle').fontSize as string | undefined) ?? 'default',
        isBold: editor.isActive('bold'),
        isItalic: editor.isActive('italic'),
        isStrike: editor.isActive('strike'),
        alignLeft: editor.isActive({ textAlign: 'left' }),
        alignCenter: editor.isActive({ textAlign: 'center' }),
        alignRight: editor.isActive({ textAlign: 'right' }),
        alignJustify: editor.isActive({ textAlign: 'justify' }),
        isBulletList: editor.isActive('bulletList'),
        isOrderedList: editor.isActive('orderedList'),
        isTaskList: editor.isActive('taskList'),
        isBlockquote: editor.isActive('blockquote'),
      }
    },
  })

  if (!editor || !toolbarState) return null

  const buttonClass = (active: boolean) =>
    `rounded px-2 py-1 text-sm transition-colors ${
      active
        ? 'bg-neutral-900 text-white dark:bg-white dark:text-black'
        : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
    }`

  const iconButtonClass = (active: boolean) =>
    `flex items-center justify-center rounded p-1 transition-colors ${
      active
        ? 'bg-neutral-900 text-white dark:bg-white dark:text-black'
        : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
    }`

  // Clicking a plain <button> shifts focus/selection *before* the click
  // handler runs, which would collapse whatever text the user just
  // selected -- exactly the selection our commands need to act on.
  // preventDefault() on mousedown stops that, so the selection survives
  // long enough for e.g. toggleBold() to actually apply to it.
  const preserveSelection = (event: React.MouseEvent) => event.preventDefault()

  // Every `.focus(...)` below passes `{ scrollIntoView: false }` -- the
  // default (true) triggers ProseMirror's own scroll-correction logic,
  // which resets the whole board's scroll position back to the top instead
  // of correctly finding this note (notes are positioned via CSS
  // `transform`, not `top`/`left`, for Framer Motion's drag to work, and
  // that seems to confuse the calculation).

  function handleTextSizeChange(value: string) {
    if (value === 'p') {
      editor!.chain().focus(undefined, { scrollIntoView: false }).setParagraph().run()
      return
    }
    const level = Number(value.replace('h', '')) as 1 | 2 | 3
    editor!.chain().focus(undefined, { scrollIntoView: false }).toggleHeading({ level }).run()
  }

  function handleFontSizeChange(value: string) {
    if (value === 'default') {
      editor!.chain().focus(undefined, { scrollIntoView: false }).unsetFontSize().run()
      return
    }
    editor!.chain().focus(undefined, { scrollIntoView: false }).setFontSize(value).run()
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      <ToolbarDropdown value={toolbarState.textSize} options={TEXT_SIZE_OPTIONS} onChange={handleTextSizeChange} />
      <ToolbarDropdown value={toolbarState.fontSize} options={FONT_SIZE_OPTIONS} onChange={handleFontSizeChange} />

      <span className="mx-1 h-4 w-px bg-neutral-200 dark:bg-neutral-700" />

      <button type="button" onMouseDown={preserveSelection} onClick={() => editor.chain().focus(undefined, { scrollIntoView: false }).toggleBold().run()} className={buttonClass(toolbarState.isBold)}>
        <span className="font-bold">B</span>
      </button>
      <button type="button" onMouseDown={preserveSelection} onClick={() => editor.chain().focus(undefined, { scrollIntoView: false }).toggleItalic().run()} className={buttonClass(toolbarState.isItalic)}>
        <span className="italic">I</span>
      </button>
      <button type="button" onMouseDown={preserveSelection} onClick={() => editor.chain().focus(undefined, { scrollIntoView: false }).toggleStrike().run()} className={buttonClass(toolbarState.isStrike)}>
        <span className="line-through">S</span>
      </button>

      <span className="mx-1 h-4 w-px bg-neutral-200 dark:bg-neutral-700" />

      <button type="button" onMouseDown={preserveSelection} onClick={() => editor.chain().focus(undefined, { scrollIntoView: false }).setTextAlign('left').run()} className={iconButtonClass(toolbarState.alignLeft)}>
        <AlignLeftIcon className="h-4 w-4" />
      </button>
      <button type="button" onMouseDown={preserveSelection} onClick={() => editor.chain().focus(undefined, { scrollIntoView: false }).setTextAlign('center').run()} className={iconButtonClass(toolbarState.alignCenter)}>
        <AlignCenterIcon className="h-4 w-4" />
      </button>
      <button type="button" onMouseDown={preserveSelection} onClick={() => editor.chain().focus(undefined, { scrollIntoView: false }).setTextAlign('right').run()} className={iconButtonClass(toolbarState.alignRight)}>
        <AlignRightIcon className="h-4 w-4" />
      </button>
      <button type="button" onMouseDown={preserveSelection} onClick={() => editor.chain().focus(undefined, { scrollIntoView: false }).setTextAlign('justify').run()} className={iconButtonClass(toolbarState.alignJustify)}>
        <AlignJustifyIcon className="h-4 w-4" />
      </button>

      <span className="mx-1 h-4 w-px bg-neutral-200 dark:bg-neutral-700" />

      <button type="button" onMouseDown={preserveSelection} onClick={() => editor.chain().focus(undefined, { scrollIntoView: false }).toggleBulletList().run()} className={buttonClass(toolbarState.isBulletList)}>
        •
      </button>
      <button type="button" onMouseDown={preserveSelection} onClick={() => editor.chain().focus(undefined, { scrollIntoView: false }).toggleOrderedList().run()} className={buttonClass(toolbarState.isOrderedList)}>
        1.
      </button>
      <button type="button" onMouseDown={preserveSelection} onClick={() => editor.chain().focus(undefined, { scrollIntoView: false }).toggleTaskList().run()} className={iconButtonClass(toolbarState.isTaskList)}>
        <ChecklistIcon className="h-4 w-4" />
      </button>

      <span className="mx-1 h-4 w-px bg-neutral-200 dark:bg-neutral-700" />

      <button type="button" onMouseDown={preserveSelection} onClick={() => editor.chain().focus(undefined, { scrollIntoView: false }).toggleBlockquote().run()} className={buttonClass(toolbarState.isBlockquote)}>
        "
      </button>
    </div>
  )
}
