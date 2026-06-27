export const APP_NAME = "TempShare";
export const APP_TAGLINE =
  "Free document share online — upload and share files instantly. No login required.";

export const ROOM_CODE_LENGTH = 6;
export const ROOM_CODE_CHARSET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_REGEX = /^[A-HJ-NP-Z2-9]{6}$/;

export const EXPIRY_HOURS = 24;
export const EXPIRY_MINUTES = EXPIRY_HOURS * 60;
export const EXPIRY_LABEL = "24 hours";
export const MAX_FILE_SIZE = 200 * 1024 * 1024; // 200 MB
export const MAX_MESSAGE_LENGTH = 10000;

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
] as const;

export const PREVIEWABLE_MIME_PREFIXES = {
  image: "image/",
  video: "video/",
  audio: "audio/",
  pdf: "application/pdf",
} as const;
