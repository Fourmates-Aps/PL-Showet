export const getSportmonksDateFormat = (date: Date) => {
  return date.toISOString().split('T')[0];
};