"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, X, RotateCcw } from "lucide-react";
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from "@/constants";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { toast } from "@/components/ui/sonner";
import { cn } from "@/utils/cn";
import { formatFileSize } from "@/utils/format";

interface UploadItem {
  id: string;
  file: File;
  progress: number;
  status: "pending" | "uploading" | "confirming" | "done" | "error" | "cancelled";
  error?: string;
  abortController?: AbortController;
}

interface UploadBoxProps {
  roomCode: string;
  onUploadComplete: () => void;
}

export function UploadBox({ roomCode, onUploadComplete }: UploadBoxProps) {
  const [uploads, setUploads] = useState<UploadItem[]>([]);

  const uploadFile = useCallback(
    async (item: UploadItem) => {
      const { file } = item;
      const abortController = new AbortController();

      setUploads((prev) =>
        prev.map((u) =>
          u.id === item.id
            ? { ...u, status: "uploading", abortController, progress: 0 }
            : u
        )
      );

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

        const { fileId, signedUrl, token } = await urlRes.json();

        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          abortController.signal.addEventListener("abort", () => xhr.abort());

          xhr.upload.addEventListener("progress", (e) => {
            if (e.lengthComputable) {
              const progress = Math.round((e.loaded / e.total) * 90);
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
          xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
          if (token) xhr.setRequestHeader("x-upsert", "true");
          xhr.send(file);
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

        toast.success(`${file.name} uploaded`);
        onUploadComplete();

        setTimeout(() => {
          setUploads((prev) => prev.filter((u) => u.id !== item.id));
        }, 2000);
      } catch (error) {
        if (error instanceof Error && error.message === "Cancelled") {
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
    [roomCode, onUploadComplete]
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
        uploadFile(item);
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
    uploadFile(item);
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
        <p className="mt-1 text-center text-sm text-muted-foreground">
          or click to browse · up to 200 MB each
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
                  {(item.status === "uploading" ||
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
              {(item.status === "uploading" || item.status === "confirming") && (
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
