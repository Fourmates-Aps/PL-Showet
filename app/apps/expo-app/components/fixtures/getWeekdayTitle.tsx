const weekdays = ["Søndag", "Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag", "Lørdag"] as const;

export const getWeekdayTitle = (date: Date, numberOfMatches: number) => {
  const weekdayNumber = date.getDay();
  return `${weekdays[weekdayNumber]}ens ${numberOfMatches > 1 ? "kampe" : "kamp"}`;
};

export const getWeekday = (date: Date) => {
  const weekdayNumber = date.getDay();
  return weekdays[weekdayNumber];
};
