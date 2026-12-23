import { extractKeyFromInput, isValidRoomKeyString } from "@/lib/crypto/e2ee";

const STORAGE_PREFIX = "tempshare:room-key:";

function getStorageKey(roomCode: string): string {
  return `${STORAGE_PREFIX}${roomCode.toUpperCase()}`;
}

export function saveRoomKey(roomCode: string, keyString: string): void {
  if (typeof window === "undefined") return;
  if (!isValidRoomKeyString(keyString)) return;
  try {
    window.sessionStorage.setItem(getStorageKey(roomCode), keyString.trim());
  } catch {
    // sessionStorage may be unavailable in restricted contexts
  }
}

export function clearRoomKey(roomCode: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(getStorageKey(roomCode));
  } catch {
    // Ignore storage access errors
  }
}

export function loadRoomKey(roomCode: string): string | null {
  if (typeof window === "undefined") return null;

  const fromHash = extractKeyFromInput(window.location.hash);
  if (fromHash) {
    saveRoomKey(roomCode, fromHash);
    return fromHash;
  }

  try {
    const stored = window.sessionStorage.getItem(getStorageKey(roomCode));
    if (stored && isValidRoomKeyString(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage access errors
  }

  return null;
}

export function buildEncryptedRoomUrl(
  roomCode: string,
  keyString: string | null
): string {
  const path = `/room/${roomCode.toUpperCase()}`;
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const hash = keyString ? `#key=${encodeURIComponent(keyString)}` : "";
  return `${origin}${path}${hash}`;
}
