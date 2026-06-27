"use client";

import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { createRoomAction, joinRoomAction } from "@/app/actions/room.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { APP_NAME, APP_TAGLINE } from "@/constants";

export function HomeClient() {
  const [joinState, joinFormAction, joinPending] = useActionState(
    joinRoomAction,
    null
  );

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-16 sm:px-6">
      <div className="w-full text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          {APP_NAME}
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">{APP_TAGLINE}</p>
      </div>

      <div className="mt-12 w-full space-y-8">
        <form action={createRoomAction}>
          <Button type="submit" size="lg" className="w-full">
            Create Room
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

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
            {joinPending ? "Joining..." : "Join"}
          </Button>
        </form>
      </div>

      <p className="mt-12 text-center text-sm text-muted-foreground">
        No login required. Files and text expire 10 minutes after upload.
      </p>
    </main>
  );
}
