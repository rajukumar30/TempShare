"use client";

import { useEffect, useState } from "react";
import {
  File,
  FileText,
  FileArchive,
  Download,
  Trash2,
} from "lucide-react";
import { PREVIEWABLE_MIME_PREFIXES } from "@/constants";
import { Button } from "@/components/ui/button";
import { CountdownBadge } from "@/components/ui/countdown-badge";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { FilePreview } from "@/components/room/file-preview";
import { formatFileSize } from "@/utils/format";
import type { FileRecord } from "@/types";

interface FileCardProps {
  file: FileRecord;
  roomCode: string;
  onExpire?: () => void;
  onDelete?: () => void;
}

function FileTypeIcon({ mimeType }: { mimeType: string }) {
  if (mimeType.startsWith("image/")) {
    return <FileText className="h-6 w-6 text-muted-foreground" />;
  }
  if (mimeType.includes("zip")) {
    return <FileArchive className="h-6 w-6 text-muted-foreground" />;
  }
  return <File className="h-6 w-6 text-muted-foreground" />;
}

export function FileCard({
  file,
  roomCode,
  onExpire,
  onDelete,
}: FileCardProps) {
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isPreviewable =
    file.mime_type.startsWith(PREVIEWABLE_MIME_PREFIXES.image) ||
    file.mime_type.startsWith(PREVIEWABLE_MIME_PREFIXES.video) ||
    file.mime_type.startsWith(PREVIEWABLE_MIME_PREFIXES.audio) ||
    file.mime_type === PREVIEWABLE_MIME_PREFIXES.pdf;

  useEffect(() => {
    if (!isPreviewable || !file.expires_at) return;

    fetch(`/api/rooms/${roomCode}/files/${file.id}/download`)
      .then((res) => res.json())
      .then((data) => {
        if (data.url) setDownloadUrl(data.url);
      })
      .catch(() => {});
  }, [file.id, file.expires_at, isPreviewable, roomCode]);

  async function handleDownload() {
    const res = await fetch(
      `/api/rooms/${roomCode}/files/${file.id}/download`
    );
    const data = await res.json();
    if (data.url) {
      window.open(data.url, "_blank");
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await fetch(`/api/rooms/${roomCode}/files/${file.id}`, {
        method: "DELETE",
      });
      onDelete?.();
    } finally {
      setDeleting(false);
      setShowDelete(false);
    }
  }

  if (!file.expires_at) return null;

  return (
    <>
      <article className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm transition-shadow hover:shadow-md">
        {isPreviewable && downloadUrl ? (
          <FilePreview
            mimeType={file.mime_type}
            url={downloadUrl}
            filename={file.filename}
          />
        ) : (
          <div className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
              <FileTypeIcon mimeType={file.mime_type} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{file.filename}</p>
              <p className="text-sm text-muted-foreground">
                {formatFileSize(file.size)}
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3">
          <div className="min-w-0 flex-1">
            {isPreviewable && (
              <p className="truncate text-sm font-medium">{file.filename}</p>
            )}
            <div className="mt-1 flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Expires in</span>
              <CountdownBadge
                expiresAt={file.expires_at}
                onExpire={onExpire}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownload}
              aria-label={`Download ${file.filename}`}
            >
              <Download className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDelete(true)}
              aria-label={`Delete ${file.filename}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </article>

      <ConfirmationDialog
        open={showDelete}
        title="Delete file?"
        description="This file will be removed for everyone in the room."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
        loading={deleting}
      />
    </>
  );
}
