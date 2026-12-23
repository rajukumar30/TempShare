"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { joinRoomAction } from "@/app/actions/room.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { APP_NAME, APP_TAGLINE, EXPIRY_LABEL } from "@/constants";
import { generateRoomKeyString } from "@/lib/crypto/e2ee";
import { saveRoomKey } from "@/lib/crypto/key-storage";

export function HomeClient() {
  const router = useRouter();
  const [createPending, setCreatePending] = useState(false);
  const [joinState, joinFormAction, joinPending] = useActionState(
    joinRoomAction,
    null
  );

  async function handleCreateRoom() {
    if (createPending) return;

    setCreatePending(true);
    try {
      const response = await fetch("/api/rooms", { method: "POST" });

      if (response.status === 429) {
        toast.error("Too many rooms created. Please try again later.");
        setCreatePending(false);
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to create room");
      }

      const { room } = (await response.json()) as {
        room: { room_code: string };
      };

      const roomKey = generateRoomKeyString();
      saveRoomKey(room.room_code, roomKey);
      router.push(`/room/${room.room_code}#key=${encodeURIComponent(roomKey)}`);
    } catch {
      toast.error("Could not create room. Please try again.");
      setCreatePending(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-16 sm:px-6">
      <div className="w-full text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          {APP_NAME}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">{APP_TAGLINE}</p>
      </div>

      <div className="mt-12 w-full space-y-8">
        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={createPending}
          onClick={handleCreateRoom}
          aria-busy={createPending}
        >
          {createPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Creating room…
            </>
          ) : (
            <>
              Create Room
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-3 text-muted-foreground">or</span>
          </div>
        </div>

        <form action={joinFormAction} className="space-y-4">
          <div>
            <label htmlFor="roomCode" className="sr-only">
              Enter Room Code
            </label>
            <Input
              id="roomCode"
              name="roomCode"
              placeholder="Enter Room Code"
              maxLength={6}
              className="text-center font-mono text-lg uppercase tracking-widest"
              autoComplete="off"
              aria-describedby={joinState?.error ? "join-error" : undefined}
            />
          </div>
          {joinState?.error && (
            <p
              id="join-error"
              className="text-center text-sm text-destructive"
              role="alert"
            >
              {joinState.error}
            </p>
          )}
          <Button
            type="submit"
            variant="outline"
            size="lg"
            className="w-full"
            disabled={joinPending}
          >
            {joinPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Joining…
              </>
            ) : (
              "Join"
            )}
          </Button>
        </form>
      </div>

      <p className="mt-12 text-center text-sm text-muted-foreground">
        No login required. End-to-end encrypted in your browser. Files and text
        expire after {EXPIRY_LABEL}.
      </p>

      <section
        className="mt-10 w-full text-left text-sm leading-relaxed text-muted-foreground"
        aria-label="About TempShare"
      >
        <h2 className="sr-only">Free online document sharing</h2>
        <p>
          TempShare is a free document share online tool for quick file and text
          transfers. Share PDFs, images, and notes with a room code — no sign-up,
          no email, and no app install. Perfect when you need a free doc share
          link that works on any device.
        </p>
      </section>
    </main>
  );
}
