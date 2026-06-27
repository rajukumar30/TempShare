"use client";

import { useState } from "react";
import { QrCode } from "lucide-react";
import { CopyButton } from "@/components/ui/copy-button";
import { QRCodeModal } from "@/components/ui/qr-code-modal";
import { Button } from "@/components/ui/button";
import { PresenceIndicator } from "@/components/room/presence-indicator";
import type { PresenceData } from "@/types";

interface RoomHeaderProps {
  roomCode: string;
  presence: PresenceData;
  connected: boolean;
}

export function RoomHeader({
  roomCode,
  presence,
  connected,
}: RoomHeaderProps) {
  const [showQr, setShowQr] = useState(false);
  const roomUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/room/${roomCode}`
      : `/room/${roomCode}`;

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Room Code</p>
          <h1 className="mt-1 font-mono text-3xl font-bold tracking-widest sm:text-4xl">
            {roomCode}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <PresenceIndicator presence={presence} connected={connected} />
          <CopyButton value={roomCode} label="Copy Code" />
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowQr(true)}
            aria-label="Show QR code"
          >
            <QrCode className="h-4 w-4" />
            QR Code
          </Button>
        </div>
      </div>

      <QRCodeModal
        open={showQr}
        onClose={() => setShowQr(false)}
        url={roomUrl}
        roomCode={roomCode}
      />
    </>
  );
}
