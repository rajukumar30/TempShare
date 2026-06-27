"use client";

import { useEffect, useState } from "react";
import { formatCountdown } from "@/utils/format";
import { cn } from "@/utils/cn";

interface CountdownBadgeProps {
  expiresAt: string;
  onExpire?: () => void;
  className?: string;
}

export function CountdownBadge({
  expiresAt,
  onExpire,
  className,
}: CountdownBadgeProps) {
  const [timeLeft, setTimeLeft] = useState(() => formatCountdown(expiresAt));

  useEffect(() => {
    const interval = setInterval(() => {
      const formatted = formatCountdown(expiresAt);
      setTimeLeft(formatted);
      if (formatted === "00:00") {
        onExpire?.();
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt, onExpire]);

  const isLow = timeLeft !== "00:00" && parseInt(timeLeft.split(":")[0] ?? "0") < 2;

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium tabular-nums",
        isLow
          ? "bg-destructive/10 text-destructive"
          : "bg-muted text-muted-foreground",
        className
      )}
      aria-live="polite"
      aria-label={`Expires in ${timeLeft}`}
    >
      {timeLeft === "00:00" ? "Expired" : timeLeft}
    </span>
  );
}
