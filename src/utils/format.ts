import { formatDistanceStrict, intervalToDuration } from "date-fns";

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const size = bytes / Math.pow(1024, i);
  return `${size.toFixed(i > 0 ? 1 : 0)} ${units[i]}`;
}

export function formatCountdown(expiresAt: string | Date): string {
  const target = typeof expiresAt === "string" ? new Date(expiresAt) : expiresAt;
  const now = new Date();
  const diff = target.getTime() - now.getTime();

  if (diff <= 0) return "00:00";

  const duration = intervalToDuration({ start: now, end: target });
  const totalHours = (duration.days ?? 0) * 24 + (duration.hours ?? 0);
  const minutes = String(duration.minutes ?? 0).padStart(2, "0");
  const seconds = String(duration.seconds ?? 0).padStart(2, "0");

  if (totalHours > 0) {
    return `${String(totalHours).padStart(2, "0")}:${minutes}:${seconds}`;
  }

  return `${minutes}:${seconds}`;
}

export function isCountdownLow(timeLeft: string): boolean {
  if (timeLeft === "00:00") return false;

  const parts = timeLeft.split(":").map(Number);
  if (parts.length === 3) {
    const [hours = 0, minutes = 0, seconds = 0] = parts;
    return hours * 3600 + minutes * 60 + seconds < 2 * 3600;
  }

  const [minutes = 0, seconds = 0] = parts;
  return minutes * 60 + seconds < 120;
}

export function formatRelativeTime(date: string | Date): string {
  const target = typeof date === "string" ? new Date(date) : date;
  return formatDistanceStrict(target, new Date(), { addSuffix: true });
}
