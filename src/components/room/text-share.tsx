"use client";

import { useState } from "react";
import { TextCard } from "@/components/room/text-card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/sonner";
import { MAX_MESSAGE_LENGTH } from "@/constants";
import type { Message } from "@/types";

interface TextShareProps {
  roomCode: string;
  messages: Message[];
  onMessageAdded: () => void;
  onMessageExpire?: (messageId: string) => void;
}

export function TextShare({
  roomCode,
  messages,
  onMessageAdded,
  onMessageExpire,
}: TextShareProps) {
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/rooms/${roomCode}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim() }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Failed to share text");
      }

      setContent("");
      toast.success("Text shared");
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
          placeholder="Share a WiFi password, meeting link, code snippet, or notes..."
          maxLength={MAX_MESSAGE_LENGTH}
          aria-label="Text to share"
        />
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            {content.length}/{MAX_MESSAGE_LENGTH}
          </span>
          <Button type="submit" disabled={!content.trim() || submitting}>
            {submitting ? "Sharing..." : "Share Text"}
          </Button>
        </div>
      </form>

      {messages.length > 0 ? (
        <div className="space-y-3">
          {messages.map((message) => (
            <TextCard
              key={message.id}
              message={message}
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
