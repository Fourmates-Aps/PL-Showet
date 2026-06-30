export const finishedMatchStates = [5, 7, 8, 18];
export const notStartedMatchStates = [1, 11, 16, 13, 12, 10, 14, 26];
export const matchInProgressStates = [2, 3, 22, 4, 6, 21, 25, 9, 26, 17, 18, 19];

export const shouldUpdateMatchStates = [...notStartedMatchStates, ...matchInProgressStates];