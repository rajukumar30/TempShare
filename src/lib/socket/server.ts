import type { Server as HttpServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import type { SocketEventType } from "@/types";

interface NotifyBody {
  event: SocketEventType;
  roomCode: string;
  data?: Record<string, unknown>;
}

const roomPresence = new Map<string, Set<string>>();

function getPresenceCount(roomCode: string): number {
  return roomPresence.get(roomCode)?.size ?? 0;
}

function broadcastPresence(io: SocketIOServer, roomCode: string) {
  const count = getPresenceCount(roomCode);
  io.to(roomCode).emit("presence-updated", { count });
}

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",") ?? [
    "http://localhost:3000",
  ];

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
    },
    path: "/socket.io",
  });

  io.on("connection", (socket) => {
    let currentRoom: string | null = null;

    socket.on("join-room", (roomCode: string) => {
      if (!roomCode || typeof roomCode !== "string") return;

      if (currentRoom) {
        socket.leave(currentRoom);
        const prev = roomPresence.get(currentRoom);
        prev?.delete(socket.id);
        if (prev?.size === 0) roomPresence.delete(currentRoom);
        broadcastPresence(io, currentRoom);
      }

      currentRoom = roomCode.toUpperCase();
      socket.join(currentRoom);

      if (!roomPresence.has(currentRoom)) {
        roomPresence.set(currentRoom, new Set());
      }
      roomPresence.get(currentRoom)!.add(socket.id);
      broadcastPresence(io, currentRoom);
    });

    socket.on("leave-room", () => {
      if (!currentRoom) return;
      socket.leave(currentRoom);
      const set = roomPresence.get(currentRoom);
      set?.delete(socket.id);
      if (set?.size === 0) roomPresence.delete(currentRoom);
      broadcastPresence(io, currentRoom);
      currentRoom = null;
    });

    socket.on("disconnect", () => {
      if (!currentRoom) return;
      const set = roomPresence.get(currentRoom);
      set?.delete(socket.id);
      if (set?.size === 0) roomPresence.delete(currentRoom);
      broadcastPresence(io, currentRoom);
    });
  });

  return io;
}

export function attachNotifyHandler(
  io: SocketIOServer,
  secret: string
): void {
  // Notify is handled via HTTP in standalone server; this is for shared logic
  void secret;
  void io;
}

export function emitToRoom(
  io: SocketIOServer,
  payload: NotifyBody
): void {
  const { event, roomCode, data } = payload;
  io.to(roomCode.toUpperCase()).emit(event, data ?? {});
}

export function handleNotifyRequest(
  io: SocketIOServer,
  req: import("http").IncomingMessage,
  res: import("http").ServerResponse
): boolean {
  if (req.method !== "POST" || req.url !== "/notify") {
    return false;
  }

  const secret = process.env.SOCKET_SERVER_SECRET ?? "";
  const auth = req.headers.authorization?.replace("Bearer ", "");

  let body = "";
  req.on("data", (chunk) => {
    body += chunk;
  });

  req.on("end", () => {
    if (!secret || auth !== secret) {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Unauthorized" }));
      return;
    }

    try {
      const payload = JSON.parse(body) as NotifyBody;
      if (!payload.event || !payload.roomCode) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Missing event or roomCode" }));
        return;
      }

      emitToRoom(io, payload);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: true }));
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Invalid JSON" }));
    }
  });

  return true;
}

export type { NotifyBody };
