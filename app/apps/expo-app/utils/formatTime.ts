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

/** Always hh:mm:ss with two-digit segments, e.g. 443s -> "00:07:23", 3661s -> "01:01:01". */
export const formatHms = (timeInSeconds: number) => {
  const total = Math.max(0, Math.floor(timeInSeconds || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
};

export const prettyFormatTime = (timeInSeconds: number) => {
  const hours = Math.floor(timeInSeconds / 60 / 60);
  const displayHours = hours > 0 ? `${hours}t. ` : "";

  const minutes = Math.floor((timeInSeconds - hours * 60 * 60) / 60);
  const displayMinutes = `${minutes}min`;

  return displayHours + displayMinutes;
};
