"use client";

import { CountdownBadge } from "@/components/ui/countdown-badge";
import { CopyButton } from "@/components/ui/copy-button";
import type { Message } from "@/types";

interface TextCardProps {
  message: Message;
  onExpire?: () => void;
}

export function TextCard({ message, onExpire }: TextCardProps) {
  return (
    <article className="rounded-2xl border border-border bg-background p-5 shadow-sm transition-shadow hover:shadow-md">
      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
        {message.content}
      </p>
      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Expires in</span>
          <CountdownBadge expiresAt={message.expires_at} onExpire={onExpire} />
        </div>
        <CopyButton value={message.content} label="Copy" />
      </div>
    </article>
  );
}
