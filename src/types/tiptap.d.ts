// @tiptap/core's `Storage` interface is deliberately empty -- each extension
// is expected to merge its own storage shape into it via declaration
// merging. tiptap-markdown ships a `MarkdownStorage` type but doesn't
// perform this augmentation itself, so `editor.storage.markdown` was
// untyped (`Property 'markdown' does not exist on type 'Storage'`) at every
// call site, worked around with `as string` casts. This augmentation makes
// `editor.storage.markdown.getMarkdown()` correctly typed everywhere.
import type { MarkdownStorage } from 'tiptap-markdown'

declare module '@tiptap/core' {
  interface Storage {
    markdown: MarkdownStorage
  }
}
