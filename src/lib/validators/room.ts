import { z } from "zod";
import { ROOM_CODE_REGEX } from "@/constants";

export const roomCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(ROOM_CODE_REGEX, "Invalid room code format");

export const createRoomSchema = z.object({});

export const joinRoomSchema = z.object({
  roomCode: roomCodeSchema,
});
