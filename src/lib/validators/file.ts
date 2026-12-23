import { z } from "zod";
import {
  ALLOWED_MIME_TYPES,
  MAX_ENCRYPTED_FILE_SIZE,
  MAX_ENCRYPTED_METADATA_LENGTH,
} from "@/constants";

const allowedMimeSet = new Set<string>(ALLOWED_MIME_TYPES);

export const uploadUrlSchema = z.object({
  filename: z.string().min(1).max(MAX_ENCRYPTED_METADATA_LENGTH),
  size: z.number().int().positive().max(MAX_ENCRYPTED_FILE_SIZE),
  mimeType: z
    .string()
    .refine((val) => allowedMimeSet.has(val), "Unsupported file type"),
});

export const confirmUploadSchema = z.object({
  fileId: z.string().uuid(),
});

export const fileIdSchema = z.object({
  fileId: z.string().uuid(),
});
