/**
 * getElapsedMs(startTime: string, endTime?: string): number
 * Возвращает прошедшее время в миллисекундах.
 */
export function getElapsedMs(startTime: string, endTime?: string): number {
  const start = new Date(startTime).getTime();
  const end = endTime ? new Date(endTime).getTime() : Date.now();

  if (Number.isNaN(start) || Number.isNaN(end)) {
    return 0;
  }

  return Math.max(0, end - start);
}

/**
 * formatDuration(durationMs: number): string
 * Форматирует длительность в формате HH:MM:SS.
 */
export function formatDuration(durationMs: number): string {
  const totalSeconds = Math.floor(durationMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts = [hours, minutes, seconds].map((value) =>
    value.toString().padStart(2, "0"),
  );

  return parts.join(":");
}

/**
 * formatDateTime(value: string): string
 * Форматирует дату и время для отображения в ленте.
 */
export function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
