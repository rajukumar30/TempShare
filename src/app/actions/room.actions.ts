"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { RATE_LIMITS } from "@/constants";
import { createRoom, getRoomByCode } from "@/services/room.service";
import { checkRateLimit } from "@/services/rate-limit.service";
import { roomCodeSchema } from "@/lib/validators/room";
import { hashIp } from "@/utils/ip-hash";

export async function createRoomAction() {
  const headersList = await headers();
  const ip = hashIp(
    headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      headersList.get("x-real-ip") ??
      "unknown"
  );

  const { allowed } = await checkRateLimit(
    ip,
    "create_room",
    RATE_LIMITS.createRoom
  );

  if (!allowed) {
    redirect("/?error=rate_limit");
  }

  const room = await createRoom();
  redirect(`/room/${room.room_code}`);
}

export async function joinRoomAction(
  _prevState: { error?: string } | null,
  formData: FormData
): Promise<{ error?: string } | null> {
  const code = formData.get("roomCode");
  const parsed = roomCodeSchema.safeParse(code);

  if (!parsed.success) {
    return { error: "Please enter a valid 6-character room code." };
  }

  const room = await getRoomByCode(parsed.data);
  if (!room) {
    return { error: "Room not found." };
  }

  redirect(`/room/${parsed.data}`);
}
