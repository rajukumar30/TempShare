import { NextResponse } from "next/server";
import { runCleanup } from "@/services/cleanup.service";
import { cleanupOldRateLimits } from "@/services/rate-limit.service";
import { notifySocketServer } from "@/lib/socket/notify";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    return NextResponse.json(
      { error: "Cron not configured" },
      { status: 500 }
    );
  }

  const token = authHeader?.replace("Bearer ", "");
  if (token !== cronSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runCleanup();
    await cleanupOldRateLimits();

    for (const { roomCode, fileId } of result.fileEvents) {
      await notifySocketServer({
        event: "file-deleted",
        roomCode,
        data: { fileId },
      });
    }

    for (const { roomCode, messageId } of result.messageEvents) {
      await notifySocketServer({
        event: "message-deleted",
        roomCode,
        data: { messageId },
      });
    }

    for (const roomCode of result.deletedRoomCodes) {
      await notifySocketServer({
        event: "room-deleted",
        roomCode,
      });
    }

    return NextResponse.json({
      success: true,
      deletedFileIds: result.deletedFileIds,
      deletedMessageIds: result.deletedMessageIds,
      deletedRoomCodes: result.deletedRoomCodes,
    });
  } catch (error) {
    console.error("Cleanup error:", error);
    return NextResponse.json({ error: "Cleanup failed" }, { status: 500 });
  }
}
