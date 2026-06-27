import type { FileRecord, Message } from "@/types";

export interface CleanupResult {
  deletedFileIds: string[];
  deletedMessageIds: string[];
  deletedRoomCodes: string[];
  fileEvents: Array<{ roomCode: string; fileId: string }>;
  messageEvents: Array<{ roomCode: string; messageId: string }>;
}

async function loadCleanupDeps() {
  const { getSupabaseAdmin } = await import("@/lib/supabase/admin");
  const { deleteStorageObject } = await import("@/services/file.service");
  const { deleteRoomById } = await import("@/services/room.service");
  return { getSupabaseAdmin, deleteStorageObject, deleteRoomById };
}

/** Removes expired files/messages from DB and storage. Safe to call on room loads. */
export async function purgeExpiredContent(): Promise<CleanupResult> {
  const { getSupabaseAdmin, deleteStorageObject, deleteRoomById } =
    await loadCleanupDeps();

  const supabase = getSupabaseAdmin();
  const now = new Date().toISOString();
  const staleCutoff = new Date(Date.now() - 30 * 60 * 1000).toISOString();

  const result: CleanupResult = {
    deletedFileIds: [],
    deletedMessageIds: [],
    deletedRoomCodes: [],
    fileEvents: [],
    messageEvents: [],
  };

  const { data: expiredByTime, error: expiredError } = await supabase
    .from("files")
    .select("*, rooms(room_code)")
    .not("expires_at", "is", null)
    .lte("expires_at", now);

  if (expiredError) throw new Error(expiredError.message);

  const { data: staleUploads, error: staleError } = await supabase
    .from("files")
    .select("*, rooms(room_code)")
    .is("uploaded_at", null)
    .lte("created_at", staleCutoff);

  if (staleError) throw new Error(staleError.message);

  const filesToDelete = [
    ...((expiredByTime ?? []) as Array<
      FileRecord & { rooms: { room_code: string } | null }
    >),
    ...((staleUploads ?? []) as Array<
      FileRecord & { rooms: { room_code: string } | null }
    >),
  ];

  const seenFileIds = new Set<string>();
  for (const file of filesToDelete) {
    if (seenFileIds.has(file.id)) continue;
    seenFileIds.add(file.id);

    try {
      if (file.storage_path) {
        await deleteStorageObject(file.storage_path);
      }
      await supabase.from("files").delete().eq("id", file.id);
      result.deletedFileIds.push(file.id);
      if (file.rooms?.room_code) {
        result.fileEvents.push({
          roomCode: file.rooms.room_code,
          fileId: file.id,
        });
      }
    } catch (error) {
      console.error(`Failed to cleanup file ${file.id}:`, error);
    }
  }

  const { data: expiredMessages, error: messagesError } = await supabase
    .from("messages")
    .select("*, rooms(room_code)")
    .lte("expires_at", now);

  if (messagesError) throw new Error(messagesError.message);

  for (const message of (expiredMessages ?? []) as Array<
    Message & { rooms: { room_code: string } | null }
  >) {
    const { error } = await supabase
      .from("messages")
      .delete()
      .eq("id", message.id);
    if (!error) {
      result.deletedMessageIds.push(message.id);
      if (message.rooms?.room_code) {
        result.messageEvents.push({
          roomCode: message.rooms.room_code,
          messageId: message.id,
        });
      }
    }
  }

  const affectedRoomIds = new Set<string>();
  for (const file of filesToDelete) {
    affectedRoomIds.add(file.room_id);
  }
  for (const message of expiredMessages ?? []) {
    affectedRoomIds.add((message as Message).room_id);
  }

  for (const roomId of affectedRoomIds) {
    const { count: fileCount } = await supabase
      .from("files")
      .select("id", { count: "exact", head: true })
      .eq("room_id", roomId)
      .or(`expires_at.is.null,expires_at.gt.${now}`);

    const { count: messageCount } = await supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .eq("room_id", roomId)
      .gt("expires_at", now);

    if ((fileCount ?? 0) === 0 && (messageCount ?? 0) === 0) {
      const roomCode = await deleteRoomById(roomId);
      if (roomCode) {
        result.deletedRoomCodes.push(roomCode);
      }
    }
  }

  return result;
}

export async function runCleanup(): Promise<CleanupResult> {
  return purgeExpiredContent();
}
