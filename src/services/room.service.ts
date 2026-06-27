import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { purgeExpiredContent } from "@/services/cleanup.service";
import { generateRoomCode } from "@/utils/room-code";
import type { Room, RoomData, FileRecord, Message } from "@/types";

const MAX_RETRIES = 10;

export async function createRoom(): Promise<Room> {
  const supabase = getSupabaseAdmin();

  for (let i = 0; i < MAX_RETRIES; i++) {
    const roomCode = generateRoomCode();
    const { data, error } = await supabase
      .from("rooms")
      .insert({ room_code: roomCode })
      .select("*")
      .single();

    if (!error && data) {
      return data as Room;
    }

    if (error?.code !== "23505") {
      throw new Error(error?.message ?? "Failed to create room");
    }
  }

  throw new Error("Failed to generate unique room code");
}

export async function getRoomByCode(code: string): Promise<Room | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("rooms")
    .select("*")
    .eq("room_code", code.toUpperCase())
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Room | null;
}

export async function getRoomData(code: string): Promise<RoomData | null> {
  await purgeExpiredContent();

  const room = await getRoomByCode(code);
  if (!room) return null;

  const supabase = getSupabaseAdmin();
  const now = new Date().toISOString();

  const [filesResult, messagesResult] = await Promise.all([
    supabase
      .from("files")
      .select("*")
      .eq("room_id", room.id)
      .not("expires_at", "is", null)
      .gt("expires_at", now)
      .order("uploaded_at", { ascending: false }),
    supabase
      .from("messages")
      .select("*")
      .eq("room_id", room.id)
      .gt("expires_at", now)
      .order("created_at", { ascending: false }),
  ]);

  if (filesResult.error) throw new Error(filesResult.error.message);
  if (messagesResult.error) throw new Error(messagesResult.error.message);

  return {
    room,
    files: (filesResult.data ?? []) as FileRecord[],
    messages: (messagesResult.data ?? []) as Message[],
  };
}

export async function deleteRoomIfEmpty(roomId: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const now = new Date().toISOString();

  const [filesCount, messagesCount] = await Promise.all([
    supabase
      .from("files")
      .select("id", { count: "exact", head: true })
      .eq("room_id", roomId)
      .or(`expires_at.is.null,expires_at.gt.${now}`),
    supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("room_id", roomId)
      .gt("expires_at", now),
  ]);

  const hasFiles = (filesCount.count ?? 0) > 0;
  const hasMessages = (messagesCount.count ?? 0) > 0;

  if (hasFiles || hasMessages) return false;

  const { error } = await supabase.from("rooms").delete().eq("id", roomId);
  if (error) throw new Error(error.message);

  return true;
}

export async function deleteRoomById(
  roomId: string
): Promise<string | null> {
  const supabase = getSupabaseAdmin();
  const { data: room } = await supabase
    .from("rooms")
    .select("room_code")
    .eq("id", roomId)
    .single();

  const { error } = await supabase.from("rooms").delete().eq("id", roomId);
  if (error) throw new Error(error.message);

  return room?.room_code ?? null;
}
