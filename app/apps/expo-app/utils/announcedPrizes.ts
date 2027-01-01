/** Entered as a prize name while the real prizes are not known yet. */
const PLACEHOLDER = "kommer snart";

/**
 * The prizes to show on the Fixtures "Præmier" tab. Empty means they are not
 * announced yet and the tab says "Kommer snart". Rows without a name are prizes
 * an admin is still typing in.
 */
export const announcedPrizes = <T extends { name: string }>(prizes: T[] | undefined): T[] =>
  (prizes ?? []).filter(({ name }) => {
    const text = name.trim().toLowerCase();
    return text !== "" && text !== PLACEHOLDER;
  });
