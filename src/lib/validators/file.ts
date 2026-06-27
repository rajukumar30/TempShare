import { z } from "zod";
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from "@/constants";

const allowedMimeSet = new Set<string>(ALLOWED_MIME_TYPES);

export const uploadUrlSchema = z.object({
  filename: z.string().min(1).max(255),
  size: z.number().int().positive().max(MAX_FILE_SIZE),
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
