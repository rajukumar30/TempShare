import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/constants";
import { createRoom } from "@/services/room.service";
import { checkRateLimit } from "@/services/rate-limit.service";
import { getClientIp, hashIp } from "@/utils/ip-hash";

export async function POST(request: Request) {
  try {
    const ip = hashIp(getClientIp(request));
    const { allowed } = await checkRateLimit(
      ip,
      "create_room",
      RATE_LIMITS.createRoom
    );

    if (!allowed) {
      return NextResponse.json(
        { error: "Too many rooms created. Please try again later." },
        { status: 429 }
      );
    }

    const room = await createRoom();
    return NextResponse.json({ room }, { status: 201 });
  } catch (error) {
    console.error("Create room error:", error);
    return NextResponse.json(
      { error: "Failed to create room" },
      { status: 500 }
    );
  }
}
