import type { ReactNode } from "react";

// Native keeps its existing bottom-sheet player; the unified web player is web-only.
export const PlayerProvider = ({ children }: { children: ReactNode }) => <>{children}</>;
