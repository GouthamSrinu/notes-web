import { useEffect, useRef, useState } from 'react'
import type { Page, User } from '../api/client'
import { createPage, listPages } from '../api/client'
import { Board } from '../components/Board'
import { useTheme } from '../theme/ThemeContext'

interface BoardPageProps {
  user: User
  onLogout: () => void
}

export function BoardPage({ user, onLogout }: BoardPageProps) {
  const { theme, toggleTheme } = useTheme()
  const [page, setPage] = useState<Page | null>(null)

  // React 18 Strict Mode deliberately mounts, unmounts, and remounts every
  // component once in development, specifically to surface effects that
  // aren't safe to run twice -- ours wasn't: two overlapping "no pages yet"
  // checks could both decide to create a page, leaving one of them orphaned.
  // This ref survives across that double-invoke (refs aren't reset between
  // it), so the actual fetch-or-create logic below only ever really runs
  // once per mount.
  const hasInitialized = useRef(false)

  useEffect(() => {
    if (hasInitialized.current) {
      return
    }
    hasInitialized.current = true

    listPages().then(async (pages) => {
      if (pages.length > 0) {
        setPage(pages[0])
        return
      }
      // Brand new account, no pages yet -- give them a starting page instead
      // of an empty screen with no way to add one. Multi-page switching is
      // a later feature; for now everyone gets exactly one board.
      const created = await createPage('My Notes')
      setPage(created)
    })
  }, [])

  return (
    <div className="flex h-screen w-screen flex-col bg-white text-neutral-900 dark:bg-black dark:text-neutral-100">
      <header className="flex items-center justify-between px-4 py-2 text-sm">
        <span className="text-neutral-400">{user.email}</span>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={toggleTheme}
            className="text-neutral-400 transition-colors hover:text-neutral-900 dark:hover:text-neutral-100"
          >
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="text-neutral-400 transition-colors hover:text-neutral-900 dark:hover:text-neutral-100"
          >
            Log out
          </button>
        </div>
      </header>

      <main className="relative flex-1 overflow-hidden">
        {page ? <Board pageId={page.id} /> : <p className="p-6 text-neutral-400">Loading…</p>}
      </main>
    </div>
  )
}
