export const incrementDateByDays = (d: Date | string, days: number) => {
  const date = new Date(d);
  date.setDate(date.getDate() + days);
  return date;
};