import { addHours, addMinutes } from "date-fns";
import { DB_RETENTION_HOURS, USER_EXPIRY_MINUTES } from "@/constants";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { Message } from "@/types";
import type { Room } from "@/types";

export async function createMessage(
  room: Room,
  content: string
): Promise<Message> {
  const supabase = getSupabaseAdmin();
  const now = new Date();
  const expiresAt = addMinutes(now, USER_EXPIRY_MINUTES);
  const purgeAt = addHours(now, DB_RETENTION_HOURS);

  const { data, error } = await supabase
    .from("messages")
    .insert({
      room_id: room.id,
      content,
      expires_at: expiresAt.toISOString(),
      purge_at: purgeAt.toISOString(),
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create message");
  }

  return data as Message;
}

export async function deleteMessage(
  room: Room,
  messageId: string
): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("messages")
    .delete()
    .eq("id", messageId)
    .eq("room_id", room.id);

  if (error) throw new Error(error.message);
}

export async function getMessagesByRoom(roomId: string): Promise<Message[]> {
  const supabase = getSupabaseAdmin();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("room_id", roomId)
    .gt("expires_at", now)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Message[];
}
