/** Build a time label from a date string and a minute-of-day offset. */
export const timeLabel = (dateStr: string, minuteOfDay: number): string => {
  const h = Math.floor(minuteOfDay / 60) % 24;
  const m = minuteOfDay % 60;
  return `${dateStr} ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};
