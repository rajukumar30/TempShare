"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useRoom } from "@/hooks/useRoom";
import { useSocket } from "@/hooks/useSocket";
import { RoomHeader } from "@/components/room/room-header";
import { KeyMissingCard } from "@/components/room/key-missing-card";
import { FileList } from "@/components/room/file-list";
import { TextShare } from "@/components/room/text-share";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/sonner";
import { extractKeyFromInput, importRoomKey } from "@/lib/crypto/e2ee";
import { loadRoomKey, saveRoomKey } from "@/lib/crypto/key-storage";
import type { FileRecord, Message } from "@/types";

const UploadBox = dynamic(
  () =>
    import("@/components/room/upload-box").then((mod) => mod.UploadBox),
  {
    loading: () => <Skeleton className="h-48 w-full" />,
    ssr: false,
  }
);

interface RoomClientProps {
  roomCode: string;
}

export function RoomClient({ roomCode }: RoomClientProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isLoading, refetch } = useRoom(roomCode);

  const [keyString, setKeyString] = useState<string | null>(null);
  const [encryptionKey, setEncryptionKey] = useState<CryptoKey | null>(null);
  const [keyReady, setKeyReady] = useState(false);

  const applyKeyString = useCallback(
    async (candidate: string) => {
      try {
        const imported = await importRoomKey(candidate);
        saveRoomKey(roomCode, candidate);
        setKeyString(candidate);
        setEncryptionKey(imported);
        if (typeof window !== "undefined") {
          const desiredHash = `#key=${encodeURIComponent(candidate)}`;
          if (window.location.hash !== desiredHash) {
            window.history.replaceState(
              null,
              "",
              `${window.location.pathname}${window.location.search}${desiredHash}`
            );
          }
        }
      } catch {
        setKeyString(null);
        setEncryptionKey(null);
        toast.error("Invalid decryption key");
      } finally {
        setKeyReady(true);
      }
    },
    [roomCode]
  );

  useEffect(() => {
    let active = true;

    async function hydrateKey() {
      const initial = loadRoomKey(roomCode);
      if (!active) return;
      if (initial) {
        await applyKeyString(initial);
      } else {
        setKeyReady(true);
      }
    }

    void hydrateKey();

    function handleHashChange() {
      const fromHash = extractKeyFromInput(window.location.hash);
      if (fromHash) {
        void applyKeyString(fromHash);
      }
    }

    window.addEventListener("hashchange", handleHashChange);
    return () => {
      active = false;
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, [roomCode, applyKeyString]);

  const invalidateRoom = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["room", roomCode] });
  }, [queryClient, roomCode]);

  const handleFileAdded = useCallback(
    (payload: Record<string, unknown>) => {
      const file = payload.file as FileRecord | undefined;
      if (file) {
        queryClient.setQueryData(
          ["room", roomCode],
          (old: typeof data) => {
            if (!old) return old;
            return {
              ...old,
              files: [file, ...old.files.filter((f) => f.id !== file.id)],
            };
          }
        );
      } else {
        invalidateRoom();
      }
    },
    [queryClient, roomCode, invalidateRoom]
  );

  const handleFileDeleted = useCallback(
    (payload: Record<string, unknown>) => {
      const fileId = payload.fileId as string;
      queryClient.setQueryData(
        ["room", roomCode],
        (old: typeof data) => {
          if (!old) return old;
          return {
            ...old,
            files: old.files.filter((f) => f.id !== fileId),
          };
        }
      );
    },
    [queryClient, roomCode]
  );

  const handleMessageAdded = useCallback(
    (payload: Record<string, unknown>) => {
      const message = payload.message as Message | undefined;
      if (message) {
        queryClient.setQueryData(
          ["room", roomCode],
          (old: typeof data) => {
            if (!old) return old;
            return {
              ...old,
              messages: [
                message,
                ...old.messages.filter((m) => m.id !== message.id),
              ],
            };
          }
        );
      } else {
        invalidateRoom();
      }
    },
    [queryClient, roomCode, invalidateRoom]
  );

  const handleMessageDeleted = useCallback(
    (payload: Record<string, unknown>) => {
      const messageId = payload.messageId as string;
      queryClient.setQueryData(
        ["room", roomCode],
        (old: typeof data) => {
          if (!old) return old;
          return {
            ...old,
            messages: old.messages.filter((m) => m.id !== messageId),
          };
        }
      );
    },
    [queryClient, roomCode]
  );

  const handleRoomDeleted = useCallback(() => {
    toast.info("Room has been deleted");
    router.push("/");
  }, [router]);

  const { connected, presence } = useSocket({
    roomCode,
    onFileAdded: handleFileAdded,
    onFileDeleted: handleFileDeleted,
    onMessageAdded: handleMessageAdded,
    onMessageDeleted: handleMessageDeleted,
    onRoomDeleted: handleRoomDeleted,
  });

  const handleFileExpire = useCallback(
    (fileId: string) => {
      queryClient.setQueryData(
        ["room", roomCode],
        (old: typeof data) => {
          if (!old) return old;
          return {
            ...old,
            files: old.files.filter((f) => f.id !== fileId),
          };
        }
      );
      refetch();
    },
    [queryClient, roomCode, refetch]
  );

  const handleMessageExpire = useCallback(
    (messageId: string) => {
      queryClient.setQueryData(
        ["room", roomCode],
        (old: typeof data) => {
          if (!old) return old;
          return {
            ...old,
            messages: old.messages.filter((m) => m.id !== messageId),
          };
        }
      );
      refetch();
    },
    [queryClient, roomCode, refetch]
  );

  if (isLoading || !keyReady) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-10">
      <RoomHeader
        roomCode={roomCode}
        keyString={keyString}
        presence={presence}
        connected={connected}
      />

      {!encryptionKey ? (
        <KeyMissingCard
          roomCode={roomCode}
          onUnlock={(unlockedKey) => {
            void applyKeyString(unlockedKey);
          }}
        />
      ) : (
        <>
          <section aria-labelledby="upload-heading">
            <h2 id="upload-heading" className="mb-4 text-lg font-semibold">
              Upload Files
            </h2>
            <UploadBox
              roomCode={roomCode}
              encryptionKey={encryptionKey}
              onUploadComplete={invalidateRoom}
            />
          </section>

          <section aria-labelledby="files-heading">
            <h2 id="files-heading" className="mb-4 text-lg font-semibold">
              Shared Files
            </h2>
            <FileList
              files={data.files}
              roomCode={roomCode}
              encryptionKey={encryptionKey}
              onFileExpire={handleFileExpire}
              onFileDelete={invalidateRoom}
            />
          </section>

          <section aria-labelledby="text-heading">
            <h2 id="text-heading" className="mb-4 text-lg font-semibold">
              Shared Text
            </h2>
            <TextShare
              roomCode={roomCode}
              encryptionKey={encryptionKey}
              messages={data.messages}
              onMessageAdded={invalidateRoom}
              onMessageExpire={handleMessageExpire}
            />
          </section>
        </>
      )}
    </div>
  );
}
