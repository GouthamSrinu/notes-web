import { useCallback, useEffect, useRef, useState } from 'react'
import type { Page, User } from '../api/client'
import { createPage, deletePage, listPages, updatePage } from '../api/client'
import { Board } from '../components/Board'
import { PageDropdown } from '../components/PageDropdown'
import { ProfileMenu } from '../components/ProfileMenu'
import { useTheme } from '../theme/ThemeContext'

interface BoardPageProps {
  user: User
  onLogout: () => void
}

export function BoardPage({ user, onLogout }: BoardPageProps) {
  const { theme, toggleTheme } = useTheme()
  const [pages, setPages] = useState<Page[]>([])
  const [currentPageId, setCurrentPageId] = useState<number | null>(null)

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

    listPages().then(async (fetchedPages) => {
      if (fetchedPages.length > 0) {
        setPages(fetchedPages)
        setCurrentPageId(fetchedPages[0].id)
        return
      }
      // Brand new account, no pages yet -- give them a starting page instead
      // of an empty screen with no way to add one.
      const created = await createPage('My Notes')
      setPages([created])
      setCurrentPageId(created.id)
    })
  }, [])

  const handleCreatePage = useCallback(async (title: string, accentColor: string) => {
    const created = await createPage(title, accentColor)
    setPages((prev) => [...prev, created])
    setCurrentPageId(created.id)
  }, [])

  const handleChangeCurrentPageColor = useCallback(
    async (accentColor: string) => {
      if (currentPageId === null) return
      const updated = await updatePage(currentPageId, { accent_color: accentColor })
      setPages((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
    },
    [currentPageId],
  )

  const handleRenamePage = useCallback(async (pageId: number, title: string) => {
    const updated = await updatePage(pageId, { title })
    setPages((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
  }, [])

  const handleDeletePage = useCallback(
    async (pageId: number) => {
      await deletePage(pageId)
      const remaining = pages.filter((p) => p.id !== pageId)

      if (remaining.length === 0) {
        // Deleted the only page -- same bootstrap as a brand new account,
        // rather than leaving the board with nowhere to go.
        const created = await createPage('My Notes')
        setPages([created])
        setCurrentPageId(created.id)
        return
      }

      setPages(remaining)
      if (pageId === currentPageId) {
        setCurrentPageId(remaining[0].id)
      }
    },
    [pages, currentPageId],
  )

  const currentPage = pages.find((p) => p.id === currentPageId) ?? null

  return (
    <div className="flex h-screen w-screen flex-col bg-white text-neutral-900 dark:bg-black dark:text-neutral-100">
      <header className="flex items-center justify-between gap-2 px-2 py-2 text-sm sm:px-4">
        {currentPage ? (
          <div className="min-w-0 max-w-[45vw] sm:max-w-xs">
            <PageDropdown
              pages={pages}
              currentPage={currentPage}
              onSelectPage={(page) => setCurrentPageId(page.id)}
              onCreatePage={handleCreatePage}
              onChangeCurrentPageColor={handleChangeCurrentPageColor}
              onRenamePage={handleRenamePage}
              onDeletePage={handleDeletePage}
            />
          </div>
        ) : (
          <span />
        )}
        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={toggleTheme}
            className="text-neutral-400 transition-colors hover:text-neutral-900 dark:hover:text-neutral-100"
          >
            {theme === 'dark' ? 'Light' : 'Dark'}
            <span className="hidden sm:inline"> mode</span>
          </button>
          <ProfileMenu user={user} onLogout={onLogout} />
        </div>
      </header>

      <main className="no-scrollbar relative flex-1 overflow-auto">
        {currentPage ? (
          <Board pageId={currentPage.id} />
        ) : (
          <p className="p-6 text-neutral-400">Loading…</p>
        )}
      </main>
    </div>
  )
}
