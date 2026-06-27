import { NextResponse } from "next/server";
import { roomCodeSchema } from "@/lib/validators/room";
import { deleteFile } from "@/services/file.service";
import { getRoomByCode, deleteRoomIfEmpty } from "@/services/room.service";
import { notifySocketServer } from "@/lib/socket/notify";

interface RouteParams {
  params: Promise<{ code: string; id: string }>;
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    const { code, id } = await params;
    const parsedCode = roomCodeSchema.safeParse(code);

    if (!parsedCode.success) {
      return NextResponse.json({ error: "Invalid room code" }, { status: 400 });
    }

    const room = await getRoomByCode(parsedCode.data);
    if (!room) {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    await deleteFile(room, id);

    await notifySocketServer({
      event: "file-deleted",
      roomCode: room.room_code,
      data: { fileId: id },
    });

    const deleted = await deleteRoomIfEmpty(room.id);
    if (deleted) {
      await notifySocketServer({
        event: "room-deleted",
        roomCode: room.room_code,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete file error:", error);
    return NextResponse.json(
      { error: "Failed to delete file" },
      { status: 500 }
    );
  }
}
