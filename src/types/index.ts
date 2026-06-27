export interface Room {
  id: string;
  room_code: string;
  created_at: string;
}

export interface FileRecord {
  id: string;
  room_id: string;
  filename: string;
  storage_path: string;
  size: number;
  mime_type: string;
  uploaded_at: string | null;
  expires_at: string | null;
  purge_at: string | null;
}

export interface Message {
  id: string;
  room_id: string;
  content: string;
  created_at: string;
  expires_at: string;
  purge_at: string | null;
}

export interface RoomData {
  room: Room;
  files: FileRecord[];
  messages: Message[];
}

export type SocketEventType =
  | "file-added"
  | "file-deleted"
  | "message-added"
  | "message-deleted"
  | "room-deleted"
  | "presence-updated";

export interface SocketNotifyPayload {
  event: SocketEventType;
  roomCode: string;
  data?: Record<string, unknown>;
}

export interface UploadUrlResponse {
  fileId: string;
  signedUrl: string;
  storagePath: string;
  token: string;
}

export interface PresenceData {
  count: number;
}
