"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getSocketClient } from "@/lib/socket/client";
import { toast } from "@/components/ui/sonner";
import type { PresenceData } from "@/types";

interface UseSocketOptions {
  roomCode: string;
  onFileAdded?: (data: Record<string, unknown>) => void;
  onFileDeleted?: (data: Record<string, unknown>) => void;
  onMessageAdded?: (data: Record<string, unknown>) => void;
  onMessageDeleted?: (data: Record<string, unknown>) => void;
  onRoomDeleted?: () => void;
}

export function useSocket({
  roomCode,
  onFileAdded,
  onFileDeleted,
  onMessageAdded,
  onMessageDeleted,
  onRoomDeleted,
}: UseSocketOptions) {
  const [connected, setConnected] = useState(false);
  const [presence, setPresence] = useState<PresenceData>({ count: 0 });
  const callbacksRef = useRef({
    onFileAdded,
    onFileDeleted,
    onMessageAdded,
    onMessageDeleted,
    onRoomDeleted,
  });

  useEffect(() => {
    callbacksRef.current = {
      onFileAdded,
      onFileDeleted,
      onMessageAdded,
      onMessageDeleted,
      onRoomDeleted,
    };
  }, [
    onFileAdded,
    onFileDeleted,
    onMessageAdded,
    onMessageDeleted,
    onRoomDeleted,
  ]);

  useEffect(() => {
    const socket = getSocketClient();

    function onConnect() {
      setConnected(true);
      socket.emit("join-room", roomCode);
    }

    function onDisconnect() {
      setConnected(false);
      toast.error("Connection lost", {
        description: "Retrying automatically...",
      });
    }

    function onReconnect() {
      toast.success("Reconnected");
      socket.emit("join-room", roomCode);
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.io.on("reconnect", onReconnect);
    socket.on("presence-updated", (data: PresenceData) => setPresence(data));
    socket.on("file-added", (data) =>
      callbacksRef.current.onFileAdded?.(data)
    );
    socket.on("file-deleted", (data) =>
      callbacksRef.current.onFileDeleted?.(data)
    );
    socket.on("message-added", (data) =>
      callbacksRef.current.onMessageAdded?.(data)
    );
    socket.on("message-deleted", (data) =>
      callbacksRef.current.onMessageDeleted?.(data)
    );
    socket.on("room-deleted", () => callbacksRef.current.onRoomDeleted?.());

    socket.connect();

    return () => {
      socket.emit("leave-room");
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.io.off("reconnect", onReconnect);
      socket.off("presence-updated");
      socket.off("file-added");
      socket.off("file-deleted");
      socket.off("message-added");
      socket.off("message-deleted");
      socket.off("room-deleted");
      socket.disconnect();
    };
  }, [roomCode]);

  const leaveRoom = useCallback(() => {
    getSocketClient().emit("leave-room");
  }, []);

  return { connected, presence, leaveRoom };
}
