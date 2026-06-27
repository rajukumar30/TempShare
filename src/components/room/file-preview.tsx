"use client";

interface FilePreviewProps {
  mimeType: string;
  url: string;
  filename: string;
}

export function FilePreview({ mimeType, url, filename }: FilePreviewProps) {
  if (mimeType.startsWith("image/")) {
    return (
      <div className="relative aspect-video max-h-64 w-full overflow-hidden bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={filename}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  if (mimeType.startsWith("video/")) {
    return (
      <div className="aspect-video max-h-64 w-full overflow-hidden bg-black">
        <video
          src={url}
          controls
          className="h-full w-full"
          aria-label={filename}
        />
      </div>
    );
  }

  if (mimeType.startsWith("audio/")) {
    return (
      <div className="p-5">
        <audio src={url} controls className="w-full" aria-label={filename} />
      </div>
    );
  }

  if (mimeType === "application/pdf") {
    return (
      <div className="h-64 w-full overflow-hidden bg-muted">
        <iframe
          src={url}
          title={filename}
          className="h-full w-full border-0"
        />
      </div>
    );
  }

  return null;
}
