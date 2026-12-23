"use client";

import { FileCard } from "@/components/room/file-card";
import { Skeleton } from "@/components/ui/skeleton";
import type { FileRecord } from "@/types";

interface FileListProps {
  files: FileRecord[];
  roomCode: string;
  encryptionKey: CryptoKey;
  loading?: boolean;
  onFileExpire?: (fileId: string) => void;
  onFileDelete?: () => void;
}

export function FileList({
  files,
  roomCode,
  encryptionKey,
  loading,
  onFileExpire,
  onFileDelete,
}: FileListProps) {
  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {[1, 2].map((i) => (
          <Skeleton key={i} className="h-48 w-full" />
        ))}
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
        No files shared yet. Upload something to get started.
      </p>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {files.map((file) => (
        <FileCard
          key={file.id}
          file={file}
          roomCode={roomCode}
          encryptionKey={encryptionKey}
          onExpire={() => onFileExpire?.(file.id)}
          onDelete={onFileDelete}
        />
      ))}
    </div>
  );
}
