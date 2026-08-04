import { useEffect } from 'react';
import type { RefObject } from 'react';

// Shared by the page dropdown and the profile popup -- both need "clicking
// anywhere outside this panel closes it" behavior. Listening on `pointerdown`
// rather than `click` means the panel closes before whatever's underneath
// receives its own click, which matters when the popup overlaps something
// else clickable.
export function useClickOutside(ref: RefObject<HTMLElement | null>, onOutsideClick: () => void) {
  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onOutsideClick();
      }
    }
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [ref, onOutsideClick]);
}
