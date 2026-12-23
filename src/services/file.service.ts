import { addHours, addMinutes } from "date-fns";
import {
  DB_RETENTION_HOURS,
  ENCRYPTED_STORAGE_FILENAME,
  ENCRYPTED_STORAGE_MIME,
  STORAGE_BUCKET,
  USER_EXPIRY_MINUTES,
} from "@/constants";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { FileRecord } from "@/types";
import type { Room } from "@/types";

export async function createUploadUrl(
  room: Room,
  filename: string,
  size: number,
  mimeType: string
): Promise<{ file: FileRecord; signedUrl: string; token: string }> {
  const supabase = getSupabaseAdmin();
  const fileId = crypto.randomUUID();
  const isEncrypted =
    filename.startsWith("e2ee:v1:") || mimeType === ENCRYPTED_STORAGE_MIME;
  const storageObjectName = isEncrypted ? ENCRYPTED_STORAGE_FILENAME : filename;
  const storagePath = `${room.id}/${fileId}/${storageObjectName}`;

  const { data: file, error: insertError } = await supabase
    .from("files")
    .insert({
      id: fileId,
      room_id: room.id,
      filename,
      storage_path: storagePath,
      size,
      mime_type: isEncrypted ? ENCRYPTED_STORAGE_MIME : mimeType,
      uploaded_at: null,
      expires_at: null,
    })
    .select("*")
    .single();

  if (insertError || !file) {
    throw new Error(insertError?.message ?? "Failed to create file record");
  }

  const { data: signedData, error: signError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUploadUrl(storagePath);

  if (signError || !signedData) {
    await supabase.from("files").delete().eq("id", fileId);
    throw new Error(signError?.message ?? "Failed to create upload URL");
  }

  return {
    file: file as FileRecord,
    signedUrl: signedData.signedUrl,
    token: signedData.token,
  };
}

export async function confirmUpload(
  room: Room,
  fileId: string
): Promise<FileRecord> {
  const supabase = getSupabaseAdmin();

  const { data: existing, error: fetchError } = await supabase
    .from("files")
    .select("*")
    .eq("id", fileId)
    .eq("room_id", room.id)
    .maybeSingle();

  if (fetchError) throw new Error(fetchError.message);
  if (!existing) throw new Error("File not found");

  const { data: storageFiles } = await supabase.storage
    .from(STORAGE_BUCKET)
    .list(`${room.id}/${fileId}`);

  if (!storageFiles?.length) {
    throw new Error("Upload not found in storage");
  }

  const now = new Date();
  const expiresAt = addMinutes(now, USER_EXPIRY_MINUTES);
  const purgeAt = addHours(now, DB_RETENTION_HOURS);

  const { data: file, error: updateError } = await supabase
    .from("files")
    .update({
      uploaded_at: now.toISOString(),
      expires_at: expiresAt.toISOString(),
      purge_at: purgeAt.toISOString(),
    })
    .eq("id", fileId)
    .select("*")
    .single();

  if (updateError || !file) {
    throw new Error(updateError?.message ?? "Failed to confirm upload");
  }

  return file as FileRecord;
}

export async function deleteFile(
  room: Room,
  fileId: string
): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { data: file, error: fetchError } = await supabase
    .from("files")
    .select("*")
    .eq("id", fileId)
    .eq("room_id", room.id)
    .maybeSingle();

  if (fetchError) throw new Error(fetchError.message);
  if (!file) throw new Error("File not found");

  await supabase.storage.from(STORAGE_BUCKET).remove([file.storage_path]);
  const { error } = await supabase.from("files").delete().eq("id", fileId);
  if (error) throw new Error(error.message);
}

export async function getSignedDownloadUrl(
  storagePath: string
): Promise<string> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(storagePath, 3600);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? "Failed to create download URL");
  }

  return data.signedUrl;
}

export async function deleteStorageObject(storagePath: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
}
