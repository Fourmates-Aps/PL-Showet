import { useRef } from 'react';

// Native stub — no-op, returns a ref that goes unused
export function useScrollFade(_?: { y?: number; duration?: number; delay?: number }) {
  return useRef<any>(null);
}
