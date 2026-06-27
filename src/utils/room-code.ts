import { ROOM_CODE_CHARSET, ROOM_CODE_LENGTH } from "@/constants";

export function generateRoomCode(): string {
  let code = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    const index = Math.floor(Math.random() * ROOM_CODE_CHARSET.length);
    code += ROOM_CODE_CHARSET[index];
  }
  return code;
}
