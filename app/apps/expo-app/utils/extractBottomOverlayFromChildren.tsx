export const extractBottomOverlayFromChildren = (children: React.ReactNode) => {
  const hasChildren = Array.isArray(children);
  const lastChild = hasChildren ? children[children.length - 1] : null;
  const hasBottomOverlay = lastChild?.type?.displayName === "BottomOverlay";
  const BottomOverlay: React.ReactNode | null = hasBottomOverlay ? lastChild : null;

  const childrenWithoutBottomOverlay = hasChildren && hasBottomOverlay ? children.slice(0, -1) : children;

  return { BottomOverlay, childrenWithoutBottomOverlay, hasBottomOverlay };
};
