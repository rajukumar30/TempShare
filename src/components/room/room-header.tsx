"use client";

import { useState } from "react";
import { Lock, QrCode } from "lucide-react";
import { CopyButton } from "@/components/ui/copy-button";
import { QRCodeModal } from "@/components/ui/qr-code-modal";
import { Button } from "@/components/ui/button";
import { PresenceIndicator } from "@/components/room/presence-indicator";
import { buildEncryptedRoomUrl } from "@/lib/crypto/key-storage";
import type { PresenceData } from "@/types";

interface RoomHeaderProps {
  roomCode: string;
  keyString: string | null;
  presence: PresenceData;
  connected: boolean;
}

export function RoomHeader({
  roomCode,
  keyString,
  presence,
  connected,
}: RoomHeaderProps) {
  const [showQr, setShowQr] = useState(false);
  const roomUrl = buildEncryptedRoomUrl(roomCode, keyString);

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm text-muted-foreground">Room Code</p>
            {keyString && (
              <span
                className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                title="Files, filenames, and messages are encrypted with AES-256-GCM in your browser. The key is kept in the URL fragment and never sent to the server."
              >
                <Lock className="h-3 w-3" aria-hidden="true" />
                End-to-End Encrypted
              </span>
            )}
          </div>
          <h1 className="mt-1 font-mono text-3xl font-bold tracking-widest sm:text-4xl">
            {roomCode}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <PresenceIndicator presence={presence} connected={connected} />
          {keyString && <CopyButton value={roomUrl} label="Copy Link" />}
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
        encrypted={Boolean(keyString)}
      />
    </>
  );
}
