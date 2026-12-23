"use client";

import { QRCodeSVG } from "qrcode.react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface QRCodeModalProps {
  open: boolean;
  onClose: () => void;
  url: string;
  roomCode: string;
  encrypted?: boolean;
}

export function QRCodeModal({
  open,
  onClose,
  url,
  roomCode,
  encrypted = false,
}: QRCodeModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm rounded-2xl border border-border bg-background p-6 shadow-xl animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-3 top-3"
          onClick={onClose}
          aria-label="Close QR code modal"
        >
          <X className="h-4 w-4" />
        </Button>

        <h2 id="qr-modal-title" className="text-lg font-semibold">
          Scan to join
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Room {roomCode}
        </p>

        <div className="mt-6 flex justify-center rounded-xl bg-white p-4">
          <QRCodeSVG value={url} size={200} level="M" />
        </div>
        {encrypted && (
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Includes the zero-knowledge decryption key in the URL fragment — it
            is never sent to the server.
          </p>
        )}
      </div>
    </div>
  );
}
