"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Lock, RotateCcw, Upload, X } from "lucide-react";
import {
  ALLOWED_MIME_TYPES,
  ENCRYPTED_STORAGE_MIME,
  MAX_FILE_SIZE,
} from "@/constants";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { toast } from "@/components/ui/sonner";
import { encryptFile, encryptFileMetadata } from "@/lib/crypto/e2ee";
import { cn } from "@/utils/cn";
import { formatFileSize } from "@/utils/format";

interface UploadItem {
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
  abortController?: AbortController;
}

interface UploadBoxProps {
  roomCode: string;
  encryptionKey: CryptoKey;
  onUploadComplete: () => void;
}

export function UploadBox({
  roomCode,
  encryptionKey,
  onUploadComplete,
}: UploadBoxProps) {
  const [uploads, setUploads] = useState<UploadItem[]>([]);

  const uploadFile = useCallback(
    async (item: UploadItem) => {
      const { file } = item;
      const abortController = new AbortController();

      setUploads((prev) =>
        prev.map((u) =>
          u.id === item.id
            ? { ...u, status: "encrypting", abortController, progress: 0 }
            : u
        )
      );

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
          encryptFile(file, encryptionKey, (pct) => {
            setUploads((prev) =>
              prev.map((u) =>
                u.id === item.id
                  ? { ...u, progress: Math.round(pct * 0.25) }
                  : u
              )
            );
          }),
        ]);

        if (abortController.signal.aborted) {
          throw new Error("Cancelled");
        }

        setUploads((prev) =>
          prev.map((u) =>
            u.id === item.id ? { ...u, status: "uploading", progress: 25 } : u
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

        const { fileId, signedUrl, token } = await urlRes.json();

        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          abortController.signal.addEventListener("abort", () => xhr.abort());

          xhr.upload.addEventListener("progress", (e) => {
            if (e.lengthComputable) {
              const progress = 25 + Math.round((e.loaded / e.total) * 65);
              setUploads((prev) =>
                prev.map((u) => (u.id === item.id ? { ...u, progress } : u))
              );
            }
          });

          xhr.addEventListener("load", () => {
            if (xhr.status >= 200 && xhr.status < 300) resolve();
            else reject(new Error("Upload failed"));
          });
          xhr.addEventListener("error", () => reject(new Error("Upload failed")));
          xhr.addEventListener("abort", () => reject(new Error("Cancelled")));

          xhr.open("PUT", signedUrl);
          xhr.setRequestHeader("Content-Type", ENCRYPTED_STORAGE_MIME);
          if (token) xhr.setRequestHeader("x-upsert", "true");
          xhr.send(encryptedBlob);
        });

        setUploads((prev) =>
          prev.map((u) =>
            u.id === item.id ? { ...u, status: "confirming", progress: 95 } : u
          )
        );

        const confirmRes = await fetch(
          `/api/rooms/${roomCode}/files/confirm`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fileId }),
            signal: abortController.signal,
          }
        );

        if (!confirmRes.ok) {
          throw new Error("Failed to confirm upload");
        }

        setUploads((prev) =>
          prev.map((u) =>
            u.id === item.id ? { ...u, status: "done", progress: 100 } : u
          )
        );

        toast.success(`${file.name} uploaded securely`);
        onUploadComplete();

        setTimeout(() => {
          setUploads((prev) => prev.filter((u) => u.id !== item.id));
        }, 2000);
      } catch (error) {
        if (
          error instanceof Error &&
          (error.message === "Cancelled" || error.name === "AbortError")
        ) {
          setUploads((prev) =>
            prev.map((u) =>
              u.id === item.id ? { ...u, status: "cancelled" } : u
            )
          );
          return;
        }

        const message =
          error instanceof Error ? error.message : "Upload failed";
        setUploads((prev) =>
          prev.map((u) =>
            u.id === item.id ? { ...u, status: "error", error: message } : u
          )
        );
        toast.error(message);
      }
    },
    [roomCode, encryptionKey, onUploadComplete]
  );

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      for (const file of acceptedFiles) {
        if (file.size > MAX_FILE_SIZE) {
          toast.error("File too large", {
            description: `${file.name} exceeds 200 MB limit`,
          });
          continue;
        }

        const mimeType = file.type || "application/octet-stream";
        if (
          !ALLOWED_MIME_TYPES.includes(
            mimeType as (typeof ALLOWED_MIME_TYPES)[number]
          )
        ) {
          toast.error("Unsupported file type", {
            description: file.name,
          });
          continue;
        }

        const item: UploadItem = {
          id: crypto.randomUUID(),
          file,
          progress: 0,
          status: "pending",
        };

        setUploads((prev) => [...prev, item]);
        void uploadFile(item);
      }
    },
    [uploadFile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: true,
  });

  function cancelUpload(id: string) {
    setUploads((prev) => {
      const item = prev.find((u) => u.id === id);
      item?.abortController?.abort();
      return prev.filter((u) => u.id !== id);
    });
  }

  function retryUpload(id: string) {
    const item = uploads.find((u) => u.id === id);
    if (!item) return;
    setUploads((prev) =>
      prev.map((u) =>
        u.id === id ? { ...u, status: "pending", error: undefined, progress: 0 } : u
      )
    );
    void uploadFile(item);
  }

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-muted/30 px-6 py-12 transition-all hover:border-foreground/30 hover:bg-muted/50",
          isDragActive && "border-foreground bg-muted/60 scale-[1.01]"
        )}
      >
        <input {...getInputProps()} aria-label="Upload files" />
        <Upload className="mb-4 h-10 w-10 text-muted-foreground" />
        <p className="text-center font-medium">
          {isDragActive ? "Drop files here" : "Drag & drop files here"}
        </p>
        <p className="mt-1 flex items-center justify-center gap-1.5 text-center text-sm text-muted-foreground">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Encrypted locally with AES-256-GCM before upload · up to 200 MB each
        </p>
      </div>

      {uploads.length > 0 && (
        <ul className="space-y-3" aria-label="Upload progress">
          {uploads.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-border bg-background p-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatFileSize(item.file.size)}
                    {item.status === "encrypting" && " · Encrypting in browser…"}
                    {item.status === "uploading" && " · Uploading encrypted blob…"}
                    {item.status === "confirming" && " · Finalizing…"}
                  </p>
                </div>
                <div className="flex gap-2">
                  {item.status === "error" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => retryUpload(item.id)}
                      aria-label="Retry upload"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  )}
                  {(item.status === "encrypting" ||
                    item.status === "uploading" ||
                    item.status === "confirming" ||
                    item.status === "pending") && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => cancelUpload(item.id)}
                      aria-label="Cancel upload"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
              {(item.status === "encrypting" ||
                item.status === "uploading" ||
                item.status === "confirming") && (
                <ProgressBar value={item.progress} className="mt-3" />
              )}
              {item.status === "error" && (
                <p className="mt-2 text-xs text-destructive">{item.error}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
