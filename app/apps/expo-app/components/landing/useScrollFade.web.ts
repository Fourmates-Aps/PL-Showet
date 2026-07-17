import { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';

export function useScrollFade(opts?: { y?: number; duration?: number; delay?: number }) {
  const ref = useRef<any>(null);
  const { y = 44, duration = 0.85, delay = 0 } = opts ?? {};

  useLayoutEffect(() => {
    const el: HTMLElement | null = ref.current;
    if (!el) return;
    gsap.set(el, { opacity: 0, y });
  }, []);

  useEffect(() => {
    const el: HTMLElement | null = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        obs.disconnect();
        gsap.to(el, { opacity: 1, y: 0, duration, delay, ease: 'power3.out' });
      },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return ref;
}
