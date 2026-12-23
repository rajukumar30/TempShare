export const APP_NAME = "TempShare";
export const APP_TAGLINE =
  "Free document share online — upload and share files instantly. No login required.";

export const ROOM_CODE_LENGTH = 6;
export const ROOM_CODE_CHARSET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_REGEX = /^[A-HJ-NP-Z2-9]{6}$/;

/** When users can no longer see or download content. */
export const USER_EXPIRY_MINUTES = 10;
export const EXPIRY_LABEL = "10 minutes";

/** When content is removed from the database and storage. */
export const DB_RETENTION_HOURS = 24;
export const DB_RETENTION_LABEL = "24 hours";
export const MAX_FILE_SIZE = 200 * 1024 * 1024; // 200 MB
/** Extra headroom for TSE1 header + per-chunk AES-256-GCM authentication tags. */
export const MAX_ENCRYPTED_FILE_SIZE = MAX_FILE_SIZE + 64 * 1024;
export const MAX_MESSAGE_LENGTH = 10000;
/** Base64url AES-256-GCM envelope size ceiling for encrypted messages (supports 4-byte UTF-8). */
export const MAX_ENCRYPTED_MESSAGE_LENGTH = 60000;
/** Max encrypted filename metadata envelope length (supports long UTF-8 filenames). */
export const MAX_ENCRYPTED_METADATA_LENGTH = 2048;
/** Max original file size to auto-download & decrypt for inline preview (25 MB). */
export const MAX_AUTO_PREVIEW_SIZE = 25 * 1024 * 1024;

export const ENCRYPTED_STORAGE_MIME = "application/octet-stream";
export const ENCRYPTED_STORAGE_FILENAME = "blob.enc";

export const STORAGE_BUCKET = "temp-share-files";

export const RATE_LIMITS = {
  createRoom: { limit: 5, windowMs: 60 * 60 * 1000 },
  upload: { limit: 20, windowMs: 60 * 60 * 1000 },
} as const;

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/svg+xml",
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
  "text/plain",
  "text/markdown",
  "audio/mpeg",
  "audio/wav",
  "audio/ogg",
  "audio/webm",
  "audio/mp4",
  "application/octet-stream",
] as const;

export const PREVIEWABLE_MIME_PREFIXES = {
  image: "image/",
  video: "video/",
  audio: "audio/",
  pdf: "application/pdf",
} as const;
