export const incrementDateBySeconds = (d: Date | string, seconds: number) => {
  const date = typeof d === 'string' ? new Date(d) : d;
  date.setSeconds(date.getSeconds() + seconds);
  return date;
};

export const incrementDateByMinutes = (d: Date | string, minutes: number) => {
  const date = typeof d === 'string' ? new Date(d) : d;
  date.setMinutes(date.getMinutes() + minutes);
  return date;
};

export const incrementDateByHours = (d: Date | string, hours: number) => {
  const date = typeof d === 'string' ? new Date(d) : d;
  date.setHours(date.getHours() + hours);
  return date;
};