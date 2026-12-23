"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Download,
  File,
  FileArchive,
  FileText,
  Loader2,
  Lock,
  Trash2,
} from "lucide-react";
import {
  MAX_AUTO_PREVIEW_SIZE,
  PREVIEWABLE_MIME_PREFIXES,
} from "@/constants";
import { Button } from "@/components/ui/button";
import { CountdownBadge } from "@/components/ui/countdown-badge";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { FilePreview } from "@/components/room/file-preview";
import { toast } from "@/components/ui/sonner";
import {
  decryptFileBuffer,
  decryptFileMetadata,
  hasEncryptedFileHeader,
  isEncryptedEnvelope,
  type EncryptedFileMetadata,
} from "@/lib/crypto/e2ee";
import { formatFileSize } from "@/utils/format";
import type { FileRecord } from "@/types";

interface FileCardProps {
  file: FileRecord;
  roomCode: string;
  encryptionKey: CryptoKey;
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
  encryptionKey,
  onExpire,
  onDelete,
}: FileCardProps) {
  const isEncryptedRecord = isEncryptedEnvelope(file.filename);
  const [decryptedState, setDecryptedState] = useState<{
    source: string;
    key: CryptoKey;
    metadata: EncryptedFileMetadata | null;
    error: string | null;
  } | null>(null);
  const [previewState, setPreviewState] = useState<{
    fileId: string;
    key: CryptoKey;
    url: string;
  } | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, [file.id, encryptionKey]);

  useEffect(() => {
    if (!isEncryptedRecord) return;

    let active = true;

    decryptFileMetadata(file.filename, encryptionKey)
      .then((decrypted) => {
        if (!active) return;
        setDecryptedState({
          source: file.filename,
          key: encryptionKey,
          metadata: decrypted,
          error: null,
        });
      })
      .catch(() => {
        if (!active) return;
        setDecryptedState({
          source: file.filename,
          key: encryptionKey,
          metadata: null,
          error: "Unable to decrypt — wrong key or corrupted metadata.",
        });
      });

    return () => {
      active = false;
    };
  }, [file.filename, encryptionKey, isEncryptedRecord]);

  const currentDecrypted =
    isEncryptedRecord &&
    decryptedState?.source === file.filename &&
    decryptedState?.key === encryptionKey
      ? decryptedState
      : null;

  const metadata = useMemo<EncryptedFileMetadata | null>(() => {
    if (isEncryptedRecord) {
      return currentDecrypted?.metadata ?? null;
    }
    return {
      name: file.filename,
      type: file.mime_type,
      size: file.size,
    };
  }, [
    isEncryptedRecord,
    currentDecrypted,
    file.filename,
    file.mime_type,
    file.size,
  ]);

  const decryptError = currentDecrypted?.error ?? previewError;
  const previewUrl =
    previewState?.fileId === file.id && previewState?.key === encryptionKey
      ? previewState.url
      : null;

  const fetchDecryptedObjectUrl = useCallback(
    async (targetMeta: EncryptedFileMetadata): Promise<string> => {
      if (objectUrlRef.current) {
        return objectUrlRef.current;
      }

      const res = await fetch(`/api/rooms/${roomCode}/files/${file.id}/download`);
      if (!res.ok) {
        throw new Error("Failed to get download URL");
      }
      const data = (await res.json()) as { url?: string };
      if (!data.url) {
        throw new Error("Download URL unavailable");
      }

      if (!isEncryptedRecord) {
        return data.url;
      }

      const blobRes = await fetch(data.url);
      if (!blobRes.ok) {
        throw new Error("Failed to download encrypted file");
      }

      const encryptedBuffer = await blobRes.arrayBuffer();
      if (!hasEncryptedFileHeader(encryptedBuffer)) {
        throw new Error("File is missing valid TSE1 encryption header");
      }

      const decryptedBlob = await decryptFileBuffer(
        encryptedBuffer,
        encryptionKey,
        targetMeta.type
      );

      const url = URL.createObjectURL(decryptedBlob);
      objectUrlRef.current = url;
      return url;
    },
    [roomCode, file.id, encryptionKey, isEncryptedRecord]
  );

  const isPreviewable = metadata
    ? metadata.type.startsWith(PREVIEWABLE_MIME_PREFIXES.image) ||
      metadata.type.startsWith(PREVIEWABLE_MIME_PREFIXES.video) ||
      metadata.type.startsWith(PREVIEWABLE_MIME_PREFIXES.audio) ||
      metadata.type === PREVIEWABLE_MIME_PREFIXES.pdf
    : false;

  useEffect(() => {
    if (!metadata || !isPreviewable || !file.expires_at) return;
    if (isEncryptedRecord && metadata.size > MAX_AUTO_PREVIEW_SIZE) return;

    let active = true;
    fetchDecryptedObjectUrl(metadata)
      .then((url) => {
        if (active) {
          setPreviewState({ fileId: file.id, key: encryptionKey, url });
          setPreviewError(null);
        }
      })
      .catch(() => {
        if (active && isEncryptedRecord) {
          setPreviewError("Failed to decrypt file preview.");
        }
      });

    return () => {
      active = false;
    };
  }, [
    file.id,
    metadata,
    isPreviewable,
    file.expires_at,
    encryptionKey,
    isEncryptedRecord,
    fetchDecryptedObjectUrl,
  ]);

  async function handleDownload() {
    if (!metadata) return;
    setDownloading(true);
    try {
      const url = await fetchDecryptedObjectUrl(metadata);
      if (isEncryptedRecord) {
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = metadata.name;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      } else {
        window.open(url, "_blank");
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to decrypt file"
      );
    } finally {
      setDownloading(false);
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

  const displayName = metadata?.name ?? "Encrypted file";
  const displaySize = metadata?.size ?? file.size;
  const displayMime = metadata?.type ?? "application/octet-stream";

  return (
    <>
      <article className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm transition-shadow hover:shadow-md">
        {decryptError ? (
          <div className="flex items-center gap-3 p-5 text-sm text-destructive">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>{decryptError}</span>
          </div>
        ) : isPreviewable && previewUrl ? (
          <FilePreview
            mimeType={displayMime}
            url={previewUrl}
            filename={displayName}
          />
        ) : (
          <div className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
              <FileTypeIcon mimeType={displayMime} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{displayName}</p>
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                {formatFileSize(displaySize)}
                {isEncryptedRecord && (
                  <Lock className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-label="End-to-end encrypted" />
                )}
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3">
          <div className="min-w-0 flex-1">
            {isPreviewable && metadata && !decryptError && (
              <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                <span className="truncate">{displayName}</span>
                {isEncryptedRecord && (
                  <Lock className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="End-to-end encrypted" />
                )}
              </p>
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
              disabled={!metadata || downloading || Boolean(decryptError)}
              aria-label={`Download ${displayName}`}
            >
              {downloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDelete(true)}
              aria-label={`Delete ${displayName}`}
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
