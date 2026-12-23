"use client";

import { useState } from "react";
import { KeyRound, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { extractKeyFromInput } from "@/lib/crypto/e2ee";

interface KeyMissingCardProps {
  roomCode: string;
  onUnlock: (keyString: string) => void;
}

export function KeyMissingCard({ roomCode, onUnlock }: KeyMissingCardProps) {
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const extracted = extractKeyFromInput(input);
    if (!extracted) {
      setError(
        "Invalid key. Paste the full encrypted room link (including #key=...) or the 43-character key."
      );
      return;
    }
    setError(null);
    onUnlock(extracted);
  }

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-border bg-background p-6 shadow-sm sm:p-8">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted">
          <KeyRound className="h-5 w-5 text-foreground" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">Decryption key required</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Room <span className="font-mono font-semibold">{roomCode}</span> is
            end-to-end encrypted. The key stays in the URL{" "}
            <code className="rounded bg-muted px-1 py-0.5 text-xs">#key=…</code>{" "}
            fragment and is never sent to the server.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-3">
        <div>
          <label htmlFor="room-key-input" className="sr-only">
            Paste room link or decryption key
          </label>
          <Input
            id="room-key-input"
            type="password"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Paste full share link or decryption key"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        {error && (
          <p className="flex items-center gap-1.5 text-xs text-destructive" role="alert">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={!input.trim()}>
          Unlock Room Locally
        </Button>
      </form>
    </div>
  );
}
