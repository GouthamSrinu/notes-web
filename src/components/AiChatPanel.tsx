import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
}

interface AiChatPanelProps {
  messages: ChatMessage[]
  onSendMessage: (text: string) => void
  headerActions?: ReactNode
  className?: string
}

// Shared by the compact FAB popover and the expanded split-view panel --
// both need the identical message list + input, just at different sizes.
export function AiChatPanel({ messages, onSendMessage, headerActions, className }: AiChatPanelProps) {
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [messages])

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = input.trim()
    if (!trimmed) return
    onSendMessage(trimmed)
    setInput('')
  }

  return (
    <div className={`flex flex-col bg-white text-neutral-900 dark:bg-black dark:text-neutral-100 ${className ?? ''}`}>
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-neutral-100 px-3 py-2 dark:border-neutral-800">
        <span className="text-sm font-medium">Ask AI</span>
        <div className="flex items-center gap-1">{headerActions}</div>
      </div>

      <div ref={scrollRef} className="thin-scrollbar flex-1 overflow-y-auto px-3 py-3">
        {messages.length === 0 ? (
          <p className="text-sm text-neutral-400">Ask anything about your notes.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                  message.role === 'user'
                    ? 'self-end bg-black text-white dark:bg-white dark:text-black'
                    : 'self-start bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100'
                }`}
              >
                {message.content}
              </div>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex shrink-0 gap-2 border-t border-neutral-100 p-2 dark:border-neutral-800"
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask something..."
          className="min-w-0 flex-1 rounded-md border border-neutral-200 bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-neutral-400 focus:border-neutral-400 dark:border-neutral-700 dark:focus:border-neutral-500"
        />
        <button
          type="submit"
          className="shrink-0 rounded-md bg-black px-3 py-1.5 text-sm text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-black"
        >
          Send
        </button>
      </form>
    </div>
  )
}
