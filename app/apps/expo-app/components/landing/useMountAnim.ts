import { useEffect, useLayoutEffect } from "react";
import type { RefObject } from "react";
import { Animated, Easing } from "react-native";

/**
 * Native twin of `useMountAnim.web.ts` — the staggered entrance the web hook
 * plays through GSAP, rebuilt on `Animated`.
 *
 * Unlike {@link useScrollFade} this one never waits for a viewport: the elements
 * it is given are above the fold by definition, so they come in as soon as the
 * page settles. See the scroll-fade file for why the styles are written through
 * the ref instead of through a re-render.
 */

/** Lets fonts and images settle before animating, matching the web hook. */
const SETTLE_MS = 80;

export function useMountAnim(refs: RefObject<any>[], opts?: { y?: number; stagger?: number; duration?: number }) {
  const { y = 22, stagger = 0.11, duration = 0.85 } = opts ?? {};

  useLayoutEffect(() => {
    refs.forEach((r) => r.current?.setNativeProps?.({ style: { opacity: 0, transform: [{ translateY: y }] } }));
    /* Mount-only, exactly as on the web: the refs array is a fresh array every
       render, so listing it here would re-hide the elements on each pass. */
  }, []);

  useEffect(() => {
    const nodes = refs.map((r) => r.current).filter((node) => node?.setNativeProps);
    if (!nodes.length) return;

    let cancelled = false;
    const running: { progress: Animated.Value; id: string }[] = [];

    const settle = setTimeout(() => {
      if (cancelled) return;

      nodes.forEach((node, index) => {
        const progress = new Animated.Value(0);
        const id = progress.addListener(({ value }) => {
          node.setNativeProps({ style: { opacity: value, transform: [{ translateY: y * (1 - value) }] } });
        });
        running.push({ progress, id });

        Animated.timing(progress, {
          toValue: 1,
          duration: duration * 1000,
          delay: index * stagger * 1000,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }).start(() => {
          progress.removeListener(id);
          node.setNativeProps({ style: { opacity: 1, transform: [{ translateY: 0 }] } });
        });
      });
    }, SETTLE_MS);

    return () => {
      cancelled = true;
      clearTimeout(settle);
      running.forEach(({ progress, id }) => {
        progress.removeListener(id);
        progress.stopAnimation();
      });
    };
    /* Mount-only, as above. */
  }, []);
}
