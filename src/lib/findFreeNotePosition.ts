interface Rect {
  x: number
  y: number
  width: number
  height: number
}

const GRID_ORIGIN_X = 40
const GRID_ORIGIN_Y = 40
const GRID_STEP_X = 260
const GRID_STEP_Y = 220
const GRID_COLUMNS = 5
const MAX_ROWS_TO_TRY = 200

function rectsOverlap(a: Rect, b: Rect): boolean {
  return !(
    a.x + a.width <= b.x ||
    a.x >= b.x + b.width ||
    a.y + a.height <= b.y ||
    a.y >= b.y + b.height
  )
}

// Scans a left-to-right, top-to-bottom grid (same reading order as a file
// manager's icon layout) for the first cell that doesn't overlap any
// existing note, rather than a random position that could land on top of
// one. Grid math, not real collision physics -- fine here since notes are
// added one at a time by a single user, not dozens simultaneously.
export function findFreeNotePosition(
  existingNotes: Rect[],
  newNoteWidth: number,
  newNoteHeight: number,
): { x: number; y: number } {
  for (let row = 0; row < MAX_ROWS_TO_TRY; row++) {
    for (let col = 0; col < GRID_COLUMNS; col++) {
      const candidate: Rect = {
        x: GRID_ORIGIN_X + col * GRID_STEP_X,
        y: GRID_ORIGIN_Y + row * GRID_STEP_Y,
        width: newNoteWidth,
        height: newNoteHeight,
      }
      const overlapsExisting = existingNotes.some((note) => rectsOverlap(candidate, note))
      if (!overlapsExisting) {
        return { x: candidate.x, y: candidate.y }
      }
    }
  }
  // Every cell in the grid we tried is somehow occupied (a lot of notes) --
  // just stack further down rather than give up.
  return { x: GRID_ORIGIN_X, y: GRID_ORIGIN_Y + existingNotes.length * GRID_STEP_Y }
}
