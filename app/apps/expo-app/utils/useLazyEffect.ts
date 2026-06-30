import { useEffect, useRef } from "react";

type EffectProps = Parameters<typeof useEffect>;

/**
 * A useEffect that doesn't run on the first render
 */
export const useLazyEffect = (effect: EffectProps[0], deps: EffectProps[1]) => {
  const didRender = useRef(false);

  useEffect(() => {
    if (!didRender.current) {
      didRender.current = true;
      return;
    }

    effect();
  }, deps);
};
