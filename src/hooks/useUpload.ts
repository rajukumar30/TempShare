"use client";

import { useCallback, useState } from "react";
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from "@/constants";
import { toast } from "@/components/ui/sonner";

export interface UploadState {
  id: string;
  file: File;
  progress: number;
  status: "pending" | "uploading" | "confirming" | "done" | "error" | "cancelled";
  error?: string;
}

export function useUpload(roomCode: string, onComplete?: () => void) {
  const [uploads, setUploads] = useState<UploadState[]>([]);

  const uploadFile = useCallback(
    async (file: File) => {
      const id = crypto.randomUUID();
      const abortController = new AbortController();

      setUploads((prev) => [
        ...prev,
        { id, file, progress: 0, status: "uploading" },
      ]);

      try {
        const urlRes = await fetch(`/api/rooms/${roomCode}/files/upload-url`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: file.name,
            size: file.size,
            mimeType: file.type || "application/octet-stream",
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
            "Content-Type": file.type || "application/octet-stream",
          },
          body: file,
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
    [roomCode, onComplete]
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
        uploadFile(file);
      }
    },
    [uploadFile]
  );

  return { uploads, validateAndUpload, setUploads };
}
