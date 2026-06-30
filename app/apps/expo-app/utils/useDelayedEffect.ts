import { useCallback, useEffect } from "react";

export const useDelayedEffect = (refetch: () => void, delay: number = 1000) => {
  const handleEffect = useCallback(() => {
    refetch();
  }, [refetch]);

  useEffect(() => {
    const delayedEffect = setTimeout(() => {
      handleEffect();
    }, delay);

    return () => clearTimeout(delayedEffect);
  }, [handleEffect, delay]);
};
