import { useLayoutEffect, useRef, useState } from 'react'
import type { Editor } from '@tiptap/react'
import { refactorText } from '../api/client'
import { Spinner } from './Spinner'
import { Sparkles } from 'lucide-react'

interface AiSelectionMenuProps {
  editor: Editor
  noteId: number
  onContentChange: (id: number, content: string) => void
}

const POPOVER_WIDTH = 288 // matches the w-72 class below
const EDGE_MARGIN = 8

// Lives inside the same BubbleMenu as ToolbarControls -- appears only while
// text is selected, same as every other button there.
export function AiSelectionMenu({ editor, noteId, onContentChange }: AiSelectionMenuProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [suggestion, setSuggestion] = useState<string | null>(null)
  const [range, setRange] = useState<{ from: number; to: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const triggerRef = useRef<HTMLDivElement>(null)
  const [popoverShift, setPopoverShift] = useState(0)

  // The trigger follows wherever the user selected text, so it can sit
  // anywhere horizontally -- a fixed right-0 anchor runs the popover off
  // the left edge of the screen when the trigger is near it (and would run
  // off the right edge if anchored left-0 instead). Computed from the
  // trigger's own rect rather than the popover's, so there's no stale
  // measurement from a previous shift to worry about.
  useLayoutEffect(() => {
    if (suggestion === null && !error) return
    if (!triggerRef.current) return

    const triggerRect = triggerRef.current.getBoundingClientRect()
    const naturalLeft = triggerRect.right - POPOVER_WIDTH
    const clampedLeft = Math.min(
      Math.max(naturalLeft, EDGE_MARGIN),
      window.innerWidth - POPOVER_WIDTH - EDGE_MARGIN,
    )
    setPopoverShift(clampedLeft - naturalLeft)
  }, [suggestion, error])

  // mousedown + preventDefault, not onClick -- same reason ToolbarControls'
  // preserveSelection exists: a plain click collapses the text selection
  // before the handler runs, and the selection is exactly what this needs.
  async function handleRefactor(event: React.MouseEvent) {
    event.preventDefault()
    const { from, to } = editor.state.selection
    const selectedText = editor.state.doc.textBetween(from, to, ' ')
    if (!selectedText.trim()) return

    setRange({ from, to })
    setError(null)
    setIsLoading(true)
    try {
      const result = await refactorText(selectedText)
      setSuggestion(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setIsLoading(false)
    }
  }

  function handleAccept() {
    if (!range || suggestion === null) return

    // isActive(mark), with an active selection, is true only when the mark
    // applies across the *entire* selection -- exactly "the whole line has
    // this formatting" rather than "some word in the middle does". That's
    // deliberately what gets reapplied to the replacement text; formatting
    // on only part of the original selection is not preserved.
    const marksToPreserve = (['bold', 'italic', 'strike'] as const).filter((mark) => editor.isActive(mark))
    const fontSize = editor.getAttributes('textStyle').fontSize as string | undefined

    const insertEnd = range.from + suggestion.length
    const chain = editor.chain().focus().deleteRange(range).insertContentAt(range.from, suggestion)
    chain.setTextSelection({ from: range.from, to: insertEnd })
    marksToPreserve.forEach((mark) => chain.setMark(mark))
    if (fontSize) {
      chain.setMark('textStyle', { fontSize })
    }
    chain.run()

    // Programmatic edit, not typing -- onBlur won't fire for this, so the
    // save has to be triggered directly (same pattern as the task-checkbox
    // toggle handler above).
    onContentChange(noteId, editor.storage.markdown.getMarkdown())
    setSuggestion(null)
    setRange(null)
  }

  function handleReject() {
    setSuggestion(null)
    setRange(null)
    setError(null)
  }

  return (
    <div ref={triggerRef} className="relative">
      <button
        type="button"
        onMouseDown={handleRefactor}
        disabled={isLoading}
        title="Refactor with AI"
        className="flex items-center gap-1.5 rounded px-2 py-1 text-sm text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-50 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
      >
        {isLoading ? <Spinner className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
        <span>Refactor</span>
      </button>

      {(suggestion !== null || error) && (
        <div
          className="absolute right-0 top-full z-20 mt-2 w-72 rounded-md border border-neutral-200 bg-white p-3 text-sm shadow-lg dark:border-neutral-800 dark:bg-neutral-900"
          style={{ transform: `translateX(${popoverShift}px)` }}
        >
          {error ? (
            <p className="text-red-500">{error}</p>
          ) : (
            <>
              <p className="mb-2 whitespace-pre-wrap text-neutral-800 dark:text-neutral-100">{suggestion}</p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onMouseDown={(event) => {
                    event.preventDefault()
                    handleReject()
                  }}
                  className="rounded px-2 py-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onMouseDown={(event) => {
                    event.preventDefault()
                    handleAccept()
                  }}
                  className="rounded bg-black px-2 py-1 text-white hover:opacity-90 dark:bg-white dark:text-black"
                >
                  Accept
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
