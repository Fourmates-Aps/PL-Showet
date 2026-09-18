import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Animated, Dimensions, Easing } from "react-native";

/**
 * Native twin of `useScrollFade.web.ts`.
 *
 * The web hook fades a section in with GSAP once an IntersectionObserver reports
 * it has scrolled into view. Native has neither, so this rebuilds the effect:
 *
 *   • `useScrollRevealHost` publishes a page's scroll ticks to its sections.
 *   • Each hook measures its own element on every tick and reveals it when the
 *     top edge crosses the reveal line, then stops listening.
 *   • A deadline timer reveals everything regardless, come what may.
 *
 * The element is a plain `View` inside a component this file must not touch —
 * several of them also build the website — so opacity is driven imperatively
 * through the ref rather than by re-rendering. `setNativeProps` is the supported
 * path for that on Fabric (RN 0.81), and `{ style: … }` is the form that does
 * not trip the dev-mode style-prop warning.
 *
 * Every failure is biased towards *visible*: no provider above, a ref that never
 * attaches, a measure that never lands, or a page that is never scrolled all
 * leave the section on screen. Nothing here can hide content permanently.
 */

/** Reveal once the top edge sits inside the bottom 92% of the window. */
const REVEAL_LINE = 0.92;

/** Nothing stays hidden longer than this, whatever else goes wrong. */
const REVEAL_DEADLINE_MS = 2500;

interface ScrollRevealValue {
  /** Registers a per-section viewport check; returns its unsubscribe. */
  register: (check: () => void) => () => void;
}

const ScrollRevealContext = createContext<ScrollRevealValue | null>(null);

export const ScrollRevealProvider = ScrollRevealContext.Provider;

/**
 * Wires a scrolling page into the reveal system: pass `value` to
 * {@link ScrollRevealProvider} and `onScroll` to the page's ScrollView.
 *
 * Without a host the sections still appear — they just come in on the deadline
 * instead of on scroll — so adding this to a page is an enhancement, never a
 * prerequisite.
 */
export function useScrollRevealHost() {
  const checks = useRef(new Set<() => void>()).current;

  const value = useMemo<ScrollRevealValue>(
    () => ({
      register: (check) => {
        checks.add(check);
        return () => {
          checks.delete(check);
        };
      },
    }),
    [checks],
  );

  const onScroll = useCallback(() => {
    checks.forEach((check) => check());
  }, [checks]);

  return { value, onScroll };
}

export function useScrollFade(opts?: { y?: number; duration?: number; delay?: number }) {
  const ref = useRef<any>(null);
  const { y = 44, duration = 0.85, delay = 0 } = opts ?? {};
  const host = useContext(ScrollRevealContext);

  /* Hide before the first paint — the point at which the web hook calls gsap.set. */
  useLayoutEffect(() => {
    ref.current?.setNativeProps?.({ style: { opacity: 0, transform: [{ translateY: y }] } });
  }, [y]);

  useEffect(() => {
    const node = ref.current;
    /* Not a host view, so there is nothing to drive: leave it as rendered. */
    if (!node?.setNativeProps) return;

    let done = false;
    /* Held on an object so `reveal`, defined first, can close over it. */
    const subscription: { off?: () => void } = {};
    const progress = new Animated.Value(0);

    const reveal = () => {
      if (done) return;
      done = true;
      subscription.off?.();
      clearTimeout(deadline);

      const id = progress.addListener(({ value }) => {
        ref.current?.setNativeProps({ style: { opacity: value, transform: [{ translateY: y * (1 - value) }] } });
      });

      Animated.timing(progress, {
        toValue: 1,
        duration: duration * 1000,
        delay: delay * 1000,
        easing: Easing.out(Easing.cubic),
        /* The listener writes each frame back through setNativeProps, so the
           values have to reach JS — the native driver would keep them off it. */
        useNativeDriver: false,
      }).start(() => {
        progress.removeListener(id);
        ref.current?.setNativeProps({ style: { opacity: 1, transform: [{ translateY: 0 }] } });
      });
    };

    const deadline = setTimeout(reveal, REVEAL_DEADLINE_MS);

    const check = () => {
      if (done) return;
      const current = ref.current;
      if (!current?.measureInWindow) return reveal();

      current.measureInWindow((_x: number, top: number, _width: number, height: number) => {
        if (done) return;
        if (top < Dimensions.get("window").height * REVEAL_LINE && top + height > 0) reveal();
      });
    };

    subscription.off = host?.register(check);
    /* Above-the-fold sections come in on mount, without waiting for a scroll. */
    check();

    return () => {
      done = true;
      clearTimeout(deadline);
      subscription.off?.();
      progress.stopAnimation();
    };
  }, [host, y, duration, delay]);

  return ref;
}
