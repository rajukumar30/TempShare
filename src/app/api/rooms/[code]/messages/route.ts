import { NextResponse } from "next/server";
import { createMessageSchema } from "@/lib/validators/message";
import { roomCodeSchema } from "@/lib/validators/room";
import { createMessage } from "@/services/message.service";
import { getRoomByCode } from "@/services/room.service";
import { notifySocketServer } from "@/lib/socket/notify";

interface RouteParams {
  params: Promise<{ code: string }>;
}

export async function POST(request: Request, { params }: RouteParams) {
  try {
    const { code } = await params;
    const parsedCode = roomCodeSchema.safeParse(code);

    if (!parsedCode.success) {
      return NextResponse.json({ error: "Invalid room code" }, { status: 400 });
    }

    const room = await getRoomByCode(parsedCode.data);
    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = createMessageSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid message" },
        { status: 400 }
      );
    }

    const message = await createMessage(room, parsed.data.content);

    await notifySocketServer({
      event: "message-added",
      roomCode: room.room_code,
      data: { message },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    console.error("Create message error:", error);
    return NextResponse.json(
      { error: "Failed to create message" },
      { status: 500 }
    );
  }
}
