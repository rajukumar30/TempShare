"use client";

import { useQuery } from "@tanstack/react-query";
import type { RoomData } from "@/types";

async function fetchRoom(code: string): Promise<RoomData> {
  const res = await fetch(`/api/rooms/${code}`);
  if (!res.ok) {
    if (res.status === 404) throw new Error("Room not found");
    throw new Error("Failed to fetch room");
  }
  return res.json();
}

export function useRoom(code: string) {
  return useQuery({
    queryKey: ["room", code],
    queryFn: () => fetchRoom(code),
    retry: false,
  });
}
