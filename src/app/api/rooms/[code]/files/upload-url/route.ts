import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/constants";
import { uploadUrlSchema } from "@/lib/validators/file";
import { roomCodeSchema } from "@/lib/validators/room";
import { createUploadUrl } from "@/services/file.service";
import { getRoomByCode } from "@/services/room.service";
import { checkRateLimit } from "@/services/rate-limit.service";
import { getClientIp, hashIp } from "@/utils/ip-hash";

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

    const ip = hashIp(getClientIp(request));
    const { allowed } = await checkRateLimit(
      ip,
      "upload",
      RATE_LIMITS.upload
    );

    if (!allowed) {
      return NextResponse.json(
        { error: "Upload limit reached. Please try again later." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = uploadUrlSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid upload data" },
        { status: 400 }
      );
    }

    const { filename, size, mimeType } = parsed.data;
    const { file, signedUrl, token } = await createUploadUrl(
      room,
      filename,
      size,
      mimeType
    );

    return NextResponse.json({
      fileId: file.id,
      signedUrl,
      token,
      storagePath: file.storage_path,
    });
  } catch (error) {
    console.error("Upload URL error:", error);
    return NextResponse.json(
      { error: "Failed to create upload URL" },
      { status: 500 }
    );
  }
}
