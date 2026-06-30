export const formatTime = (timeInSeconds: number, shouldDisplaySeconds = true) => {
  if (timeInSeconds < 0) return "--:--";

  const hours = Math.floor(timeInSeconds / 60 / 60);
  const displayHours = hours > 0 ? `${hours}:` : "";
  const prefix = timeInSeconds < 0 ? "-" : "";

  const minutes = Math.floor((timeInSeconds - hours * 60 * 60) / 60);
  const seconds = Math.floor(timeInSeconds % 60);

  const displaySeconds = shouldDisplaySeconds ? `:${seconds.toString().padStart(2, "0")}` : "";

  return prefix + displayHours + `${minutes.toString().padStart(2, "0")}` + displaySeconds;
};

export const prettyFormatTime = (timeInSeconds: number) => {
  const hours = Math.floor(timeInSeconds / 60 / 60);
  const displayHours = hours > 0 ? `${hours}t. ` : "";

  const minutes = Math.floor((timeInSeconds - hours * 60 * 60) / 60);
  const displayMinutes = `${minutes}min`;

  return displayHours + displayMinutes;
};
