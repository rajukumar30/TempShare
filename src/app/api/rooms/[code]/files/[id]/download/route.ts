import { NextResponse } from "next/server";
import { roomCodeSchema } from "@/lib/validators/room";
import { getSignedDownloadUrl } from "@/services/file.service";
import { getRoomByCode } from "@/services/room.service";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

interface RouteParams {
  params: Promise<{ code: string; id: string }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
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

    const supabase = getSupabaseAdmin();
    const { data: file, error } = await supabase
      .from("files")
      .select("*")
      .eq("id", id)
      .eq("room_id", room.id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!file || !file.expires_at) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    if (new Date(file.expires_at) <= new Date()) {
      return NextResponse.json({ error: "File expired" }, { status: 410 });
    }

    const signedUrl = await getSignedDownloadUrl(file.storage_path);
    return NextResponse.json({ url: signedUrl });
  } catch (error) {
    console.error("Download URL error:", error);
    return NextResponse.json(
      { error: "Failed to get download URL" },
      { status: 500 }
    );
  }
}
