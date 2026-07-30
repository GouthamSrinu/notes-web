import { useState } from 'react'

interface Option {
  value: string
  label: string
}

interface ToolbarDropdownProps {
  value: string
  options: Option[]
  onChange: (value: string) => void
}

// A custom dropdown instead of a native <select>. This matters for a
// specific reason: a native <select> genuinely needs to receive browser
// focus to open its options list, and that focus shift collapses whatever
// text selection was active in the editor -- unlike a <button>, you can't
// preventDefault() your way out of it without breaking the select entirely.
// That's exactly why font size wasn't reliably applying to a selection.
// Each "option" here is a plain button, so it gets the same
// preventDefault()-on-mousedown treatment as the rest of the toolbar.
export function ToolbarDropdown({ value, options, onChange }: ToolbarDropdownProps) {
  const [open, setOpen] = useState(false)
  const currentLabel = options.find((option) => option.value === value)?.label ?? options[0].label

  return (
    <div className="relative">
      <button
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOpen((prev) => !prev)}
        className="rounded px-2 py-1 text-sm text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
      >
        {currentLabel}
      </button>

      {open && (
        <>
          {/* Invisible full-screen backdrop, closes the dropdown on any
              outside click without needing a document-level listener. */}
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full z-20 mt-1 flex flex-col rounded-md border border-neutral-200 bg-white py-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(option.value)
                  setOpen(false)
                }}
                className={`whitespace-nowrap px-3 py-1 text-left text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800 ${
                  option.value === value ? 'font-semibold text-neutral-900 dark:text-neutral-100' : 'text-neutral-500'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
