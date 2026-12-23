"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Lock } from "lucide-react";
import { CountdownBadge } from "@/components/ui/countdown-badge";
import { CopyButton } from "@/components/ui/copy-button";
import { decryptString, isEncryptedEnvelope } from "@/lib/crypto/e2ee";
import type { Message } from "@/types";

interface TextCardProps {
  message: Message;
  encryptionKey: CryptoKey;
  onExpire?: () => void;
}

export function TextCard({ message, encryptionKey, onExpire }: TextCardProps) {
  const isEncrypted = isEncryptedEnvelope(message.content);
  const [decryptedState, setDecryptedState] = useState<{
    source: string;
    key: CryptoKey;
    text: string | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (!isEncrypted) return;

    let active = true;

    decryptString(message.content, encryptionKey)
      .then((text) => {
        if (!active) return;
        setDecryptedState({
          source: message.content,
          key: encryptionKey,
          text,
          error: null,
        });
      })
      .catch(() => {
        if (!active) return;
        setDecryptedState({
          source: message.content,
          key: encryptionKey,
          text: null,
          error: "Unable to decrypt message — wrong key or tampered data.",
        });
      });

    return () => {
      active = false;
    };
  }, [message.content, encryptionKey, isEncrypted]);

  const currentDecrypted =
    isEncrypted &&
    decryptedState?.source === message.content &&
    decryptedState?.key === encryptionKey
      ? decryptedState
      : null;

  const plaintext = isEncrypted ? currentDecrypted?.text ?? null : message.content;
  const error = isEncrypted ? currentDecrypted?.error ?? null : null;

  return (
    <article className="rounded-2xl border border-border bg-background p-5 shadow-sm transition-shadow hover:shadow-md">
      {error ? (
        <p className="flex items-center gap-2 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </p>
      ) : (
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
          {plaintext ?? "Decrypting…"}
        </p>
      )}
      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Expires in</span>
          <CountdownBadge expiresAt={message.expires_at} onExpire={onExpire} />
          {isEncrypted && (
            <Lock
              className="h-3 w-3 text-emerald-600 dark:text-emerald-400"
              aria-label="End-to-end encrypted"
            />
          )}
        </div>
        {plaintext !== null && <CopyButton value={plaintext} label="Copy" />}
      </div>
    </article>
  );
}
