import { useEffect, useLayoutEffect } from 'react';
import type { RefObject } from 'react';
import { gsap } from 'gsap';

export function useMountAnim(
  refs: RefObject<any>[],
  opts?: { y?: number; stagger?: number; duration?: number }
) {
  const { y = 22, stagger = 0.11, duration = 0.85 } = opts ?? {};

  useLayoutEffect(() => {
    const els = refs.map((r) => r.current as HTMLElement).filter(Boolean);
    if (!els.length) return;
    gsap.set(els, { opacity: 0, y });
  }, []);

  useEffect(() => {
    const els = refs.map((r) => r.current as HTMLElement).filter(Boolean);
    if (!els.length) return;
    // Small delay lets fonts/images settle before animating
    const id = setTimeout(() => {
      gsap.to(els, { opacity: 1, y: 0, duration, ease: 'power3.out', stagger });
    }, 80);
    return () => clearTimeout(id);
  }, []);
}
