import { NextResponse } from "next/server";
import { roomCodeSchema } from "@/lib/validators/room";
import { getRoomData } from "@/services/room.service";

interface RouteParams {
  params: Promise<{ code: string }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  try {
    const { code } = await params;
    const parsed = roomCodeSchema.safeParse(code);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid room code" }, { status: 400 });
    }

    const data = await getRoomData(parsed.data);

    if (!data) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Get room error:", error);
    return NextResponse.json(
      { error: "Failed to fetch room" },
      { status: 500 }
    );
  }
}
