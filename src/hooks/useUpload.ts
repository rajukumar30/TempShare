"use client";

import { useCallback, useState } from "react";
import {
  ALLOWED_MIME_TYPES,
  ENCRYPTED_STORAGE_MIME,
  MAX_FILE_SIZE,
} from "@/constants";
import { encryptFile, encryptFileMetadata } from "@/lib/crypto/e2ee";
import { toast } from "@/components/ui/sonner";

export interface UploadState {
  id: string;
  file: File;
  progress: number;
  status:
    | "pending"
    | "encrypting"
    | "uploading"
    | "confirming"
    | "done"
    | "error"
    | "cancelled";
  error?: string;
}

export function useUpload(
  roomCode: string,
  encryptionKey: CryptoKey,
  onComplete?: () => void
) {
  const [uploads, setUploads] = useState<UploadState[]>([]);

  const uploadFile = useCallback(
    async (file: File) => {
      const id = crypto.randomUUID();
      const abortController = new AbortController();

      setUploads((prev) => [
        ...prev,
        { id, file, progress: 0, status: "encrypting" },
      ]);

      try {
        const originalMime = file.type || "application/octet-stream";
        const [encryptedMeta, encryptedBlob] = await Promise.all([
          encryptFileMetadata(
            {
              name: file.name,
              type: originalMime,
              size: file.size,
            },
            encryptionKey
          ),
          encryptFile(file, encryptionKey),
        ]);

        setUploads((prev) =>
          prev.map((u) =>
            u.id === id ? { ...u, status: "uploading", progress: 25 } : u
          )
        );

        const urlRes = await fetch(`/api/rooms/${roomCode}/files/upload-url`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: encryptedMeta,
            size: encryptedBlob.size,
            mimeType: ENCRYPTED_STORAGE_MIME,
          }),
          signal: abortController.signal,
        });

        if (!urlRes.ok) {
          const err = await urlRes.json();
          throw new Error(err.error ?? "Failed to start upload");
        }

        const { fileId, signedUrl } = await urlRes.json();

        await fetch(signedUrl, {
          method: "PUT",
          headers: {
            "Content-Type": ENCRYPTED_STORAGE_MIME,
          },
          body: encryptedBlob,
          signal: abortController.signal,
        });

        await fetch(`/api/rooms/${roomCode}/files/confirm`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileId }),
        });

        setUploads((prev) =>
          prev.map((u) =>
            u.id === id ? { ...u, status: "done", progress: 100 } : u
          )
        );
        onComplete?.();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Upload failed";
        setUploads((prev) =>
          prev.map((u) =>
            u.id === id ? { ...u, status: "error", error: message } : u
          )
        );
        toast.error(message);
      }
    },
    [roomCode, encryptionKey, onComplete]
  );

  const validateAndUpload = useCallback(
    (files: File[]) => {
      for (const file of files) {
        if (file.size > MAX_FILE_SIZE) {
          toast.error("File too large", { description: file.name });
          continue;
        }
        const mimeType = file.type || "application/octet-stream";
        if (
          !ALLOWED_MIME_TYPES.includes(
            mimeType as (typeof ALLOWED_MIME_TYPES)[number]
          )
        ) {
          toast.error("Unsupported file type", { description: file.name });
          continue;
        }
        void uploadFile(file);
      }
    },
    [uploadFile]
  );

  return { uploads, validateAndUpload, setUploads };
}
