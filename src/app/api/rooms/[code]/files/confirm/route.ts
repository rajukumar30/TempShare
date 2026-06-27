import { NextResponse } from "next/server";
import { confirmUploadSchema } from "@/lib/validators/file";
import { roomCodeSchema } from "@/lib/validators/room";
import { confirmUpload } from "@/services/file.service";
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
    const parsed = confirmUploadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid file ID" }, { status: 400 });
    }

    const file = await confirmUpload(room, parsed.data.fileId);

    await notifySocketServer({
      event: "file-added",
      roomCode: room.room_code,
      data: { file },
    });

    return NextResponse.json({ file });
  } catch (error) {
    console.error("Confirm upload error:", error);
    return NextResponse.json(
      { error: "Failed to confirm upload" },
      { status: 500 }
    );
  }
}
