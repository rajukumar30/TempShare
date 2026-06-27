"use client";

import { useEffect, useState } from "react";
import { formatCountdown } from "@/utils/format";

export function useCountdown(expiresAt: string | null) {
  const [timeLeft, setTimeLeft] = useState(() =>
    expiresAt ? formatCountdown(expiresAt) : "00:00"
  );
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    if (!expiresAt) return;

    const tick = () => {
      const formatted = formatCountdown(expiresAt);
      setTimeLeft(formatted);
      if (formatted === "00:00") {
        setIsExpired(true);
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  return { timeLeft, isExpired };
}
