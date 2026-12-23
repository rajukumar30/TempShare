const ENVELOPE_PREFIX = "e2ee:v1:";
const FILE_MAGIC = new Uint8Array([0x54, 0x53, 0x45, 0x31]); // "TSE1"
const FILE_HEADER_SIZE = 20; // 4 magic + 4 chunkSize + 4 chunkCount + 8 baseNonce
const BASE_NONCE_SIZE = 8;
const GCM_IV_SIZE = 12;
const GCM_TAG_SIZE = 16;

export const ENCRYPTION_CHUNK_SIZE = 4 * 1024 * 1024; // 4 MiB
export const ROOM_KEY_BYTES = 32; // AES-256

export interface EncryptedFileMetadata {
  name: string;
  type: string;
  size: number;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(input: string): Uint8Array<ArrayBuffer> {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + "=".repeat(padLength);
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(view: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(view.byteLength);
  new Uint8Array(buffer).set(view);
  return buffer;
}

function buildChunkIv(
  baseNonce: Uint8Array,
  chunkIndex: number
): Uint8Array<ArrayBuffer> {
  const buffer = new ArrayBuffer(GCM_IV_SIZE);
  const iv = new Uint8Array(buffer);
  iv.set(baseNonce, 0);
  const view = new DataView(buffer);
  view.setUint32(BASE_NONCE_SIZE, chunkIndex, false);
  return iv;
}

function buildChunkAad(
  header: Uint8Array,
  chunkIndex: number
): Uint8Array<ArrayBuffer> {
  const buffer = new ArrayBuffer(FILE_HEADER_SIZE + 4);
  const aad = new Uint8Array(buffer);
  aad.set(header, 0);
  const view = new DataView(buffer);
  view.setUint32(FILE_HEADER_SIZE, chunkIndex, false);
  return aad;
}

/** Generate a new random 256-bit room key encoded as base64url. */
export function generateRoomKeyString(): string {
  const raw = new Uint8Array(ROOM_KEY_BYTES);
  crypto.getRandomValues(raw);
  return bytesToBase64Url(raw);
}

/** Validate whether a string is a valid 256-bit base64url room key. */
export function isValidRoomKeyString(keyString: string): boolean {
  try {
    const trimmed = keyString.trim();
    if (!/^[A-Za-z0-9_-]{43}$/.test(trimmed)) return false;
    return base64UrlToBytes(trimmed).byteLength === ROOM_KEY_BYTES;
  } catch {
    return false;
  }
}

/** Import a base64url-encoded 256-bit key as a non-extractable CryptoKey. */
export async function importRoomKey(keyString: string): Promise<CryptoKey> {
  const raw = base64UrlToBytes(keyString.trim());
  if (raw.byteLength !== ROOM_KEY_BYTES) {
    throw new Error("Invalid room key length");
  }
  return crypto.subtle.importKey(
    "raw",
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/**
 * Derive a deterministic AES-256-GCM key directly from a room code so anyone
 * who enters the 6-character room code can immediately encrypt/decrypt files
 * without sharing a separate #key=... link.
 *
 * Security note: this keeps stored blobs and metadata encrypted as opaque
 * ciphertext, but is NOT zero-knowledge against the server or anyone who
 * knows or guesses the 6-character room code.
 */
export async function deriveKeyFromRoomCode(roomCode: string): Promise<CryptoKey> {
  const normalized = roomCode.trim().toUpperCase();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    toArrayBuffer(textEncoder.encode(`tempshare:v1:${normalized}`)),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: toArrayBuffer(textEncoder.encode(`tempshare-salt:v1:${normalized}`)),
      iterations: 100_000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/** Extract a room key from either a raw base64url key or a full share URL containing #key=... */
export function extractKeyFromInput(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (isValidRoomKeyString(trimmed)) {
    return trimmed;
  }

  const hashIndex = trimmed.indexOf("#");
  const fragment = hashIndex >= 0 ? trimmed.slice(hashIndex + 1) : trimmed;
  const params = new URLSearchParams(fragment);
  const candidate = params.get("key");
  if (candidate && isValidRoomKeyString(candidate)) {
    return candidate;
  }

  return null;
}

export function isEncryptedEnvelope(value: string): boolean {
  return value.startsWith(ENVELOPE_PREFIX);
}

/** Encrypt a UTF-8 string into an authenticated e2ee:v1:<iv>.<ciphertext> envelope. */
export async function encryptString(
  plaintext: string,
  key: CryptoKey
): Promise<string> {
  const ivBuffer = new ArrayBuffer(GCM_IV_SIZE);
  const iv = new Uint8Array(ivBuffer);
  crypto.getRandomValues(iv);

  const encoded = textEncoder.encode(plaintext);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: textEncoder.encode(ENVELOPE_PREFIX) },
    key,
    toArrayBuffer(encoded)
  );

  return `${ENVELOPE_PREFIX}${bytesToBase64Url(iv)}.${bytesToBase64Url(
    new Uint8Array(ciphertext)
  )}`;
}

/** Decrypt an e2ee:v1:<iv>.<ciphertext> envelope back into UTF-8 text. */
export async function decryptString(
  envelope: string,
  key: CryptoKey
): Promise<string> {
  if (!isEncryptedEnvelope(envelope)) {
    return envelope;
  }

  const body = envelope.slice(ENVELOPE_PREFIX.length);
  const dotIndex = body.indexOf(".");
  if (dotIndex <= 0 || dotIndex === body.length - 1) {
    throw new Error("Malformed encrypted envelope");
  }

  const iv = base64UrlToBytes(body.slice(0, dotIndex));
  const ciphertext = base64UrlToBytes(body.slice(dotIndex + 1));
  if (iv.byteLength !== GCM_IV_SIZE) {
    throw new Error("Invalid IV length");
  }

  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: textEncoder.encode(ENVELOPE_PREFIX) },
    key,
    ciphertext
  );

  return textDecoder.decode(plaintext);
}

export async function encryptFileMetadata(
  metadata: EncryptedFileMetadata,
  key: CryptoKey
): Promise<string> {
  return encryptString(JSON.stringify(metadata), key);
}

export async function decryptFileMetadata(
  encoded: string,
  key: CryptoKey
): Promise<EncryptedFileMetadata | null> {
  if (!isEncryptedEnvelope(encoded)) {
    return null;
  }
  const raw = await decryptString(encoded, key);
  const parsed = JSON.parse(raw) as Partial<EncryptedFileMetadata>;
  if (
    typeof parsed.name !== "string" ||
    typeof parsed.type !== "string" ||
    typeof parsed.size !== "number"
  ) {
    throw new Error("Invalid decrypted file metadata");
  }
  return {
    name: parsed.name,
    type: parsed.type,
    size: parsed.size,
  };
}

/**
 * Encrypt a File or Blob using chunked AES-256-GCM framing (TSE1).
 *
 * Binary layout:
 * - Header (20 bytes): "TSE1" | chunkSize (u32 BE) | chunkCount (u32 BE) | baseNonce (8 bytes)
 * - Body: chunkCount sequential AES-256-GCM ciphertexts, each with:
 *   - 12-byte IV = baseNonce || chunkIndex (u32 BE)
 *   - AAD = header || chunkIndex (u32 BE)
 *
 * This binds every chunk to its exact position and file header, preventing
 * reordering, truncation, extension, or cross-file chunk splicing.
 */
export async function encryptFile(
  file: Blob,
  key: CryptoKey,
  onProgress?: (percent: number) => void
): Promise<Blob> {
  const chunkSize = ENCRYPTION_CHUNK_SIZE;
  const totalChunks = Math.max(1, Math.ceil(file.size / chunkSize));

  const headerBuffer = new ArrayBuffer(FILE_HEADER_SIZE);
  const header = new Uint8Array(headerBuffer);
  header.set(FILE_MAGIC, 0);

  const headerView = new DataView(headerBuffer);
  headerView.setUint32(4, chunkSize, false);
  headerView.setUint32(8, totalChunks, false);

  const baseNonce = new Uint8Array(BASE_NONCE_SIZE);
  crypto.getRandomValues(baseNonce);
  header.set(baseNonce, 12);

  const parts: BlobPart[] = [headerBuffer];

  for (let i = 0; i < totalChunks; i++) {
    const start = i * chunkSize;
    const end = Math.min(start + chunkSize, file.size);
    const plainChunk = await file.slice(start, end).arrayBuffer();

    const iv = buildChunkIv(baseNonce, i);
    const aad = buildChunkAad(header, i);

    const encryptedChunk = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: aad },
      key,
      plainChunk
    );

