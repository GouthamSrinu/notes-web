import { useState } from 'react'
import type { PanInfo } from 'framer-motion'
import { animate, motion, useMotionValue } from 'framer-motion'
import { AiChatHistoryDropdown } from './AiChatHistoryDropdown'
import { AiChatPanel } from './AiChatPanel'
import type { ChatMessage } from './AiChatPanel'
import { ExpandIcon } from './ExpandIcon'
import { ChatIcon } from './icons/ChatIcon'
import { CloseIcon } from './icons/CloseIcon'

type Corner = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right'

const CORNER_STORAGE_KEY = 'notes_app_chat_fab_corner'

// Bottom-left/top corners just need clearance from the screen edge. Top
// corners also need to clear the app header (~48px tall), and bottom-right
// needs to clear the always-present "add note" FAB (Board.tsx, also docked
// bottom-6 right-6) -- without that, this FAB docks at the exact same
// coordinates and fully covers it. z-index alone only decides who wins a
// click, not whether they visually overlap.
const SIDE_MARGIN = 24
const TOP_MARGIN = 64
const BOTTOM_RIGHT_MARGIN = 96
const FAB_SIZE = 48

const CORNER_POSITION_CLASSES: Record<Corner, string> = {
  'bottom-left': 'bottom-6 left-6',
  'bottom-right': 'bottom-24 right-6',
  'top-left': 'top-16 left-6',
  'top-right': 'top-16 right-6',
}

const CORNER_MARGINS: Record<Corner, { x: number; y: number }> = {
  'bottom-left': { x: SIDE_MARGIN, y: SIDE_MARGIN },
  'bottom-right': { x: SIDE_MARGIN, y: BOTTOM_RIGHT_MARGIN },
  'top-left': { x: SIDE_MARGIN, y: TOP_MARGIN },
  'top-right': { x: SIDE_MARGIN, y: TOP_MARGIN },
}

// Mirrors CORNER_POSITION_CLASSES as pixel coordinates, used only to correct
// for the anchor jumping when the docked corner changes (see handleDragEnd).
function getCornerAnchor(corner: Corner) {
  const margin = CORNER_MARGINS[corner]
  return {
    x: corner.endsWith('left') ? margin.x : window.innerWidth - FAB_SIZE - margin.x,
    y: corner.startsWith('top') ? margin.y : window.innerHeight - FAB_SIZE - margin.y,
  }
}

// The popover always opens toward the center of the screen from whichever
// corner the FAB is currently docked in, so it never renders off-screen.
const POPOVER_POSITION_CLASSES: Record<Corner, string> = {
  'bottom-left': 'bottom-full left-0 mb-3',
  'bottom-right': 'bottom-full right-0 mb-3',
  'top-left': 'top-full left-0 mt-3',
  'top-right': 'top-full right-0 mt-3',
}

function loadStoredCorner(): Corner {
  const stored = localStorage.getItem(CORNER_STORAGE_KEY)
  if (stored === 'bottom-left' || stored === 'bottom-right' || stored === 'top-left' || stored === 'top-right') {
    return stored
  }
  // Defaults to the opposite side from the existing "add note" FAB
  // (Board.tsx, bottom-right) so the two don't overlap out of the box.
  return 'bottom-left'
}

interface AiChatFabProps {
  messages: ChatMessage[]
  onSendMessage: (text: string) => void
  onExpand: () => void
}

export function AiChatFab({ messages, onSendMessage, onExpand }: AiChatFabProps) {
  const [corner, setCorner] = useState<Corner>(loadStoredCorner)
  const [isOpen, setIsOpen] = useState(false)
  const x = useMotionValue(0)
  const y = useMotionValue(0)

  function handleDragEnd(_event: unknown, info: PanInfo) {
    const vertical = info.point.y < window.innerHeight / 2 ? 'top' : 'bottom'
    const horizontal = info.point.x < window.innerWidth / 2 ? 'left' : 'right'
    const nextCorner = `${vertical}-${horizontal}` as Corner

    if (nextCorner !== corner) {
      // The corner's fixed CSS classes swap to a different anchor point the
      // instant `corner` state updates below. x/y are an offset from that
      // anchor, so springing the *old* offset straight to 0 against the
      // *new* anchor would jump the button to the wrong spot before the
      // animation even starts. Re-basing the offset for the anchor's own
      // jump keeps the button exactly where it was dropped, so the spring
      // glides from there instead of teleporting first.
      const oldAnchor = getCornerAnchor(corner)
      const newAnchor = getCornerAnchor(nextCorner)
      x.set(x.get() + oldAnchor.x - newAnchor.x)
      y.set(y.get() + oldAnchor.y - newAnchor.y)
    }

    setCorner(nextCorner)
    localStorage.setItem(CORNER_STORAGE_KEY, nextCorner)
    animate(x, 0, { type: 'spring', stiffness: 500, damping: 30 })
    animate(y, 0, { type: 'spring', stiffness: 500, damping: 30 })
  }

  return (
    <div className={`fixed z-40 ${CORNER_POSITION_CLASSES[corner]}`}>
      <div className="relative">
        {isOpen && (
          <div
            className={`absolute w-80 overflow-hidden rounded-lg border border-neutral-200 shadow-xl dark:border-neutral-800 ${POPOVER_POSITION_CLASSES[corner]}`}
          >
            <AiChatPanel
              messages={messages}
              onSendMessage={onSendMessage}
              className="h-96"
              headerActions={
                <>
                  <AiChatHistoryDropdown />
                  <button
                    type="button"
                    onClick={onExpand}
                    title="Expand"
                    className="rounded p-1 text-neutral-400 transition-colors hover:text-neutral-900 dark:hover:text-neutral-100"
                  >
                    <ExpandIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    title="Close"
                    className="rounded p-1 text-neutral-400 transition-colors hover:text-neutral-900 dark:hover:text-neutral-100"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                </>
              }
            />
          </div>
        )}

        <motion.button
          type="button"
          drag
          dragMomentum={false}
          onDragEnd={handleDragEnd}
          onTap={() => setIsOpen((open) => !open)}
          style={{ x, y }}
          title="Ask AI"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-black text-white shadow-lg transition-transform hover:scale-105 dark:bg-white dark:text-black"
        >
          <ChatIcon className="h-5 w-5" />
        </motion.button>
      </div>
    </div>
  )
}
