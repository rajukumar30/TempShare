"use client";

import { Users } from "lucide-react";
import type { PresenceData } from "@/types";

interface PresenceIndicatorProps {
  presence: PresenceData;
  connected: boolean;
}

export function PresenceIndicator({
  presence,
  connected,
}: PresenceIndicatorProps) {
  return (
    <div
      className="flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-sm text-muted-foreground"
      aria-live="polite"
    >
      <span
        className={`h-2 w-2 rounded-full ${connected ? "bg-green-500" : "bg-yellow-500"}`}
        aria-hidden="true"
      />
      <Users className="h-4 w-4" aria-hidden="true" />
      <span>
        {presence.count} {presence.count === 1 ? "person" : "people"} in room
      </span>
    </div>
  );
}