    parts.push(encryptedChunk);
    onProgress?.(Math.round(((i + 1) / totalChunks) * 100));
  }

  return new Blob(parts, { type: "application/octet-stream" });
}

/** Check whether an encrypted payload starts with the TSE1 framing header. */
export function hasEncryptedFileHeader(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < FILE_HEADER_SIZE) return false;
  const magic = new Uint8Array(buffer, 0, FILE_MAGIC.length);
  return FILE_MAGIC.every((byte, index) => magic[index] === byte);
}

/**
 * Decrypt a TSE1-framed encrypted file buffer into a Blob with the given MIME type.
 * Verifies header, exact payload length, and every chunk's AES-GCM authentication tag.
 */
export async function decryptFileBuffer(
  encryptedBuffer: ArrayBuffer,
  key: CryptoKey,
  mimeType: string,
  onProgress?: (percent: number) => void
): Promise<Blob> {
  if (!hasEncryptedFileHeader(encryptedBuffer)) {
    throw new Error("Invalid encrypted file header");
  }

  const header = new Uint8Array(encryptedBuffer, 0, FILE_HEADER_SIZE);
  const view = new DataView(encryptedBuffer, 0, FILE_HEADER_SIZE);
  const chunkSize = view.getUint32(4, false);
  const totalChunks = view.getUint32(8, false);
  const baseNonce = header.slice(12, FILE_HEADER_SIZE);

  if (chunkSize === 0 || totalChunks === 0) {
    throw new Error("Corrupted encrypted file parameters");
  }

  const maxChunkCipherLen = chunkSize + GCM_TAG_SIZE;
  const plainParts: BlobPart[] = [];
  let offset = FILE_HEADER_SIZE;

  for (let i = 0; i < totalChunks; i++) {
    const remaining = encryptedBuffer.byteLength - offset;
    if (remaining < GCM_TAG_SIZE) {
      throw new Error("Encrypted file is truncated");
    }

    const isLast = i === totalChunks - 1;
    const chunkCipherLen = isLast ? remaining : Math.min(maxChunkCipherLen, remaining);
    if (!isLast && chunkCipherLen !== maxChunkCipherLen) {
      throw new Error("Encrypted file chunk boundary mismatch");
    }
    if (isLast && chunkCipherLen > maxChunkCipherLen) {
      throw new Error("Encrypted file has unexpected trailing data");
    }

    const cipherSlice = encryptedBuffer.slice(offset, offset + chunkCipherLen);
    offset += chunkCipherLen;

    const iv = buildChunkIv(baseNonce, i);
    const aad = buildChunkAad(header, i);

    const plainChunk = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv, additionalData: aad },
      key,
      cipherSlice
    );

    plainParts.push(plainChunk);
    onProgress?.(Math.round(((i + 1) / totalChunks) * 100));
  }

  return new Blob(plainParts, { type: mimeType || "application/octet-stream" });
}
