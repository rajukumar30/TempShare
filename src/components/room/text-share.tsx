"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { TextCard } from "@/components/room/text-card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/sonner";
import { MAX_MESSAGE_LENGTH } from "@/constants";
import { encryptString } from "@/lib/crypto/e2ee";
import type { Message } from "@/types";

interface TextShareProps {
  roomCode: string;
  encryptionKey: CryptoKey;
  messages: Message[];
  onMessageAdded: () => void;
  onMessageExpire?: (messageId: string) => void;
}

export function TextShare({
  roomCode,
  encryptionKey,
  messages,
  onMessageAdded,
  onMessageExpire,
}: TextShareProps) {
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;

    setSubmitting(true);
    try {
      const encryptedContent = await encryptString(trimmed, encryptionKey);

      const res = await fetch(`/api/rooms/${roomCode}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: encryptedContent }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Failed to share text");
      }

      setContent("");
      toast.success("Encrypted text shared");
      onMessageAdded();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to share text"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-3">
        <Textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Share a WiFi password, meeting link, code snippet, or notes (encrypted locally)..."
          maxLength={MAX_MESSAGE_LENGTH}
          aria-label="Text to share"
        />
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="h-3 w-3" aria-hidden="true" />
            {content.length}/{MAX_MESSAGE_LENGTH}
          </span>
          <Button type="submit" disabled={!content.trim() || submitting}>
            {submitting ? "Encrypting & sharing..." : "Share Text"}
          </Button>
        </div>
      </form>

      {messages.length > 0 ? (
        <div className="space-y-3">
          {messages.map((message) => (
            <TextCard
              key={message.id}
              message={message}
              encryptionKey={encryptionKey}
              onExpire={() => onMessageExpire?.(message.id)}
            />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-border py-6 text-center text-sm text-muted-foreground">
          No text shared yet.
        </p>
      )}
    </div>
  );
}
